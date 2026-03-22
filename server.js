const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
});

// ─── Configuration ────────────────────────────────────────────────────────────
const CHAT_PASSWORD = process.env.CHAT_PASSWORD || "adhi2024";
const PORT = process.env.PORT || 3000;
const MAX_MESSAGES = 200; // keep last 200 messages in memory

// ─── In-memory store ──────────────────────────────────────────────────────────
const messageHistory = [];
const onlineUsers = new Map(); // socketId → { username, id, color, joinedAt }
const typingUsers = new Set(); // socketIds currently typing

const USER_COLORS = [
  "#F59E0B", "#10B981", "#3B82F6", "#EF4444",
  "#8B5CF6", "#EC4899", "#14B8A6", "#F97316",
  "#06B6D4", "#84CC16",
];
let colorIndex = 0;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getNextColor() {
  const color = USER_COLORS[colorIndex % USER_COLORS.length];
  colorIndex++;
  return color;
}

function broadcastUserList() {
  const users = Array.from(onlineUsers.values()).map(({ username, id, color, joinedAt }) => ({
    username, id, color, joinedAt,
  }));
  io.emit("users:update", users);
}

function systemMessage(text) {
  return {
    id: uuidv4(),
    type: "system",
    text,
    timestamp: new Date().toISOString(),
  };
}

// ─── Static files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// ─── REST: verify password ────────────────────────────────────────────────────
app.post("/api/auth", (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ ok: false, error: "Password required" });

  if (password === CHAT_PASSWORD) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: "Wrong passphrase" });
});

// ─── Socket.io ────────────────────────────────────────────────────────────────
io.use((socket, next) => {
  const { password } = socket.handshake.auth;
  if (password === CHAT_PASSWORD) return next();
  next(new Error("AUTH_FAILED"));
});

io.on("connection", (socket) => {
  let currentUser = null;

  // ── Join ──────────────────────────────────────────────────────────────────
  socket.on("user:join", ({ username }) => {
    if (!username || username.trim().length === 0) return;
    const trimmed = username.trim().slice(0, 24);

    currentUser = {
      id: socket.id,
      username: trimmed,
      color: getNextColor(),
      joinedAt: new Date().toISOString(),
    };
    onlineUsers.set(socket.id, currentUser);

    // Send history to this socket only
    socket.emit("history", messageHistory.slice(-100));

    // Broadcast join message
    const msg = systemMessage(`${trimmed} joined the vault`);
    messageHistory.push(msg);
    if (messageHistory.length > MAX_MESSAGES) messageHistory.shift();
    io.emit("message:new", msg);

    broadcastUserList();
    console.log(`[+] ${trimmed} connected (${socket.id})`);
  });

  // ── Send message ──────────────────────────────────────────────────────────
  socket.on("message:send", ({ text }) => {
    if (!currentUser || !text || text.trim().length === 0) return;
    const trimmed = text.trim().slice(0, 2000);

    const msg = {
      id: uuidv4(),
      type: "chat",
      userId: currentUser.id,
      username: currentUser.username,
      color: currentUser.color,
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    messageHistory.push(msg);
    if (messageHistory.length > MAX_MESSAGES) messageHistory.shift();
    io.emit("message:new", msg);

    // Stop typing when message sent
    typingUsers.delete(socket.id);
    io.emit("typing:update", getTypingList());
  });

  // ── Typing ────────────────────────────────────────────────────────────────
  socket.on("typing:start", () => {
    if (!currentUser) return;
    typingUsers.add(socket.id);
    io.emit("typing:update", getTypingList());
  });

  socket.on("typing:stop", () => {
    typingUsers.delete(socket.id);
    io.emit("typing:update", getTypingList());
  });

  // ── Disconnect ────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    if (!currentUser) return;
    onlineUsers.delete(socket.id);
    typingUsers.delete(socket.id);

    const msg = systemMessage(`${currentUser.username} left the vault`);
    messageHistory.push(msg);
    if (messageHistory.length > MAX_MESSAGES) messageHistory.shift();
    io.emit("message:new", msg);
    io.emit("typing:update", getTypingList());
    broadcastUserList();
    console.log(`[-] ${currentUser.username} disconnected`);
  });

  function getTypingList() {
    return Array.from(typingUsers)
      .map((sid) => onlineUsers.get(sid))
      .filter(Boolean)
      .map(({ username, color }) => ({ username, color }));
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n  Adhi Secret Chat running on http://localhost:${PORT}`);
  console.log(`  Password: ${CHAT_PASSWORD}`);
  console.log(`  Set CHAT_PASSWORD env var to change it\n`);
});
