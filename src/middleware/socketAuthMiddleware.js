const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const socketAuth = async (socket, next) => {
  try {
    // Extract token from the auth payload sent by the client
    const token = socket.handshake.auth.token;

    if (!token) {
      logger.warn('WebSocket connection rejected: No token provided', { socketId: socket.id });
      return next(new Error('Authentication error: No token provided'));
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user from database
    const user = await User.findById(decoded.id);

    if (!user) {
      logger.warn('WebSocket connection rejected: User not found', { socketId: socket.id, userId: decoded.id });
      return next(new Error('Authentication error: User not found'));
    }

    // Attach user to socket data (Socket.io v4 best practice)
    socket.data.user = user;
    
    logger.success('WebSocket authenticated', { userId: user._id, socketId: socket.id });
    next();
  } catch (error) {
    logger.error('WebSocket authentication failed', { error: error.message, socketId: socket.id });
    next(new Error('Authentication error: Invalid or expired token'));
  }
};

module.exports = socketAuth;