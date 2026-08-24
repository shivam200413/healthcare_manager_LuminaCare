const { query } = require('../config/db');

class Appointment {
  static async create({ slotId, patientId, doctorId, appointmentDate, startTime, endTime, symptoms }) {
    const result = await query(
      `INSERT INTO appointments
         (slot_id, patient_id, doctor_id, appointment_date, start_time, end_time, symptoms)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [slotId, patientId, doctorId, appointmentDate, startTime, endTime, symptoms || null]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
      `SELECT a.*,
              p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone,
              d.name AS doctor_name, d.email AS doctor_email,
              dp.specialisation
       FROM appointments a
       JOIN users p ON p.id = a.patient_id
       JOIN users d ON d.id = a.doctor_id
       LEFT JOIN doctor_profiles dp ON dp.user_id = a.doctor_id
       WHERE a.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByPatient(patientId, status) {
    const values = [patientId];
    let where = 'WHERE a.patient_id = $1';
    if (status) { where += ' AND a.status = $2'; values.push(status); }
    const result = await query(
      `SELECT a.*,
              d.name AS doctor_name, dp.specialisation
       FROM appointments a
       JOIN users d ON d.id = a.doctor_id
       LEFT JOIN doctor_profiles dp ON dp.user_id = a.doctor_id
       ${where}
       ORDER BY a.appointment_date DESC, a.start_time DESC`,
      values
    );
    return result.rows;
  }

  static async findByDoctor(doctorId, date) {
    const values = [doctorId];
    let where = 'WHERE a.doctor_id = $1';
    if (date) { where += ' AND a.appointment_date = $2'; values.push(date); }
    const result = await query(
      `SELECT a.*,
              p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
       FROM appointments a
       JOIN users p ON p.id = a.patient_id
       ${where} AND a.status NOT IN ('cancelled','cancelled_by_leave')
       ORDER BY a.appointment_date ASC, a.start_time ASC`,
      values
    );
    return result.rows;
  }

  static async findBySlot(slotId) {
    const result = await query(
      'SELECT * FROM appointments WHERE slot_id = $1 AND status = $2',
      [slotId, 'confirmed']
    );
    return result.rows[0] || null;
  }

  static async updateStatus(id, status) {
    const result = await query(
      `UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return result.rows[0];
  }

  static async updateLLMPreVisit(id, { urgencyLevel, chiefComplaint, suggestedQuestions, preVisitSummary }) {
    const result = await query(
      `UPDATE appointments
       SET urgency_level = $1, chief_complaint = $2, suggested_questions = $3,
           pre_visit_summary = $4, updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [urgencyLevel, chiefComplaint, JSON.stringify(suggestedQuestions), preVisitSummary, id]
    );
    return result.rows[0];
  }

  static async updatePostVisit(id, { clinicalNotes, postVisitSummary, followUpChecklist, prescriptions }) {
    const result = await query(
      `UPDATE appointments
       SET clinical_notes = $1, post_visit_summary = $2,
           follow_up_checklist = $3, prescriptions = $4,
           status = 'completed', updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [clinicalNotes, postVisitSummary, JSON.stringify(followUpChecklist), JSON.stringify(prescriptions), id]
    );
    return result.rows[0];
  }

  static async findAffectedByLeave(doctorId, leaveDate) {
    const result = await query(
      `SELECT a.*, p.name AS patient_name, p.email AS patient_email
       FROM appointments a
       JOIN users p ON p.id = a.patient_id
       WHERE a.doctor_id = $1 AND a.appointment_date = $2
         AND a.status = 'confirmed'`,
      [doctorId, leaveDate]
    );
    return result.rows;
  }

  static async cancelByLeave(appointmentId) {
    const result = await query(
      `UPDATE appointments SET status = 'cancelled_by_leave', updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [appointmentId]
    );
    return result.rows[0];
  }
}

module.exports = Appointment;
