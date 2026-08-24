const { query, getClient } = require('../config/db');

class AppointmentSlot {
  static async findAvailableByDoctor(doctorId, date) {
    const result = await query(
      `SELECT * FROM appointment_slots
       WHERE doctor_id = $1 AND slot_date = $2 AND status = 'available'
       ORDER BY start_time ASC`,
      [doctorId, date]
    );
    return result.rows;
  }

  static async findByDoctorAndDateRange(doctorId, startDate, endDate) {
    const result = await query(
      `SELECT * FROM appointment_slots
       WHERE doctor_id = $1 AND slot_date BETWEEN $2 AND $3
       ORDER BY slot_date ASC, start_time ASC`,
      [doctorId, startDate, endDate]
    );
    return result.rows;
  }

  static async createBulk(slots) {
    if (slots.length === 0) return [];
    const values = [];
    const placeholders = slots.map((s, i) => {
      const base = i * 4;
      values.push(s.doctorId, s.slotDate, s.startTime, s.endTime);
      return `($${base+1}, $${base+2}, $${base+3}, $${base+4})`;
    });
    const result = await query(
      `INSERT INTO appointment_slots (doctor_id, slot_date, start_time, end_time)
       VALUES ${placeholders.join(', ')}
       ON CONFLICT (doctor_id, slot_date, start_time) DO NOTHING
       RETURNING *`,
      values
    );
    return result.rows;
  }

  static async holdSlot(slotId, patientId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const lockResult = await client.query(
        `SELECT * FROM appointment_slots
         WHERE id = $1 AND status = 'available'
         FOR UPDATE SKIP LOCKED`,
        [slotId]
      );
      if (lockResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const heldUntil = new Date(Date.now() + 5 * 60 * 1000);
      const updateResult = await client.query(
        `UPDATE appointment_slots
         SET status = 'held', held_by = $1, held_until = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [patientId, heldUntil, slotId]
      );
      await client.query('COMMIT');
      return updateResult.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async confirmSlot(slotId, patientId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const lockResult = await client.query(
        `SELECT * FROM appointment_slots
         WHERE id = $1 AND status = 'held' AND held_by = $2 AND held_until > NOW()
         FOR UPDATE`,
        [slotId, patientId]
      );
      if (lockResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const updateResult = await client.query(
        `UPDATE appointment_slots
         SET status = 'booked', held_by = NULL, held_until = NULL, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [slotId]
      );
      await client.query('COMMIT');
      return updateResult.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async releaseExpiredHolds() {
    const result = await query(
      `UPDATE appointment_slots
       SET status = 'available', held_by = NULL, held_until = NULL, updated_at = NOW()
       WHERE status = 'held' AND held_until < NOW()
       RETURNING id`,
      []
    );
    return result.rows.length;
  }

  static async markUnavailable(doctorId, date) {
    const result = await query(
      `UPDATE appointment_slots
       SET status = 'unavailable', updated_at = NOW()
       WHERE doctor_id = $1 AND slot_date = $2 AND status = 'available'
       RETURNING id`,
      [doctorId, date]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await query('SELECT * FROM appointment_slots WHERE id = $1', [id]);
    return result.rows[0] || null;
  }
}

module.exports = AppointmentSlot;
