import { prisma } from '../config/prisma.js';
import { notFound, forbidden } from '../middleware/errorHandler.js';

const teacherSelect = { select: { id: true, name: true } };

export const list = ({ groupId, from, to }) =>
  prisma.lesson.findMany({
    where: {
      groupId: groupId || undefined,
      date: from || to ? { gte: from, lte: to } : undefined,
    },
    orderBy: { date: 'desc' },
    include: { group: { select: { id: true, name: true } }, teacher: teacherSelect },
  });

export async function getById(id) {
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      group: { select: { id: true, name: true } },
      teacher: teacherSelect,
      attendances: { include: { student: { select: { id: true, fullName: true } } } },
    },
  });
  if (!lesson) throw notFound('Занятие не найдено');
  return lesson;
}

/** Возвращает занятие и проверяет, что действие выполняет владелец или администратор. */
export async function assertCanModify(id, user) {
  const lesson = await prisma.lesson.findUnique({ where: { id } });
  if (!lesson) throw notFound('Занятие не найдено');
  if (user.role !== 'admin' && lesson.teacherId !== user.id) {
    throw forbidden('Изменять можно только свои занятия');
  }
  return lesson;
}

// teacherId всегда берётся из подтверждённого req.user.id
export const create = (data, user) =>
  prisma.lesson.create({ data: { ...data, teacherId: user.id } });

export async function update(id, data, user) {
  await assertCanModify(id, user);
  return prisma.lesson.update({ where: { id }, data });
}

export async function remove(id, user) {
  await assertCanModify(id, user);
  return prisma.lesson.delete({ where: { id } });
}
