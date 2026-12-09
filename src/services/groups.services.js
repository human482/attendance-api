import { prisma } from '../config/prisma.js';
import { notFound } from '../middleware/errorHandler.js';

export const list = () =>
  prisma.group.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { students: true } } },
  });

export async function getById(id) {
  // Связанный запрос: группа вместе со списком студентов
  const group = await prisma.group.findUnique({
    where: { id },
    include: { students: { orderBy: { fullName: 'asc' } } },
  });
  if (!group) throw notFound('Группа не найдена');
  return group;
}

export const create = (data) => prisma.group.create({ data });
export const update = (id, data) => prisma.group.update({ where: { id }, data });
export const remove = (id) => prisma.group.delete({ where: { id } });
