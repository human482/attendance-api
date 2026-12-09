import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { unauthorized, forbidden } from '../middleware/errorHandler.js';

/** Проверяет заголовок Authorization: Bearer <token> и кладёт пользователя в req.user. */
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token)
    throw unauthorized('Отсутствует токен Authorization: Bearer <token>');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized('Недействительный или просроченный токен');
  }
  // Роль берётся из БД, а не из токена — смена роли действует сразу.
  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) throw unauthorized('Пользователь токена не найден');
  req.user = user;
  next();
}

/** Фабрика: допускает только перечисленные роли. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden(`Требуется роль: ${roles.join(' или ')}`);
    next();
  };
