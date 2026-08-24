# Healthcare Appointment & Follow-up Manager

Welcome to the **Healthcare Appointment & Follow-up Manager**. This platform is designed to streamline clinic operations by providing distinct, intuitive portals for Patients, Doctors, and Administrators. It goes beyond simple booking by integrating AI to analyze symptoms before a visit and summarizing clinical notes into patient-friendly follow-up plans afterward. 

## Table of Contents
1. [Setup Guide](#setup-guide)
2. [Environment Variables (.env.example)](#environment-variables-envexample)
3. [Database Schema](#database-schema)
4. [API Documentation](#api-documentation)
5. [LLM Prompts](#llm-prompts)
6. [Google Calendar Setup Steps](#google-calendar-setup-steps)

---

## Setup Guide

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (or a Supabase connection URL)
- Google Cloud Console Account (for Calendar OAuth)
- Gemini or Groq API Key

### 1. Installation
Clone the repository and install dependencies for both backend and frontend:
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configuration
Copy the `.env.example` file to create your own `.env` file in the `backend` directory. Fill in your database URL, LLM API keys, and Google Calendar OAuth credentials.
```bash
cd backend
cp .env.example .env
```

### 3. Database Initialization & Seeding
Our automated seed script will create the necessary tables and populate the database with realistic healthcare data (doctors, patients, and appointment slots).
```bash
npm run seed
```

### 4. Running the Application
Start both servers concurrently:
```bash
# In the backend directory
npm run dev

# In a new terminal, navigate to the frontend directory
npm run dev
```
- **Frontend URL:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`

---

## Environment Variables (.env.example)

```env
# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Database (PostgreSQL/Supabase)
DATABASE_URL=postgresql://user:password@localhost:5432/healthcare_db

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# Email Delivery (Nodemailer/SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM="Healthcare Clinic" <noreply@healthcare.com>

# LLM Intelligence (Gemini / Groq)
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
LLM_PROVIDER=gemini # Choose 'gemini' or 'groq'

# Google Calendar OAuth 2.0
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/calendar/callback
```

---

## Database Schema

The system uses an ACID-compliant PostgreSQL schema with `UUID` primary keys.

1. **`users`**: Manages authentication and RBAC (`role`: 'patient', 'doctor', 'admin'). Stores Google Calendar OAuth tokens.
2. **`doctor_profiles`**: Linked to `users`. Stores specialisation, working days, shift timings, slot durations, and consultation fees.
3. **`doctor_leaves`**: Tracks days off for doctors. Inserting here triggers cascading invalidations of slots.
4. **`appointment_slots`**: Represents 1:1 time blocks. Uses `status` ('available', 'held', 'booked', 'unavailable'). Holds are enforced using `held_until`.
5. **`appointments`**: The core booking record linking Patient, Doctor, and Slot. Stores LLM pre-visit/post-visit summaries, clinical notes, and symptoms.
6. **`notification_jobs`**: A robust transactional queue table for background workers to process emails, calendar syncs, and medication reminders with exponential backoff retries.
7. **`medication_reminders`**: Tracks specific pill reminder schedules parsed from the doctor's prescription.

---

## API Documentation

### Auth Routes
- `POST /api/auth/register` - Create a new patient/doctor account.
- `POST /api/auth/login` - Authenticate and receive a JWT.
- `GET /api/auth/me` - Retrieve current user profile.

### Patient Routes
- `POST /api/appointments/hold` - Temporarily lock a slot for 5 minutes (requires `slotId`).
- `POST /api/appointments/confirm` - Finalize booking and trigger pre-visit AI summary.
- `GET /api/appointments/my` - View past and upcoming appointments.

### Doctor Routes
- `GET /api/doctors/queue/today` - Retrieve today's patient schedule and pre-visit AI insights.
- `POST /api/appointments/:id/post-visit` - Submit clinical notes. Triggers AI summarization and queues medication reminders.

### Admin Routes
- `POST /api/admin/doctors` - Onboard a new doctor.
- `POST /api/admin/doctors/:id/leave` - Mark a doctor as on-leave, automatically cancelling overlapping bookings and alerting patients.

---

## LLM Prompts

The system relies on structured LLM prompts designed to fail gracefully if the API is unreachable. Both prompts mandate JSON output.

**1. Pre-Visit Symptom Analysis:**
> "Analyse these symptoms and return a valid JSON object.
> Symptoms: <symptoms>
> Required JSON format:
> { 'urgencyLevel': 'Low' | 'Medium' | 'High', 'chiefComplaint': '<one sentence>', 'suggestedQuestions': ['<q1>', '<q2>', '<q3>'], 'preVisitSummary': '<2-3 sentence context>' }"

**2. Post-Visit Clinical Summary:**
> "Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps. Return a valid JSON object.
> Clinical Notes: <notes>
> Prescriptions: <prescription details>
> Required JSON format:
> { 'postVisitSummary': '<Patient-friendly 2-3 sentence explanation>', 'followUpChecklist': ['<item1>', '<item2>'] }"

---

## Google Calendar Setup Steps

To enable automatic calendar syncing for doctors and patients:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new Project (e.g., "Healthcare App").
3. Navigate to **APIs & Services > Library** and enable the **Google Calendar API**.
4. Go to **APIs & Services > OAuth consent screen**. Choose **External**, fill in the app name, and add your email to the test users.
5. Under **Scopes**, add `https://www.googleapis.com/auth/calendar.events`.
6. Navigate to **Credentials > Create Credentials > OAuth client ID**.
7. Choose **Web application**.
8. Under **Authorized redirect URIs**, add `http://localhost:5000/api/calendar/callback`.
9. Click Create. Copy the **Client ID** and **Client Secret** into your `.env` file.
10. In the application UI, users can now click "Connect Google Calendar" to sync their upcoming bookings!
