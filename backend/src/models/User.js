const bcrypt = require('bcryptjs');
const { query } = require('../config/db');

class User {
  static async findById(id) {
    const result = await query(
      'SELECT id, name, email, role, phone, google_calendar_connected, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByEmail(email) {
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  }

  static async create({ name, email, password, role, phone }) {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, phone, created_at`,
      [name, email, passwordHash, role, phone || null]
    );
    return result.rows[0];
  }

  static async verifyPassword(plainPassword, hash) {
    return bcrypt.compare(plainPassword, hash);
  }

  static async updateGoogleCalendarToken(userId, tokenData) {
    const result = await query(
      `UPDATE users SET google_calendar_token = $1, google_calendar_connected = TRUE, updated_at = NOW()
       WHERE id = $2 RETURNING id, google_calendar_connected`,
      [JSON.stringify(tokenData), userId]
    );
    return result.rows[0];
  }

  static async getGoogleCalendarToken(userId) {
    const result = await query('SELECT google_calendar_token FROM users WHERE id = $1', [userId]);
    return result.rows[0]?.google_calendar_token || null;
  }

  static async findAll(role) {
    const params = role ? [role] : [];
    const whereClause = role ? 'WHERE role = $1' : '';
    const result = await query(
      `SELECT id, name, email, role, phone, google_calendar_connected, created_at FROM users ${whereClause} ORDER BY created_at DESC`,
      params
    );
    return result.rows;
  }
}

module.exports = User;
