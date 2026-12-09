import { prisma } from '../config/prisma.js';
import { notFound } from '../middleware/errorHandler.js';

export const list = ({ groupId }) =>
  prisma.student.findMany({
    where: groupId ? { groupId } : undefined,
    orderBy: { fullName: 'asc' },
    include: { group: { select: { id: true, name: true } } },
  });

export async function getById(id) {
  const s = await prisma.student.findUnique({ where: { id }, include: { group: true } });
  if (!s) throw notFound('Студент не найден');
  return s;
}

export const create = (data) => prisma.student.create({ data });
export const update = (id, data) => prisma.student.update({ where: { id }, data });
export const remove = (id) => prisma.student.delete({ where: { id } });
