import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const api = request(app);
const uid = Date.now();
let adminToken, userToken, otherToken, userId;
let groupId, studentId, lessonId, attId;

const auth = (t) => ({ Authorization: `Bearer ${t}` });
const login = async (email, password) =>
  (await api.post('/api/auth/login').send({ email, password })).body.accessToken;

before(async () => {
  adminToken = await login('admin@college.kz', 'Admin12345');
});
after(() => prisma.$disconnect());

test('AUTH: регистрация возвращает 201 без passwordHash, роль всегда user', async () => {
  const res = await api.post('/api/auth/register').send({
    email: `u${uid}@test.kz`,
    name: 'Тест Пользователь',
    password: 'Password123',
    role: 'admin',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.role, 'user');
  assert.equal(res.body.passwordHash, undefined);
  userId = res.body.id;
});
test('AUTH: повторный email -> 409', async () => {
  const res = await api
    .post('/api/auth/register')
    .send({ email: `u${uid}@test.kz`, name: 'Тест', password: 'Password123' });
  assert.equal(res.status, 409);
});
test('AUTH: невалидные данные -> 400', async () => {
  const res = await api
    .post('/api/auth/register')
    .send({ email: 'bad', name: 'A', password: '123' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error.details.length >= 3);
});
test('AUTH: login 200 + JWT; неверный пароль -> 401', async () => {
  const ok = await api
    .post('/api/auth/login')
    .send({ email: `u${uid}@test.kz`, password: 'Password123' });
  assert.equal(ok.status, 200);
  assert.match(ok.body.accessToken, /^[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.equal(ok.body.user.passwordHash, undefined);
  userToken = ok.body.accessToken;
  const bad = await api
    .post('/api/auth/login')
    .send({ email: `u${uid}@test.kz`, password: 'wrongpass1' });
  assert.equal(bad.status, 401);
});
test('AUTH: второй пользователь для проверки владельца', async () => {
  await api
    .post('/api/auth/register')
    .send({ email: `o${uid}@test.kz`, name: 'Другой Преподаватель', password: 'Password123' });
  otherToken = await login(`o${uid}@test.kz`, 'Password123');
  assert.ok(otherToken);
});
test('ДОСТУП: без токена -> 401, битый токен -> 401', async () => {
  assert.equal((await api.get('/api/groups')).status, 401);
  assert.equal((await api.get('/api/groups').set(auth('abc.def.ghi'))).status, 401);
});
test('ДОСТУП: user на admin-маршрутах -> 403, admin -> 200', async () => {
  assert.equal(
    (await api.post('/api/groups').set(auth(userToken)).send({ name: 'X-1', course: 1 })).status,
    403,
  );
  assert.equal((await api.get('/api/users').set(auth(userToken))).status, 403);
  const r = await api.get('/api/users').set(auth(adminToken));
  assert.equal(r.status, 200);
  assert.ok(r.body.every((u) => u.passwordHash === undefined));
});
test('GROUPS/STUDENTS: admin создаёт группу и студента (201)', async () => {
  const g = await api
    .post('/api/groups')
    .set(auth(adminToken))
    .send({ name: `ТЕСТ-${uid}`, course: 1 });
  assert.equal(g.status, 201);
  groupId = g.body.id;
  const s = await api
    .post('/api/students')
    .set(auth(adminToken))
    .send({ fullName: 'Тестов Студент', studentCode: `T${uid}`, groupId });
  assert.equal(s.status, 201);
  studentId = s.body.id;
  const dup = await api
    .post('/api/students')
    .set(auth(adminToken))
    .send({ fullName: 'Тестов Дубль', studentCode: `T${uid}`, groupId });
  assert.equal(dup.status, 409);
  const fk = await api
    .post('/api/students')
    .set(auth(adminToken))
    .send({ fullName: 'Без Группы', studentCode: `F${uid}`, groupId: 999999 });
  assert.equal(fk.status, 409);
});
test('СВЯЗАННЫЙ ЗАПРОС: GET /groups/:id включает students', async () => {
  const r = await api.get(`/api/groups/${groupId}`).set(auth(userToken));
  assert.equal(r.status, 200);
  assert.equal(r.body.students.length, 1);
});
test('LESSONS: user создаёт занятие, teacherId берётся из токена', async () => {
  const r = await api
    .post('/api/lessons')
    .set(auth(userToken))
    .send({ subject: 'Тестовое занятие', date: '2026-12-07T09:00:00Z', groupId, teacherId: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.body.teacherId, userId);
  lessonId = r.body.id;
});
test('ATTENDANCE: полный CRUD', async () => {
  const c = await api
    .post('/api/attendance')
    .set(auth(userToken))
    .send({ lessonId, studentId, status: 'PRESENT' });
  assert.equal(c.status, 201);
  assert.equal(c.body.markedBy.id, userId);
  attId = c.body.id;

  const list = await api.get(`/api/attendance?lessonId=${lessonId}`).set(auth(userToken));
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);

  const one = await api.get(`/api/attendance/${attId}`).set(auth(userToken));
  assert.equal(one.status, 200);
  assert.equal(one.body.student.id, studentId);

  const p = await api
    .patch(`/api/attendance/${attId}`)
    .set(auth(userToken))
    .send({ status: 'LATE', comment: 'Опоздал на 10 минут' });
  assert.equal(p.status, 200);
  assert.equal(p.body.status, 'LATE');

  const dup = await api
    .post('/api/attendance')
    .set(auth(userToken))
    .send({ lessonId, studentId, status: 'ABSENT' });
  assert.equal(dup.status, 409);
});
test('ATTENDANCE: валидация и 404', async () => {
  assert.equal(
    (
      await api
        .post('/api/attendance')
        .set(auth(userToken))
        .send({ lessonId, studentId, status: 'MAYBE' })
    ).status,
    400,
  );
  assert.equal((await api.get('/api/attendance/abc').set(auth(userToken))).status, 400);
  assert.equal((await api.get('/api/attendance/999999').set(auth(userToken))).status, 404);
  assert.equal(
    (await api.patch(`/api/attendance/${attId}`).set(auth(userToken)).send({})).status,
    400,
  );
});
test('ВЛАДЕЛЕЦ: чужой user -> 403, admin -> 200', async () => {
  assert.equal(
    (await api.patch(`/api/attendance/${attId}`).set(auth(otherToken)).send({ status: 'ABSENT' }))
      .status,
    403,
  );
  assert.equal((await api.delete(`/api/lessons/${lessonId}`).set(auth(otherToken))).status, 403);
  assert.equal(
    (
      await api
        .post('/api/attendance')
        .set(auth(otherToken))
        .send({ lessonId, studentId, status: 'ABSENT' })
    ).status,
    403,
  );
  assert.equal(
    (await api.patch(`/api/attendance/${attId}`).set(auth(adminToken)).send({ status: 'EXCUSED' }))
      .status,
    200,
  );
});
test('ОТЧЁТ: сводка по группе', async () => {
  const groups = await api.get('/api/groups').set(auth(userToken));
  const seeded = groups.body.find((g) => g.name === 'ПО-23-1');
  const r = await api.get(`/api/reports/groups/${seeded.id}/attendance`).set(auth(userToken));
  assert.equal(r.status, 200);
  assert.ok(r.body.students.length > 0);
  assert.ok('attendancePercent' in r.body.students[0]);
});
test('DELETE: 204, повторно 404; группа со студентами -> 409', async () => {
  assert.equal((await api.delete(`/api/attendance/${attId}`).set(auth(userToken))).status, 204);
  assert.equal((await api.delete(`/api/attendance/${attId}`).set(auth(userToken))).status, 404);
  assert.equal((await api.delete(`/api/groups/${groupId}`).set(auth(adminToken))).status, 409);
  assert.equal((await api.delete(`/api/lessons/${lessonId}`).set(auth(userToken))).status, 204);
  assert.equal((await api.delete(`/api/students/${studentId}`).set(auth(adminToken))).status, 204);
  assert.equal((await api.delete(`/api/groups/${groupId}`).set(auth(adminToken))).status, 204);
});
test('ПРОЧЕЕ: неизвестный маршрут 404, битый JSON 400', async () => {
  assert.equal((await api.get('/api/nothing')).status, 404);
  const r = await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
  assert.equal(r.status, 400);
});
test('САЙТ: страницы входа, занятий, групп, студентов, отчётов и скрипты раздаются, API по-прежнему отвечает JSON', async () => {
  const page = await api.get('/');
  assert.equal(page.status, 200);
  assert.match(page.headers['content-type'], /text\/html/);
  assert.match(page.text, /Учёт посещаемости/);
  for (const file of [
    'lessons.html',
    'lesson.html',
    'groups.html',
    'students.html',
    'reports.html',
    'users.html',
    'css/styles.css',
    'js/app.js',
    'js/lessons.js',
  ]) {
    assert.equal((await api.get('/' + file)).status, 200, file);
  }
  const miss = await api.get('/api/unknown');
  assert.equal(miss.status, 404);
  assert.match(miss.headers['content-type'], /json/);
});
