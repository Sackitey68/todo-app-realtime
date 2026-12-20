const logger = require('./logger');

// Map to store active connections: userId -> socketId
const activeUsers = new Map();

const registerUser = (userId, socketId) => {
  activeUsers.set(userId, socketId);
  logger.info(`User registered in socket registry`, { userId, socketId });
};

const unregisterUser = (userId) => {
  if (activeUsers.has(userId)) {
    activeUsers.delete(userId);
    logger.info(`User unregistered from socket registry`, { userId });
  }
};

const getSocketId = (userId) => {
  return activeUsers.get(userId);
};

const isUserOnline = (userId) => {
  return activeUsers.has(userId);
};

const getActiveUsersCount = () => {
  return activeUsers.size;
};

module.exports = {
  registerUser,
  unregisterUser,
  getSocketId,
  isUserOnline,
  getActiveUsersCount
};