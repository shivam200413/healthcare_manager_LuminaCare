const { google } = require('googleapis');
const User = require('../models/User');

const createOAuth2Client = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
};

const getAuthUrl = (userId) => {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.events'],
    state: userId,
    prompt: 'consent',
  });
};

const exchangeCodeForTokens = async (code) => {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
};

const getAuthorizedClient = async (userId) => {
  const tokenData = await User.getGoogleCalendarToken(userId);
  if (!tokenData) throw new Error('Google Calendar not connected for this user');
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokenData);
  oauth2Client.on('tokens', async (newTokens) => {
    await User.updateGoogleCalendarToken(userId, { ...tokenData, ...newTokens });
  });
  return oauth2Client;
};

const createCalendarEvent = async (userId, { summary, description, startDateTime, endDateTime, attendeeEmail }) => {
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: 'v3', auth });
  const event = {
    summary, description,
    start: { dateTime: startDateTime, timeZone: 'UTC' },
    end: { dateTime: endDateTime, timeZone: 'UTC' },
    attendees: attendeeEmail ? [{ email: attendeeEmail }] : [],
    reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 60 }, { method: 'popup', minutes: 10 }] },
  };
  const response = await calendar.events.insert({ calendarId: 'primary', resource: event, sendUpdates: 'all' });
  return response.data.id;
};

const deleteCalendarEvent = async (userId, eventId) => {
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: 'v3', auth });
  await calendar.events.delete({ calendarId: 'primary', eventId });
};

module.exports = { getAuthUrl, exchangeCodeForTokens, createCalendarEvent, deleteCalendarEvent };
