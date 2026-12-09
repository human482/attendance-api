// Диалог создания и изменения занятия; используется на страницах lessons.html и lesson.html.
import { $, api, bindDialogForm, fillGroups, openDialog, toast, toLocalInput } from './app.js';

let editing = null;
let groupList = [];
let afterSave = null;

export function openLessonForm(groups, lesson, done) {
  editing = lesson;
  groupList = groups;
  afterSave = done;
  fillGroups($('l_group'), groups);
  $('dlg-lesson-title').textContent = lesson ? 'Изменить занятие' : 'Новое занятие';
  $('l_subject').value = lesson ? lesson.subject : '';
  $('l_date').value = lesson ? toLocalInput(lesson.date) : '';
  $('l_group').value = lesson ? lesson.groupId : (groupList[0]?.id ?? '');
  openDialog('dlg-lesson');
}

bindDialogForm('form-lesson', async () => {
  const body = {
    subject: $('l_subject').value,
    date: new Date($('l_date').value).toISOString(),
    groupId: Number($('l_group').value),
  };
  if (editing) await api('/lessons/' + editing.id, { method: 'PATCH', body });
  else await api('/lessons', { method: 'POST', body });
  toast(editing ? 'Занятие обновлено' : 'Занятие создано');
  await afterSave();
});
