// Страница «Пользователи» (users.html): только для администратора.
import { $, api, fmtDate, h, initPage } from './app.js';

await initPage({ adminOnly: true });

const users = await api('/users');
$('users-body').replaceChildren(
  ...users.map((u) =>
    h(
      'tr',
      {},
      h('td', {}, u.id),
      h('td', {}, u.name),
      h('td', {}, u.email),
      h('td', {}, h('span', { class: 'badge ' + u.role }, u.role)),
      h('td', {}, fmtDate(u.createdAt)),
    ),
  ),
);
