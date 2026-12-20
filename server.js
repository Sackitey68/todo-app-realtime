require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { Server } = require('socket.io');
const connectDB = require('./src/config/db');
const socketAuth = require('./src/middleware/socketAuthMiddleware');
const { registerUser, unregisterUser, getActiveUsersCount } = require('./src/utils/socketRegistry');
const logger = require('./src/utils/logger');

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? process.env.FRONTEND_URL || '*' 
      : 'http://localhost:5000', // Allow local frontend/testing
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Apply Socket.io authentication middleware
io.use(socketAuth);

// Make io accessible to our app
app.set('io', io);

// Connect to MongoDB
connectDB();

// Handle WebSocket connections
io.on('connection', (socket) => {
  const user = socket.data.user;
  const userId = user._id.toString();

  // Register user in our active users map
  registerUser(userId, socket.id);

  logger.success(`Client connected and authenticated`, { 
    userId, 
    socketId: socket.id, 
    activeUsers: getActiveUsersCount() 
  });

  // Send a welcome message or current state to the client
  socket.emit('connection_success', { 
    message: 'Connected successfully', 
    user: { id: user._id, username: user.username } 
  });

  // Handle disconnection
  socket.on('disconnect', (reason) => {
    unregisterUser(userId);
    logger.info(`Client disconnected`, { 
      userId, 
      socketId: socket.id, 
      reason,
      activeUsers: getActiveUsersCount() 
    });
  });

  // Handle explicit disconnect from client
  socket.on('disconnect_socket', () => {
    socket.disconnect(true);
  });
});

// Start server
server.listen(PORT, () => {
  logger.success(`Server is running on port ${PORT}`, { env: process.env.NODE_ENV });
});