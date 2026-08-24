# System Design — Healthcare Appointment & Follow-up Manager

> Architecture decisions, concurrency model, leave conflict handling, and notification retry mechanisms.

---

## 1. Slot Lifecycle & Atomic Hold Mechanism (Preventing Double-Booking)

Slots move through a strict finite-state machine:

```
available → held → booked
    ↑         ↓ (5 min TTL expires)
    └─────────┘ (reaper releases)
    available ← unavailable (leave applied)
```

**Concurrency Protection:** 
Without a hold, two concurrent patients hitting "book" at the exact same moment could race to create an appointment. 
The hold acts as a soft reservation utilizing PostgreSQL's row-level locks (which works seamlessly on Supabase):

1. **Step 1 — Hold**: `POST /appointments/hold` acquires a row-level `FOR UPDATE SKIP LOCKED` transaction on the specific `appointment_slots` row. If another user's session is already locking it, the query skips that row, returns no result, and the API throws a 409 Conflict.
2. **Step 2 — Confirm**: `POST /appointments/confirm` enters a transaction and verifies `status = 'held' AND held_by = patientId AND held_until > NOW()`. The appointment is inserted and the slot is updated to `booked` atomically in one transaction.
3. **Reaper**: A background `node-cron` worker runs every 30 seconds to clean up expired holds: `UPDATE appointment_slots SET status='available' WHERE status='held' AND held_until < NOW()`.

This ensures **exactly-once booking** without requiring Redis or complex distributed locks.

---

## 2. Doctor Leave & Conflict Resolution

Leave management is designed to protect consistency across schedules:

1. **Insert & Lock**: The admin creates a `doctor_leaves` record. A `UNIQUE(doctor_id, leave_date)` constraint prevents overlapping leave records.
2. **Slot Invalidation**: All `available` slots for that doctor on that date are updated to `status = 'unavailable'`.
3. **Cascading Cancellations**: All `confirmed` appointments for that date are marked `cancelled_by_leave`.
4. **Notification Queueing**: For each cancelled appointment, a `cancellation_email` job is enqueued in the `notification_jobs` table.

This transactional flow guarantees the database remains consistent and the heavy operation of email dispatching is offloaded.

---

## 3. Notification Delivery & Retry Mechanism

To guarantee delivery of emails, calendar syncs, and medication reminders, the system uses an ACID-compliant database queue:

| Field | Purpose |
|---|---|
| `type` | `confirmation_email`, `cancellation_email`, `medication_reminder`, `google_calendar_sync` |
| `status` | `pending → processing → completed / failed` |
| `attempts` | Current attempt counter (max 3 by default) |
| `next_retry_at` | Implements exponential backoff: `2^attempt × 30s` |

**Worker Execution Loop:**
1. Poller queries: `SELECT * FROM notification_jobs WHERE status='pending' AND next_retry_at <= NOW() FOR UPDATE SKIP LOCKED LIMIT 10`.
2. Marks them as `processing`.
3. Executes async tasks concurrently.
4. On success: Marks `completed`. On failure: Increments `attempts`, calculates `next_retry_at`, and reverts to `pending` (or `failed` if max retries exceeded).

---

## 4. LLM Summarization — Resilience Strategy (Gemini / Groq)

The application leverages free-tier LLM intelligence (Google Gemini 1.5 Flash / Groq Llama 3.3 70b) with strict resilience wrappers:

1. **Timeout Control (10 seconds)**: Calls are wrapped in `Promise.race` against a rejection timer to prevent slow LLM endpoints from hanging the Node.js event loop.
2. **Automatic Retries**: If the API fails (e.g., rate-limited 429), it retries up to 2 times using linear backoff.
3. **Graceful Fallback**: If all attempts fail, the API catches the error and persists a deterministic fallback (e.g., returning the raw user string as the "summary") so that core business logic (booking confirmation, note submission) is never interrupted by LLM outages.
4. **JSON Mode Execution**: The prompts instruct the LLMs to strictly return JSON format, ensuring easy parsing.

---

## 5. Database Schema & Indexing Strategy

Designed for Supabase (PostgreSQL), the schema utilizes `UUID v4` primary keys and foreign keys with `ON DELETE CASCADE`.

**Critical Indexes:**
- `appointment_slots(doctor_id, slot_date, start_time)` (UNIQUE constraint for idempotent generation).
- `appointments(patient_id, status)` for fast patient dashboard lookups.
- `appointments(doctor_id, appointment_date)` for rapid doctor queue retrieval.
- `notification_jobs(status, next_retry_at)` for optimal background queue polling.
