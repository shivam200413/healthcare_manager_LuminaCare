const cron = require('node-cron');
const NotificationJob = require('../models/NotificationJob');
const AppointmentSlot = require('../models/AppointmentSlot');
const { processNotificationJob } = require('../services/notificationService');
const { generateSlotsForAllDoctors } = require('../services/slotService');

let isWorkerRunning = false;

const startNotificationWorker = () => {
  cron.schedule('* * * * *', async () => {
    if (isWorkerRunning) return;
    isWorkerRunning = true;
    try {
      const jobs = await NotificationJob.fetchPending(10);
      if (jobs.length > 0) {
        console.log(`[Worker] Processing ${jobs.length} notification job(s)`);
        await Promise.allSettled(jobs.map(processNotificationJob));
      }
    } catch (err) {
      console.error('[Worker] Notification worker error:', err.message);
    } finally {
      isWorkerRunning = false;
    }
  });
  console.log('[Worker] Notification worker started (every minute)');
};

const startSlotReaper = () => {
  cron.schedule('*/30 * * * * *', async () => {
    try {
      const released = await AppointmentSlot.releaseExpiredHolds();
      if (released > 0) console.log(`[Reaper] Released ${released} expired slot hold(s)`);
    } catch (err) {
      console.error('[Reaper] Slot reaper error:', err.message);
    }
  });
  console.log('[Reaper] Slot reaper started (every 30 seconds)');
};

const startSlotGenerator = () => {
  cron.schedule('0 0 * * *', async () => {
    try {
      const count = await generateSlotsForAllDoctors(7);
      console.log(`[Scheduler] Generated ${count} new slots`);
    } catch (err) {
      console.error('[Scheduler] Slot generation error:', err.message);
    }
  });
  console.log('[Scheduler] Daily slot generator started');
};

const startAllWorkers = () => {
  startNotificationWorker();
  startSlotReaper();
  startSlotGenerator();
};

module.exports = { startAllWorkers };
