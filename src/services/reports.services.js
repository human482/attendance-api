import { prisma } from '../config/prisma.js';
import { notFound } from '../middleware/errorHandler.js';

/** Сводка посещаемости группы: по каждому студенту — число отметок по статусам и процент. */
export async function groupSummary(groupId) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { students: { orderBy: { fullName: 'asc' }, select: { id: true, fullName: true } } },
  });
  if (!group) throw notFound('Группа не найдена');

  const rows = await prisma.attendance.groupBy({
    by: ['studentId', 'status'],
    where: { student: { groupId } },
    _count: { _all: true },
  });

  const students = group.students.map((s) => {
    const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    for (const r of rows) if (r.studentId === s.id) counts[r.status] = r._count._all;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    // «Присутствовал» и «опоздал» считаются посещением
    const attended = counts.PRESENT + counts.LATE;
    return {
      studentId: s.id,
      fullName: s.fullName,
      ...counts,
      total,
      attendancePercent: total ? Math.round((attended / total) * 1000) / 10 : null,
    };
  });
  return { groupId: group.id, group: group.name, students };
}
