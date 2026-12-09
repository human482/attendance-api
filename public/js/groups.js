// Страница «Группы» (groups.html): просмотр; администратор добавляет, изменяет и удаляет.
import {
  $,
  api,
  bindDialogForm,
  confirmDialog,
  h,
  initPage,
  openDialog,
  run,
  toast,
} from './app.js';

const me = await initPage();
const isAdmin = me.role === 'admin';
let editing = null;

async function load() {
  const groups = await api('/groups');
  $('groups-empty').hidden = groups.length > 0;
  $('groups-body').replaceChildren(
    ...groups.map((g) =>
      h(
        'tr',
        {},
        h('td', {}, h('a', { href: 'students.html?groupId=' + g.id }, g.name)),
        h('td', {}, g.course),
        h('td', {}, g._count.students),
        h(
          'td',
          {},
          isAdmin
            ? h(
                'div',
                { class: 'actions' },
                h('button', { class: 'btn small', onclick: () => openForm(g) }, 'Изменить'),
                h('button', { class: 'btn small danger', onclick: () => remove(g) }, 'Удалить'),
              )
            : null,
        ),
      ),
    ),
  );
}

function openForm(group) {
  editing = group;
  $('dlg-group-title').textContent = group ? 'Изменить группу' : 'Новая группа';
  $('g_name').value = group ? group.name : '';
  $('g_course').value = group ? group.course : '';
  openDialog('dlg-group');
}

bindDialogForm('form-group', async () => {
  const body = { name: $('g_name').value, course: Number($('g_course').value) };
  if (editing) await api('/groups/' + editing.id, { method: 'PATCH', body });
  else await api('/groups', { method: 'POST', body });
  toast('Сохранено');
  await load();
});

function remove(g) {
  confirmDialog(`Удалить группу ${g.name}?`, async () => {
    const ok = await run(async () => {
      await api('/groups/' + g.id, { method: 'DELETE' });
      return true;
    }, 'Группа удалена');
    if (ok) await load();
  });
}

$('btn-new-group').addEventListener('click', () => openForm(null));
await load();
