const Notification = require('../models/Notification');
const logger = require('../utils/logger');

// @desc    Get all notifications for the logged-in user
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
  try {
    const { read } = req.query;
    
    // Base query: only fetch notifications for this user
    const query = { user: req.user.id };

    // Optional filter: only get unread notifications (?read=false)
    if (read === 'false') {
      query.read = false;
    }

    // Sort by newest first
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .populate('task', 'title state'); // Populate task details for context

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    logger.error('Get notifications failed', { error: error.message, userId: req.user.id });
    next(error);
  }
};

// @desc    Mark a specific notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user.id // Ensure user owns this notification
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    notification.read = true;
    await notification.save();

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    logger.error('Mark notification as read failed', { error: error.message, notificationId: req.params.id });
    next(error);
  }
};

// @desc    Mark all notifications as read for the logged-in user
// @route   PATCH /api/notifications/read-all
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user.id, read: false },
      { $set: { read: true } }
    );

    logger.success('All notifications marked as read', { 
      userId: req.user.id, 
      count: result.modifiedCount 
    });

    res.status(200).json({
      success: true,
      message: `Marked ${result.modifiedCount} notifications as read`,
      count: result.modifiedCount
    });
  } catch (error) {
    logger.error('Mark all notifications as read failed', { error: error.message, userId: req.user.id });
    next(error);
  }
};