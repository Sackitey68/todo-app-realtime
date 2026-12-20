const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllAsRead
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getNotifications);

router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

module.exports = router;