let token = localStorage.getItem('todo_token');
let socket = null;
let unreadNotifCount = 0;

// DOM Elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const navUserInfo = document.getElementById('nav-user-info');
const welcomeMsg = document.getElementById('welcome-msg');
const authError = document.getElementById('auth-error');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  if (token) {
    showDashboard();
  } else {
    showAuth();
  }
  setupEventListeners();
});

// --- UI Toggles ---
function showAuth() {
  authSection.classList.remove('hidden-section');
  dashboardSection.classList.add('hidden-section');
  navUserInfo.classList.add('hidden-section');
}

function showDashboard() {
  authSection.classList.add('hidden-section');
  dashboardSection.classList.remove('hidden-section');
  navUserInfo.classList.remove('hidden-section');
  connectSocket();
  fetchTasks();
  fetchNotifications();
}

function setupEventListeners() {
  // Toggle auth forms
  document.getElementById('show-register').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').classList.add('hidden-section');
    document.getElementById('register-form').classList.remove('hidden-section');
  });
  document.getElementById('show-login').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-form').classList.add('hidden-section');
    document.getElementById('login-form').classList.remove('hidden-section');
  });

  // Auth forms
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);

  // Task form
  document.getElementById('add-task-form').addEventListener('submit', handleAddTask);

  // Notification dropdown
  document.getElementById('notif-btn').addEventListener('click', () => {
    document.getElementById('notif-dropdown').classList.toggle('hidden-section');
  });
  document.getElementById('mark-all-read').addEventListener('click', markAllNotificationsRead);
}

// --- Auth Handlers ---
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.success) {
      token = data.data.token;
      localStorage.setItem('todo_token', token);
      welcomeMsg.textContent = `Hi, ${data.data.user.username}`;
      showDashboard();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden-section');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const username = document.getElementById('reg-username').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;

  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    if (data.success) {
      token = data.data.token;
      localStorage.setItem('todo_token', token);
      welcomeMsg.textContent = `Hi, ${data.data.user.username}`;
      showDashboard();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden-section');
  }
}

function handleLogout() {
  if (socket) socket.disconnect();
  localStorage.removeItem('todo_token');
  token = null;
  showAuth();
}

// --- Task Handlers ---
async function fetchTasks(state = '') {
  const url = state ? `/api/tasks?state=${state}` : '/api/tasks';
  try {
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    renderTasks(data.data);
  } catch (err) {
    console.error('Failed to fetch tasks', err);
  }
}

async function handleAddTask(e) {
  e.preventDefault();
  const title = document.getElementById('task-title').value;
  const due_date = document.getElementById('task-due-date').value;

  try {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ title, due_date })
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('add-task-form').reset();
      fetchTasks();
    }
  } catch (err) {
    console.error('Failed to add task', err);
  }
}

function renderTasks(tasks) {
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  
  if (tasks.length === 0) {
    list.innerHTML = '<li class="text-center text-gray-500 py-4">No tasks found.</li>';
    return;
  }

  tasks.forEach(task => {
    const isOverdue = task.state === 'overdue';
    const isCompleted = task.state === 'completed';
    
    const li = document.createElement('li');
    li.className = `flex justify-between items-center p-4 border rounded-lg ${isOverdue ? 'bg-red-50 border-red-200' : 'bg-gray-50'}`;
    
    li.innerHTML = `
      <div>
        <p class="font-semibold ${isCompleted ? 'line-through text-gray-500' : ''}">${task.title}</p>
        <p class="text-sm text-gray-600">Due: ${new Date(task.due_date).toLocaleString()}</p>
        <span class="inline-block mt-1 px-2 py-0.5 text-xs rounded ${getStateColor(task.state)}">${task.state.toUpperCase()}</span>
      </div>
      <div class="flex gap-2">
        ${!isCompleted && !isOverdue ? `<button onclick="updateTaskState('${task._id}', 'completed')" class="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600">Complete</button>` : ''}
        <button onclick="updateTaskState('${task._id}', 'deleted')" class="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600">Delete</button>
      </div>
    `;
    list.appendChild(li);
  });
}

function getStateColor(state) {
  if (state === 'pending') return 'bg-yellow-100 text-yellow-800';
  if (state === 'completed') return 'bg-green-100 text-green-800';
  if (state === 'overdue') return 'bg-red-100 text-red-800';
  return 'bg-gray-100 text-gray-800';
}

async function updateTaskState(id, state) {
  try {
    await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({ state })
    });
    fetchTasks();
  } catch (err) {
    console.error('Failed to update task', err);
  }
}

// --- Notification Handlers ---
function connectSocket() {
  socket = io({
    auth: { token }
  });

  socket.on('connect', () => {
    console.log('✅ Connected to WebSocket');
  });

  socket.on('new_notification', (notif) => {
    unreadNotifCount++;
    updateNotifBadge();
    prependNotification(notif);
    alert(`🔔 Notification: ${notif.message}`);
  });
}

async function fetchNotifications() {
  try {
    const res = await fetch('/api/notifications?read=false', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    unreadNotifCount = data.count;
    updateNotifBadge();
    
    const list = document.getElementById('notif-list');
    list.innerHTML = '';
    if (data.count === 0) {
      list.innerHTML = '<li class="p-3 text-sm text-gray-500 text-center">No new notifications</li>';
      return;
    }
    data.data.forEach(notif => prependNotification(notif, false));
  } catch (err) {
    console.error('Failed to fetch notifications', err);
  }
}

function prependNotification(notif, increment = true) {
  const list = document.getElementById('notif-list');
  // Remove "no notifications" placeholder if it exists
  if (list.children[0]?.textContent.includes('No new')) list.innerHTML = '';

  const li = document.createElement('li');
  li.className = 'p-3 border-b text-sm hover:bg-gray-50 cursor-pointer';
  li.innerHTML = `<p class="font-semibold text-red-600">${notif.type.toUpperCase()}</p><p>${notif.message}</p><p class="text-xs text-gray-500 mt-1">${new Date(notif.createdAt).toLocaleTimeString()}</p>`;
  
  li.addEventListener('click', () => markNotificationRead(notif.id || notif._id));
  list.prepend(li);
}

function updateNotifBadge() {
  const badge = document.getElementById('notif-badge');
  if (unreadNotifCount > 0) {
    badge.textContent = unreadNotifCount > 9 ? '9+' : unreadNotifCount;
    badge.classList.remove('hidden-section');
  } else {
    badge.classList.add('hidden-section');
  }
}

async function markNotificationRead(id) {
  try {
    await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    unreadNotifCount = Math.max(0, unreadNotifCount - 1);
    updateNotifBadge();
    fetchNotifications(); 
  } catch (err) {
    console.error('Failed to mark as read', err);
  }
}

async function markAllNotificationsRead() {
  try {
    await fetch('/api/notifications/read-all', {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    unreadNotifCount = 0;
    updateNotifBadge();
    document.getElementById('notif-list').innerHTML = '<li class="p-3 text-sm text-gray-500 text-center">No new notifications</li>';
  } catch (err) {
    console.error('Failed to mark all as read', err);
  }
}