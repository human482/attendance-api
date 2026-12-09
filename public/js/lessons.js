// Страница «Занятия» (lessons.html): список с фильтрами и создание занятия.
import { $, api, fillGroups, fmtDate, h, initPage, run } from './app.js';
import { openLessonForm } from './lesson-form.js';

await initPage();

const groups = await api('/groups');
const qs = new URLSearchParams(location.search);
fillGroups($('fgroup'), groups, 'Все группы');
$('fgroup').value = qs.get('groupId') || '';

async function load() {
  const p = new URLSearchParams();
  if ($('fgroup').value) p.set('groupId', $('fgroup').value);
  if ($('ffrom').value) p.set('from', new Date($('ffrom').value + 'T00:00:00').toISOString());
  if ($('fto').value) p.set('to', new Date($('fto').value + 'T23:59:59').toISOString());
  const lessons = await run(() => api('/lessons' + (p.toString() ? '?' + p : '')));
  if (!lessons) return;
  $('lessons-empty').hidden = lessons.length > 0;
  $('lessons-body').replaceChildren(
    ...lessons.map((l) =>
      h(
        'tr',
        {},
        h('td', {}, fmtDate(l.date)),
        h('td', {}, l.subject),
        h('td', {}, l.group.name),
        h('td', {}, l.teacher.name),
        h(
          'td',
          {},
          h(
            'div',
            { class: 'actions' },
            h('a', { class: 'btn small primary', href: 'lesson.html?id=' + l.id }, 'Открыть'),
          ),
        ),
      ),
    ),
  );
}

for (const id of ['fgroup', 'ffrom', 'fto']) $(id).addEventListener('change', load);
$('btn-new-lesson').addEventListener('click', () => openLessonForm(groups, null, load));
await load();
