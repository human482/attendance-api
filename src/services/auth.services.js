import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { conflict, unauthorized } from '../middleware/errorHandler.js';

const publicUser = { id: true, email: true, name: true, role: true, createdAt: true };

function signToken(user) {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

export async function register({ email, name, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw conflict('Пользователь с таким email уже зарегистрирован');
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  // Роль не принимается от клиента: публичная регистрация всегда создаёт role = user
  const user = await prisma.user.create({
    data: { email, name, passwordHash, role: 'user' },
    select: publicUser,
  });
  return user;
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Одинаковое сообщение для «нет пользователя» и «неверный пароль»
  if (!user || !(await argon2.verify(user.passwordHash, password))) {
    throw unauthorized('Неверный email или пароль');
  }
  const { passwordHash, ...safe } = user;
  return { accessToken: signToken(user), user: safe };
}

export const listUsers = () => prisma.user.findMany({ select: publicUser, orderBy: { id: 'asc' } });
