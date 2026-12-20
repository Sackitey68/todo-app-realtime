// server.js
require("dotenv").config();
const http = require("http");
const app = require("./src/app");
const { Server } = require("socket.io");
const connectDB = require("./src/config/db");
const socketAuth = require("./src/middleware/socketAuthMiddleware");
const {
  registerUser,
  unregisterUser,
  getActiveUsersCount,
} = require("./src/utils/socketRegistry");
const { startOverdueTaskChecker } = require("./src/jobs/overdueTaskChecker"); // <-- ADD THIS
const logger = require("./src/utils/logger");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin:
      process.env.NODE_ENV === "production"
        ? process.env.FRONTEND_URL || "*"
        : "http://localhost:5000",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use(socketAuth);
app.set("io", io);

connectDB();

// Start the background cron job
startOverdueTaskChecker(); // <-- ADD THIS

io.on("connection", (socket) => {
  const user = socket.data.user;
  const userId = user._id.toString();

  registerUser(userId, socket.id);

  logger.success(`Client connected and authenticated`, {
    userId,
    socketId: socket.id,
    activeUsers: getActiveUsersCount(),
  });

  socket.emit("connection_success", {
    message: "Connected successfully",
    user: { id: user._id, username: user.username },
  });

  socket.on("disconnect", (reason) => {
    unregisterUser(userId);
    logger.info(`Client disconnected`, {
      userId,
      socketId: socket.id,
      reason,
      activeUsers: getActiveUsersCount(),
    });
  });

  socket.on("disconnect_socket", () => {
    socket.disconnect(true);
  });
});

server.listen(PORT, () => {
  logger.success(`Server is running on port ${PORT}`, {
    env: process.env.NODE_ENV,
  });
});




  