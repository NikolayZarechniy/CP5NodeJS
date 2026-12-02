const prisma = require('../config/index');
const { verifyAccessToken } = require('../utils/jwt');

async function socketAuth(socket, next) {
  const token =
    socket.handshake.auth.token ||
    socket.handshake.headers.authorization?.split(' ')[1];

  if (!token) {
    return next(new Error('Токен не предоставлен'));
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, name: true, role: true },
    });

    if (!user) {
      return next(new Error('Пользователь не найден'));
    }

    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Недействительный токен'));
  }
}

module.exports = { socketAuth };
