const express = require("express");
const cors = require("cors");
const path = require("path");
const logger = require("./utils/logger");

const app = express();

// MIDDLEWARE
// CORS configuration
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? process.env.FRONTEND_URL || "*"
        : "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl}`, {
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });
  });

  next();
});

// Serve static files
app.use(express.static(path.join(__dirname, "../public")));

// Set view engine (EJS)
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ROUTES
// Health check endpoint
app.get("/api/health", async (req, res) => {
  try {
    const User = require("./models/User");
    const Task = require("./models/Task");
    const Notification = require("./models/Notification");

    res.json({
      status: "healthy",
      models: {
        User: User.modelName,
        Task: Task.modelName,
        Notification: Notification.modelName,
      },
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (error) {
    logger.error("Health check failed", { error: error.message });
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Root route - serve main page
app.get("/", (req, res) => {
  res.render("index", {
    title: "Todo App - Real-time Notifications",
    message: "Welcome to the Extended Todo App",
  });
});

// Auth routes (signup, login)
app.use("/api/auth", require("./routes/authRoutes"));

// Task routes (CRUD operations)
app.use("/api/tasks", require("./routes/taskRoutes"));

// Notification routes
app.use("/api/notifications", require("./routes/notificationRoutes"));

// 404 HANDLER

app.use((req, res, next) => {
  logger.warn(`404 - Route not found: ${req.originalUrl}`);

  // Check if client accepts JSON
  if (req.accepts("json")) {
    res.status(404).json({
      success: false,
      message: `Route ${req.originalUrl} not found`,
      error: "NOT_FOUND",
    });
  } else {
    res.status(404).render("404", {
      title: "404 - Page Not Found",
      url: req.originalUrl,
    });
  }
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  logger.error("Unhandled error", {
    message: err.message,
    stack: err.stack,
    path: req.originalUrl,
    method: req.method,
  });

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors,
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `Duplicate value for field: ${field}. Please use another value.`,
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
      error: "CAST_ERROR",
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
      error: "INVALID_TOKEN",
    });
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token expired",
      error: "TOKEN_EXPIRED",
    });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err.stack : "SERVER_ERROR",
  });
});

module.exports = app;
