// Страница «Отчёты» (reports.html): сводка посещаемости по студентам выбранной группы.
import { $, api, fillGroups, h, initPage, run } from './app.js';

await initPage();

const groups = await api('/groups');
fillGroups($('rgroup'), groups);

async function load() {
  const noGroups = !$('rgroup').value;
  $('report-empty').hidden = !noGroups;
  if (noGroups) {
    $('report-body').replaceChildren();
    return;
  }
  const r = await run(() => api(`/reports/groups/${$('rgroup').value}/attendance`));
  if (!r) return;
  $('report-body').replaceChildren(
    ...r.students.map((s) => {
      const p = s.attendancePercent;
      const cls = p === null ? '' : p >= 80 ? '' : p >= 60 ? 'mid' : 'low';
      return h(
        'tr',
        {},
        h('td', {}, s.fullName),
        h('td', {}, s.PRESENT),
        h('td', {}, s.ABSENT),
        h('td', {}, s.LATE),
        h('td', {}, s.EXCUSED),
        h('td', {}, s.total),
        h(
          'td',
          {},
          p === null
            ? h('span', { class: 'muted' }, 'нет данных')
            : [
                h('span', { class: 'bar ' + cls }, h('span', { style: `width:${p}%` })),
                ' ',
                h('b', {}, p + '%'),
              ],
        ),
      );
    }),
  );
}

$('rgroup').addEventListener('change', load);
await load();
