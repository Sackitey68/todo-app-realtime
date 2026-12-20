const cron = require('node-cron');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { sendOverdueTaskEmail } = require('../utils/emailService');
const { getSocketId, isUserOnline } = require('../utils/socketRegistry');
const logger = require('../utils/logger');

// Run this job every minute: '* * * * *'
const checkOverdueTasks = async () => {
  try {
    logger.info('Running overdue task checker job...');

    // Find all pending tasks where the due_date is in the past
    const overdueTasks = await Task.find({
      state: 'pending',
      due_date: { $lt: new Date() }
    }).populate('user', 'username email');

    if (overdueTasks.length === 0) {
      logger.info('No overdue tasks found.');
      return;
    }

    logger.info(`Found ${overdueTasks.length} overdue task(s) to process.`);

    for (const task of overdueTasks) {
      const userId = task.user._id.toString();
      const username = task.user.username;
      const userEmail = task.user.email;

      // 1. Update task state to 'overdue'
      task.state = 'overdue';
      await task.save();

      // 2. Create a notification record in the database
      const notification = await Notification.create({
        user: userId,
        task: task._id,
        type: 'overdue',
        message: `Your task "${task.title}" is now overdue!`,
        read: false,
        sentViaEmail: false,
        sentViaWebSocket: false
      });

      // 3. Send Real-time WebSocket Notification (ONLY if user is online)
      if (isUserOnline(userId)) {
        const socketId = getSocketId(userId);
        const app = require('../app');
        const io = app.get('io');

        if (io) {
          io.to(socketId).emit('new_notification', {
            id: notification._id,
            type: 'overdue',
            message: notification.message,
            taskId: task._id,
            taskTitle: task.title,
            createdAt: notification.createdAt
          });
          
          notification.sentViaWebSocket = true;
          logger.success(`WebSocket notification sent to user`, { userId, socketId });
        }
      } else {
        logger.info(`User offline, skipping WebSocket notification`, { userId });
      }

      // 4. Send Email Notification
      const emailSent = await sendOverdueTaskEmail(userEmail, username, task.title, task.due_date);
      if (emailSent) {
        notification.sentViaEmail = true;
      }

      // Save notification updates (flags for email/websocket)
      await notification.save();
    }

    logger.success('Overdue task checker job completed successfully.');
  } catch (error) {
    logger.error('Error in overdue task checker job', { error: error.message });
  }
};

// Start the cron job
const startOverdueTaskChecker = () => {
  // Schedule: Every minute
  cron.schedule('* * * * *', checkOverdueTasks, {
    scheduled: true,
    timezone: "UTC" // Or your local timezone, e.g., "Africa/Accra"
  });
  logger.success('Overdue task checker cron job started (runs every minute)');
};

module.exports = {
  startOverdueTaskChecker,
  checkOverdueTasks // Exported for manual testing
};