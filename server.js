/**
 * server.js — WebRTC Signaling Server
 * 
 * Handles peer discovery and connection negotiation for video conferencing.
 * Clients connect via Socket.io and exchange WebRTC offers/answers/ICE candidates.
 * 
 * Run with: node server.js
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// ── Room management ──────────────────────────────────────────
// Structure: { roomId: { userId: { socketId, displayName, ... } } }
const rooms = {};

// ── HTTP endpoints ───────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/rooms', (req, res) => {
  const roomList = Object.entries(rooms).map(([roomId, users]) => ({
    roomId,
    userCount: Object.keys(users).length,
    users: Object.values(users).map(u => ({ id: u.userId, name: u.displayName }))
  }));
  res.json({ rooms: roomList });
});

// ── Socket.io events ────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[${new Date().toISOString()}] User connected: ${socket.id}`);

  // User joins a room
  socket.on('join-room', (data) => {
    const { roomId, userId, displayName } = data;
    
    // Create room if it doesn't exist
    if (!rooms[roomId]) {
      rooms[roomId] = {};
    }

    // Reject if room is full (max 3 people for MVP)
    if (Object.keys(rooms[roomId]).length >= 3) {
      socket.emit('room-full', { message: 'Room is full (max 3 people)' });
      return;
    }

    // Join socket to room
    socket.join(roomId);

    // Register this user in the room
    rooms[roomId][userId] = {
      userId,
      socketId: socket.id,
      displayName
    };

    // Get list of existing peers (everyone except this new user)
    const existingPeers = Object.entries(rooms[roomId])
      .filter(([id]) => id !== userId)
      .map(([id, data]) => ({
        userId: id,
        displayName: data.displayName
      }));

    // Tell the new user who's already in the room
    socket.emit('peers-in-room', { peers: existingPeers });

    // Broadcast to everyone else that a new peer joined
    socket.to(roomId).emit('peer-joined', {
      userId,
      displayName
    });

    console.log(`[${new Date().toISOString()}] ${displayName} joined room ${roomId}. Users: ${Object.keys(rooms[roomId]).length}`);
  });

  // Peer A sends an offer to Peer B
  socket.on('send-offer', (data) => {
    const { to, offer, roomId } = data;
    io.to(roomId).emit('receive-offer', {
      from: socket.id,
      offer
    });
  });

  // Peer B sends an answer back to Peer A
  socket.on('send-answer', (data) => {
    const { to, answer, roomId } = data;
    io.to(roomId).emit('receive-answer', {
      from: socket.id,
      answer
    });
  });

  // ICE candidate from any peer
  socket.on('send-ice-candidate', (data) => {
    const { candidate, roomId } = data;
    socket.to(roomId).emit('receive-ice-candidate', {
      from: socket.id,
      candidate
    });
  });

  // User disconnects
  socket.on('disconnect', () => {
    // Find and remove this user from all rooms
    for (const roomId in rooms) {
      for (const userId in rooms[roomId]) {
        if (rooms[roomId][userId].socketId === socket.id) {
          const displayName = rooms[roomId][userId].displayName;
          delete rooms[roomId][userId];

          // Notify others in the room
          io.to(roomId).emit('peer-left', { userId });
          
          // Clean up empty rooms
          if (Object.keys(rooms[roomId]).length === 0) {
            delete rooms[roomId];
          }

          console.log(`[${new Date().toISOString()}] ${displayName} disconnected from ${roomId}`);
          return;
        }
      }
    }
  });

  // Optional: explicit leave-room event
  socket.on('leave-room', (data) => {
    const { roomId, userId } = data;
    if (rooms[roomId] && rooms[roomId][userId]) {
      const displayName = rooms[roomId][userId].displayName;
      delete rooms[roomId][userId];
      socket.leave(roomId);
      
      io.to(roomId).emit('peer-left', { userId });
      
      if (Object.keys(rooms[roomId]).length === 0) {
        delete rooms[roomId];
      }
      
      console.log(`[${new Date().toISOString()}] ${displayName} left ${roomId}`);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🎥 Video Conference Signaling Server running on port ${PORT}`);
  console.log(`📍 Connect from frontend at ws://localhost:${PORT}`);
});
