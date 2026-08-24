const { query } = require('../config/db');

class DoctorProfile {
  static async findByUserId(userId) {
    const result = await query(
      `SELECT dp.*, u.name, u.email, u.phone, u.google_calendar_connected
       FROM doctor_profiles dp
       JOIN users u ON u.id = dp.user_id
       WHERE dp.user_id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }

  static async create({ userId, specialisation, qualification, experienceYears, workingDays, startTime, endTime, slotDurationMinutes, consultationFee, bio }) {
    const result = await query(
      `INSERT INTO doctor_profiles
         (user_id, specialisation, qualification, experience_years, working_days,
          start_time, end_time, slot_duration_minutes, consultation_fee, bio)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [userId, specialisation, qualification, experienceYears || 0,
       workingDays || [1,2,3,4,5], startTime || '09:00', endTime || '17:00',
       slotDurationMinutes || 30, consultationFee || 0, bio || null]
    );
    return result.rows[0];
  }

  static async update(userId, fields) {
    const setClauses = [];
    const values = [];
    let idx = 1;
    const allowed = ['specialisation','qualification','experience_years','working_days',
                      'start_time','end_time','slot_duration_minutes','consultation_fee','bio','is_active'];
    for (const [key, val] of Object.entries(fields)) {
      if (allowed.includes(key)) {
        setClauses.push(`${key} = $${idx}`);
        values.push(val);
        idx++;
      }
    }
    if (setClauses.length === 0) return null;
    values.push(userId);
    const result = await query(
      `UPDATE doctor_profiles SET ${setClauses.join(', ')}, updated_at = NOW()
       WHERE user_id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  }

  static async findAll(filters = {}) {
    let whereClause = 'WHERE dp.is_active = TRUE';
    const values = [];
    let idx = 1;
    if (filters.specialisation) {
      whereClause += ` AND LOWER(dp.specialisation) LIKE LOWER($${idx})`;
      values.push(`%${filters.specialisation}%`);
      idx++;
    }
    const result = await query(
      `SELECT dp.*, u.name, u.email, u.phone
       FROM doctor_profiles dp
       JOIN users u ON u.id = dp.user_id
       ${whereClause}
       ORDER BY u.name ASC`,
      values
    );
    return result.rows;
  }

  static async delete(userId) {
    await query('DELETE FROM doctor_profiles WHERE user_id = $1', [userId]);
  }
}

module.exports = DoctorProfile;
