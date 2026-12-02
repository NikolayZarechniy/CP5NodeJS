const { Server } = require('socket.io');
const { socketAuth } = require('./auth');

const onlineUsers = new Map();

function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on('connection', (socket) => {
    const { id: userId, name } = socket.user;

    onlineUsers.set(userId, socket.id);

    socket.broadcast.emit('user:online', {
      userId,
      name,
      onlineCount: onlineUsers.size,
    });

    socket.emit('users:list', Array.from(onlineUsers.keys()));

    socket.on('message:send', (data) => {
      const message = {
        id: Date.now(),
        text: data.text,
        author: { id: userId, name },
        createdAt: new Date().toISOString(),
      };

      io.emit('message:new', message);
    });

    socket.on('room:join', (roomId) => {
      socket.join(roomId);
      socket.to(roomId).emit('room:user_joined', { userId, name, roomId });
      socket.emit('room:joined', { roomId });
    });

    socket.on('room:leave', (roomId) => {
      socket.leave(roomId);
      socket.to(roomId).emit('room:user_left', { userId, name, roomId });
    });

    socket.on('room:message', (data) => {
      const { roomId, text } = data;

      const message = {
        id: Date.now(),
        text,
        author: { id: userId, name },
        roomId,
        createdAt: new Date().toISOString(),
      };

      io.to(roomId).emit('room:message', message);
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);

      io.emit('user:offline', {
        userId,
        name,
        onlineCount: onlineUsers.size,
      });
    });
  });

  return io;
}

module.exports = { initSocket };
