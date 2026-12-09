// Страница «Занятие» (lesson.html?id=...): отметка посещаемости студентов.
import {
  $,
  STATUS,
  STATUS_TITLE,
  api,
  confirmDialog,
  fmtDate,
  h,
  initPage,
  run,
  toast,
} from './app.js';
import { openLessonForm } from './lesson-form.js';

const me = await initPage();

const id = Number(new URLSearchParams(location.search).get('id'));
if (!id) location.replace('lessons.html');

let lesson;
let students;
let marks;
let canEdit;

async function load() {
  lesson = await api('/lessons/' + id).catch((e) => {
    if (e.status === 404) location.replace('lessons.html');
    throw e;
  });
  students = await api('/students?groupId=' + lesson.groupId);
  marks = new Map(lesson.attendances.map((a) => [a.studentId, a]));
  canEdit = me.role === 'admin' || lesson.teacherId === me.id;

  $('lesson-title').textContent = lesson.subject;
  $('lesson-meta').textContent =
    `${lesson.group.name} · ${fmtDate(lesson.date)} · ${lesson.teacher.name}`;
  $('lesson-actions').hidden = !canEdit;
  $('lesson-readonly').hidden = canEdit;
  $('mark-all-row').hidden = !(canEdit && students.length);
  $('attendance-empty').hidden = students.length > 0;
  draw();
}

function drawSummary() {
  const c = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
  marks.forEach((a) => {
    c[a.status]++;
  });
  $('lesson-summary').replaceChildren(
    ...Object.keys(c).map((k) => h('span', {}, `${STATUS_TITLE[k]}: `, h('b', {}, c[k]))),
    h('span', {}, 'Не отмечено: ', h('b', {}, students.length - marks.size)),
  );
}

function draw() {
  $('attendance-body').replaceChildren(
    ...students.map((s) => {
      const m = marks.get(s.id);
      const comment = h('input', {
        type: 'text',
        maxlength: 255,
        placeholder: 'Комментарий',
        value: m?.comment || '',
        disabled: !canEdit,
        'aria-label': 'Комментарий для ' + s.fullName,
      });
      comment.addEventListener('change', () => saveComment(s, comment));
      const buttons = Object.keys(STATUS).map((k) =>
        h(
          'button',
          {
            type: 'button',
            'data-s': k,
            title: STATUS_TITLE[k],
            class: m?.status === k ? 'on' : '',
            disabled: !canEdit,
            onclick: () => setStatus(s, k, comment),
          },
          STATUS[k],
        ),
      );
      return h(
        'tr',
        {},
        h(
          'td',
          {},
          s.fullName,
          h('div', { class: 'muted', style: 'font-size:12px' }, s.studentCode),
        ),
        h('td', {}, h('div', { class: 'seg', role: 'group' }, buttons)),
        h('td', {}, comment),
        h(
          'td',
          {},
          canEdit && m
            ? h('button', { class: 'btn small', onclick: () => clearMark(s) }, 'Сбросить')
            : null,
        ),
      );
    }),
  );
  drawSummary();
}

async function setStatus(student, status, commentInput) {
  const existing = marks.get(student.id);
  const comment = commentInput.value.trim();
  const saved = await run(() =>
    existing
      ? api('/attendance/' + existing.id, { method: 'PATCH', body: { status, comment } })
      : api('/attendance', {
          method: 'POST',
          body: { lessonId: lesson.id, studentId: student.id, status, comment },
        }),
  );
  if (saved) {
    marks.set(student.id, saved);
    draw();
  }
}

async function saveComment(student, input) {
  const existing = marks.get(student.id);
  if (!existing) return;
  const saved = await run(
    () =>
      api('/attendance/' + existing.id, {
        method: 'PATCH',
        body: { comment: input.value.trim() },
      }),
    'Комментарий сохранён',
  );
  if (saved) marks.set(student.id, saved);
}

async function clearMark(student) {
  const existing = marks.get(student.id);
  if (!existing) return;
  const ok = await run(async () => {
    await api('/attendance/' + existing.id, { method: 'DELETE' });
    return true;
  });
  if (ok) {
    marks.delete(student.id);
    draw();
  }
}

$('btn-mark-all').addEventListener('click', async () => {
  for (const s of students) {
    if (marks.has(s.id)) continue;
    const saved = await run(() =>
      api('/attendance', {
        method: 'POST',
        body: { lessonId: lesson.id, studentId: s.id, status: 'PRESENT' },
      }),
    );
    if (saved) marks.set(s.id, saved);
  }
  draw();
  toast('Остальные студенты отмечены присутствующими');
});

$('btn-edit-lesson').addEventListener('click', async () => {
  const groups = await api('/groups');
  openLessonForm(groups, lesson, load);
});

$('btn-delete-lesson').addEventListener('click', () =>
  confirmDialog('Удалить занятие вместе со всеми отметками?', async () => {
    const ok = await run(async () => {
      await api('/lessons/' + id, { method: 'DELETE' });
      return true;
    });
    if (ok) location.href = 'lessons.html';
  }),
);

await load();
