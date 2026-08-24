const { query, getClient } = require('../config/db');

class NotificationJob {
  static async create({ type, payload, maxRetries = 3, nextRetryAt }) {
    const result = await query(
      `INSERT INTO notification_jobs (type, payload, max_retries, next_retry_at)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [type, JSON.stringify(payload), maxRetries, nextRetryAt || new Date()]
    );
    return result.rows[0];
  }

  static async fetchPending(limit = 10) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `SELECT * FROM notification_jobs
         WHERE status = 'pending' AND next_retry_at <= NOW()
           AND attempts < max_retries
         ORDER BY next_retry_at ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [limit]
      );
      if (result.rows.length > 0) {
        const ids = result.rows.map(r => r.id);
        await client.query(
          `UPDATE notification_jobs SET status = 'processing', updated_at = NOW()
           WHERE id = ANY($1)`,
          [ids]
        );
      }
      await client.query('COMMIT');
      return result.rows;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async markCompleted(id) {
    await query(
      `UPDATE notification_jobs SET status = 'completed', updated_at = NOW() WHERE id = $1`,
      [id]
    );
  }

  static async markFailed(id, errorMessage, attempts) {
    const nextAttempt = attempts + 1;
    const backoffSeconds = Math.pow(2, nextAttempt) * 30;
    const nextRetryAt = new Date(Date.now() + backoffSeconds * 1000);
    const status = nextAttempt >= 3 ? 'failed' : 'pending';
    await query(
      `UPDATE notification_jobs
       SET status = $1, attempts = $2, error_message = $3, next_retry_at = $4, updated_at = NOW()
       WHERE id = $5`,
      [status, nextAttempt, errorMessage, nextRetryAt, id]
    );
  }
}

module.exports = NotificationJob;
