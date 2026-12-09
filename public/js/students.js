// Страница «Студенты» (students.html): список по группе; администратор управляет записями.
import {
  $,
  api,
  bindDialogForm,
  confirmDialog,
  fillGroups,
  h,
  initPage,
  openDialog,
  run,
  toast,
} from './app.js';

const me = await initPage();
const isAdmin = me.role === 'admin';
const groups = await api('/groups');
let editing = null;

fillGroups($('sgroup'), groups, 'Все группы');
$('sgroup').value = new URLSearchParams(location.search).get('groupId') || '';

async function load() {
  const list = await run(() =>
    api('/students' + ($('sgroup').value ? '?groupId=' + $('sgroup').value : '')),
  );
  if (!list) return;
  $('students-empty').hidden = list.length > 0;
  $('students-body').replaceChildren(
    ...list.map((s) =>
      h(
        'tr',
        {},
        h('td', {}, s.fullName),
        h('td', {}, s.studentCode),
        h('td', {}, s.group.name),
        h(
          'td',
          {},
          isAdmin
            ? h(
                'div',
                { class: 'actions' },
                h('button', { class: 'btn small', onclick: () => openForm(s) }, 'Изменить'),
                h('button', { class: 'btn small danger', onclick: () => remove(s) }, 'Удалить'),
              )
            : null,
        ),
      ),
    ),
  );
}

function openForm(student) {
  editing = student;
  fillGroups($('s_group'), groups);
  $('dlg-student-title').textContent = student ? 'Изменить студента' : 'Новый студент';
  $('s_name').value = student ? student.fullName : '';
  $('s_code').value = student ? student.studentCode : '';
  $('s_group').value = student ? student.groupId : $('sgroup').value || groups[0]?.id || '';
  openDialog('dlg-student');
}

bindDialogForm('form-student', async () => {
  const body = {
    fullName: $('s_name').value,
    studentCode: $('s_code').value,
    groupId: Number($('s_group').value),
  };
  if (editing) await api('/students/' + editing.id, { method: 'PATCH', body });
  else await api('/students', { method: 'POST', body });
  toast('Сохранено');
  await load();
});

function remove(s) {
  confirmDialog(`Удалить студента ${s.fullName} и его отметки?`, async () => {
    const ok = await run(async () => {
      await api('/students/' + s.id, { method: 'DELETE' });
      return true;
    }, 'Студент удалён');
    if (ok) await load();
  });
}

$('sgroup').addEventListener('change', load);
$('btn-new-student').addEventListener('click', () => openForm(null));
await load();
