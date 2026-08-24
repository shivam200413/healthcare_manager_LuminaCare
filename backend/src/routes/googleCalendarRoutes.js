const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const { getAuthUrl, exchangeCodeForTokens } = require('../services/googleCalendarService');
const User = require('../models/User');

router.get('/auth', requireAuth, (req, res) => {
  const url = getAuthUrl(req.user.id);
  res.json({ authUrl: url });
});

router.get('/callback', async (req, res, next) => {
  try {
    const { code, state: userId } = req.query;
    if (!code || !userId) return res.status(400).json({ error: 'Missing code or state' });
    const tokens = await exchangeCodeForTokens(code);
    await User.updateGoogleCalendarToken(userId, tokens);
    res.redirect(`${process.env.FRONTEND_URL}/calendar-connected?success=true`);
  } catch (err) { next(err); }
});

router.delete('/disconnect', requireAuth, async (req, res, next) => {
  try {
    await require('../config/db').query(
      `UPDATE users SET google_calendar_token = NULL, google_calendar_connected = FALSE WHERE id = $1`,
      [req.user.id]
    );
    res.json({ message: 'Google Calendar disconnected' });
  } catch (err) { next(err); }
});

module.exports = router;
