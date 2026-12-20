// test-socket.js
const { io } = require('socket.io-client');

// REPLACE THIS with the actual JWT token you got from the /api/auth/login endpoint
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMjdlN2FkMTc2M2E5Yjc2NDdmYTI3ZCIsImlhdCI6MTc5Nzc3NzczMywiZXhwIjoxNzk4MzgyNTMzfQ.mJutq567FCOBRwDzrwD9bYIzaLNl_AbcZuQKDjEdsl8'; 

const socket = io('http://localhost:5000', {
  auth: {
    token: TOKEN
  }
});

socket.on('connect', () => {
  console.log('✅ Connected to WebSocket! Socket ID:', socket.id);
});

socket.on('connection_success', (data) => {
  console.log('📩 Server says:', data.message);
});

socket.on('connect_error', (err) => {
  console.error('❌ Connection failed:', err.message);
});

// Disconnect after 3 seconds
setTimeout(() => {
  console.log('👋 Disconnecting...');
  socket.disconnect();
  process.exit(0);
}, 3000);