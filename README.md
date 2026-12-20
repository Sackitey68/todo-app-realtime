# 📝 Extended Real-Time Todo Application

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-20.x-green?logo=node.js)
![Express](https://img.shields.io/badge/Express-4.18-lightgrey?logo=express)
![Socket.io](https://img.shields.io/badge/Socket.io-4.7.2-blue?logo=socket.io)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green?logo=mongodb)
![Jest](https://img.shields.io/badge/Tested%20with-Jest-red?logo=jest)

**An advanced, real-time Todo application with automated overdue detection, WebSocket notifications, and email alerts. Built for the Altschool Backend Engineering Third Semester Assessment.**


</div>


---

## 🌟 Overview

The **Extended Real-Time Todo App** is a full-stack task management application that goes beyond basic CRUD operations. It features a robust backend with automated background job processing (`node-cron`) to detect overdue tasks, coupled with a dual-channel notification system (real-time WebSockets for online users and email fallbacks via Mailtrap). The application ensures secure, token-authenticated WebSocket connections and maintains state consistency for offline users upon reconnection.

---

## ✅ Features & Requirements Mapping

Every feature below directly maps to the official assessment requirements:

| # | Requirement | Implementation |
|---|-------------|----------------|
| 1 | Task has a due date | ✅ `due_date` field (Date type) required on Task model |
| 2 | Task has overdue state | ✅ State enum includes `'pending'`, `'completed'`, `'deleted'`, `'overdue'` |
| 3 | Auto-move to overdue state | ✅ `node-cron` job runs every minute to check and update past-due pending tasks |
| 4 | Real-time WS + Email on overdue | ✅ Triggers `sendOverdueTaskEmail` and `io.to(socketId).emit('new_notification')` |
| 5 | Real-time notification on completion | ✅ WebSocket event emitted when task state changes to `'completed'` |
| 6 | Users only see their own notifications | ✅ All queries and socket emissions are strictly filtered by `req.user.id` |
| 7 | WebSocket authenticated via JWT | ✅ Custom `socketAuth` middleware verifies the JWT token during the handshake |
| 8 | Offline users see correct state on reconnect | ✅ Notifications are persisted in MongoDB; UI fetches missed notifications via REST API on load |
| 9 | UI Interface (EJS) | ✅ Server-rendered EJS frontend with Tailwind CSS for a clean, responsive design |
| 10 | Authentication (Username/Password) | ✅ JWT-based signup/login with bcrypt password hashing |
| 11 | Sort between pending/completed | ✅ API supports `?state=pending` or `?state=completed` query parameters |
| 12 | Global & Local Error Handling | ✅ Centralized Express error handler + `try/catch` blocks with formatted logging |
| 13 | Formatted Logs | ✅ Custom `logger.js` utility with timestamps, color-coding, and metadata |
| 14 | Hosted on Render | ✅ Deployed and running on Render.com |
| 15 | MongoDB Database | ✅ Mongoose ODM with proper indexing for efficient cron queries |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Runtime | **Node.js** | JavaScript runtime environment |
| Web Framework | **Express.js** | RESTful API and static file serving |
| Database | **MongoDB + Mongoose** | Persistent data storage and schema validation |
| Real-time | **Socket.io** | Bidirectional, event-based WebSocket communication |
| Background Jobs | **node-cron** | Scheduled tasks for automated overdue detection |
| Email | **Mailtrap (Nodemailer)** | Safe, reliable email notification delivery |
| Frontend | **EJS + Tailwind CSS (CDN)** | Server-side rendered, responsive UI |
| Testing | **Jest + Supertest** | Automated unit and integration testing |
| Logging | **Custom Logger** | Formatted, color-coded console output |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- MongoDB (local instance or MongoDB Atlas URI)
- npm 9+ installed

### Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/YOUR_TODO_REPO_NAME.git
cd YOUR_TODO_REPO_NAME

# 2. Install dependencies
npm install

# 3. Create and configure environment variables
cp .env.example .env
# (Edit the .env file with your actual credentials, see below)

# 4. Start the development server
npm run dev
