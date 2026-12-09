import argon2 from 'argon2';
import { prisma } from '../src/config/prisma.js';

// Тестовые данные: 2 пользователя, 8 групп, ~80 студентов, занятия и отметки посещаемости.
const GROUPS = [
  { name: 'ПО-23-1', course: 3 },
  { name: 'ПО-23-2', course: 3 },
  { name: 'ПО-24-1', course: 2 },
  { name: 'ПО-24-2', course: 2 },
  { name: 'ИС-23-1', course: 3 },
  { name: 'ИС-24-1', course: 2 },
  { name: 'ВТ-25-1', course: 1 },
  { name: 'ВТ-25-2', course: 1 },
];
const NAMES = [
  'Ахметов Алихан',
  'Нурланова Дана',
  'Сатыбалдиев Ермек',
  'Ким Алина',
  'Бекова Мадина',
  'Тулегенов Арман',
  'Омаров Данияр',
  'Серикбаева Аружан',
  'Жумабаев Нурсултан',
  'Касымова Айым',
  'Петров Иван',
  'Смирнова Анна',
  'Абдрахманов Тимур',
  'Искакова Томирис',
  'Кузнецов Максим',
  'Ли Виктория',
  'Мусаев Расул',
  'Нургалиева Жанель',
  'Оспанов Али',
  'Павлова Екатерина',
  'Рахимов Диас',
  'Сулейменова Аяла',
  'Токтаров Бекзат',
  'Усенова Каусар',
  'Файзуллин Руслан',
  'Хасенова Дильназ',
  'Шаймерденов Ерасыл',
  'Юсупова Милана',
  'Ибраев Санжар',
  'Жакупова Малика',
  'Қайратов Нұрлан',
  'Лебедев Артём',
  'Мукашева Асель',
  'Никитин Глеб',
  'Орлова София',
  'Пак Даниил',
  'Сагындыков Айдос',
  'Тен Эльвира',
  'Ушаков Кирилл',
  'Фролова Дарья',
  'Хамитов Мирас',
  'Цой Алексей',
  'Чернова Полина',
  'Шмидт Анастасия',
  'Эрназаров Тамерлан',
  'Яковлев Егор',
  'Алимбекова Мерей',
  'Байжанов Асхат',
  'Волкова Ксения',
  'Галиев Ренат',
  'Досымова Аиша',
  'Есенов Мади',
  'Жунусова Карина',
  'Зайцев Станислав',
  'Исаева Алия',
  'Калиев Олжас',
  'Лукпанова Сабина',
  'Миронов Денис',
  'Нуркенов Адиль',
  'Оразова Фариза',
  'Прохоров Андрей',
  'Рыскулова Томирис',
  'Сатпаев Ернар',
  'Турсынова Гульназ',
  'Уразбаев Сабит',
  'Федорова Алёна',
  'Хан Станислав',
  'Цветкова Вера',
  'Шакенов Аманжол',
  'Щербаков Влад',
  'Ыдырысов Нуржан',
  'Эйтмуханова Алина',
  'Юн Валерия',
  'Яхьяев Руслан',
  'Абишева Меруерт',
  'Баймуратов Жандос',
  'Власов Никита',
  'Гайдукова Мария',
  'Давыдов Артур',
  'Ермекова Нургуль',
];
const SUBJECTS = [
  'Разработка браузерных приложений',
  'Базы данных',
  'Алгоритмы и структуры данных',
  'Операционные системы',
];
const DATES = ['2026-12-01T09:00:00Z', '2026-12-03T09:00:00Z', '2026-12-05T09:00:00Z'];
const STATUSES = [
  'PRESENT',
  'PRESENT',
  'PRESENT',
  'LATE',
  'PRESENT',
  'ABSENT',
  'PRESENT',
  'EXCUSED',
  'PRESENT',
  'PRESENT',
];

async function main() {
  await prisma.attendance.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.student.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await argon2.hash('Admin12345', { type: argon2.argon2id });
  const teacherHash = await argon2.hash('gggg', { type: argon2.argon2id });
  await prisma.user.create({
    data: {
      email: 'admin@college.kz',
      name: 'Администратор',
      passwordHash: adminHash,
      role: 'admin',
    },
  });
  const teacher = await prisma.user.create({
    data: { email: 'ggg@college.gmail', name: 'Пацан', passwordHash: teacherHash, role: 'user' },
  });

  let n = 0;
  for (const [gi, g] of GROUPS.entries()) {
    const group = await prisma.group.create({ data: g });
    const size = 8 + (gi % 4); // от 8 до 11 студентов в группе
    const students = [];
    for (let i = 0; i < size; i++) {
      students.push(
        await prisma.student.create({
          data: {
            fullName: NAMES[n % NAMES.length],
            studentCode: `S${25 - g.course + 1}${String(gi + 1).padStart(2, '0')}${String(i + 1).padStart(2, '0')}`,
            groupId: group.id,
          },
        }),
      );
      n++;
    }
    for (const [li, date] of DATES.entries()) {
      const lesson = await prisma.lesson.create({
        data: {
          subject: SUBJECTS[(gi + li) % SUBJECTS.length],
          date: new Date(date),
          groupId: group.id,
          teacherId: teacher.id,
        },
      });
      for (const [si, st] of students.entries()) {
        await prisma.attendance.create({
          data: {
            lessonId: lesson.id,
            studentId: st.id,
            status: STATUSES[(si * 3 + li * 2 + gi) % STATUSES.length],
            markedById: teacher.id,
          },
        });
      }
    }
  }
  const [g, s] = await Promise.all([prisma.group.count(), prisma.student.count()]);
  console.log(`Seed выполнен: групп ${g}, студентов ${s}.`);
}

main().finally(() => prisma.$disconnect());
