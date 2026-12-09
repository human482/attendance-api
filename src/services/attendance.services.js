import { prisma } from '../config/prisma.js';
import { notFound, forbidden, badRequest, conflict } from '../middleware/errorHandler.js';

const include = {
  student: { select: { id: true, fullName: true, studentCode: true } },
  lesson: { select: { id: true, subject: true, date: true, groupId: true } },
  markedBy: { select: { id: true, name: true } },
};

export const list = ({ lessonId, studentId, status }) =>
  prisma.attendance.findMany({
    where: { lessonId, studentId, status },
    orderBy: { id: 'asc' },
    include,
  });

export async function getById(id) {
  const a = await prisma.attendance.findUnique({ where: { id }, include });
  if (!a) throw notFound('Запись посещаемости не найдена');
  return a;
}

export async function create({ lessonId, studentId, status, comment }, user) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) throw notFound('Занятие не найдено');
  if (user.role !== 'admin' && lesson.teacherId !== user.id) {
    throw forbidden('Отмечать посещаемость можно только на своих занятиях');
  }
  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) throw notFound('Студент не найден');
  if (student.groupId !== lesson.groupId) {
    throw badRequest('Студент не принадлежит группе этого занятия');
  }
  const dup = await prisma.attendance.findUnique({
    where: { lessonId_studentId: { lessonId, studentId } },
  });
  if (dup) throw conflict('Посещаемость этого студента на данном занятии уже отмечена');
  return prisma.attendance.create({
    data: { lessonId, studentId, status, comment, markedById: user.id },
    include,
  });
}

async function assertOwner(id, user) {
  const a = await prisma.attendance.findUnique({ where: { id } });
  if (!a) throw notFound('Запись посещаемости не найдена');
  if (user.role !== 'admin' && a.markedById !== user.id) {
    throw forbidden('Изменять можно только свои отметки');
  }
}

export async function update(id, data, user) {
  await assertOwner(id, user);
  return prisma.attendance.update({ where: { id }, data, include });
}

export async function remove(id, user) {
  await assertOwner(id, user);
  return prisma.attendance.delete({ where: { id } });
}
