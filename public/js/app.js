// Общий модуль веб-интерфейса: хранение токена, запросы к API, уведомления, диалоги.
// Подключается в каждой странице (lessons.js, groups.js и т. д.).
// Данные из ответов сервера вставляются только через textContent — HTML не интерпретируется.

export const STATUS = { PRESENT: 'Был', ABSENT: 'Н/б', LATE: 'Опоздал', EXCUSED: 'Уваж.' };
export const STATUS_TITLE = {
  PRESENT: 'Присутствовал',
  ABSENT: 'Отсутствовал',
  LATE: 'Опоздал',
  EXCUSED: 'Отсутствовал по уважительной причине',
};

export const $ = (id) => document.getElementById(id);

// ---------- хранение токена ----------
export const store = {
  get() {
    try {
      return localStorage.getItem('token');
    } catch {
      return null;
    }
  },
  set(t) {
    try {
      localStorage.setItem('token', t);
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem('token');
    } catch {
      /* ignore */
    }
  },
};

// ---------- вспомогательные функции ----------
// Создаёт элемент для строк таблиц; текст добавляется как text-узел.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

let toastTimer;
export function toast(msg, isError = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.className = '';
  }, 3200);
}

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

// Заполняет <select> группами; allLabel добавляет пункт «Все группы».
export function fillGroups(select, groups, allLabel) {
  select.replaceChildren();
  if (allLabel) select.append(h('option', { value: '' }, allLabel));
  for (const g of groups) select.append(h('option', { value: g.id }, g.name));
}

// ---------- запросы к API ----------
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = store.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Нет связи с сервером');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/auth/login')) logout(true);
    const e = data.error || {};
    const err = new Error(
      e.details ? `${e.message}: ${e.details.join('; ')}` : e.message || `Ошибка ${res.status}`,
    );
    err.status = res.status;
    throw err;
  }
  return data;
}
export async function run(fn, okMsg) {
  try {
    const r = await fn();
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    toast(e.message, true);
    return undefined;
  }
}

// ---------- диалоги ----------
document.addEventListener('click', (ev) => {
  if (ev.target.matches('[data-close]')) ev.target.closest('dialog').close();
});

// Подключает обработчик отправки формы внутри диалога; ошибка показывается в блоке .err.
export function bindDialogForm(formId, onSubmit) {
  const form = $(formId);
  const err = form.querySelector('.err');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.textContent = '';
    try {
      await onSubmit();
      form.closest('dialog').close();
    } catch (e) {
      err.textContent = e.message;
    }
  });
}
export function openDialog(dialogId) {
  const dlg = $(dialogId);
  dlg.querySelector('.err')?.replaceChildren();
  dlg.showModal();
}
export function confirmDialog(text, onYes) {
  $('confirm-text').textContent = text;
  $('confirm-yes').onclick = async () => {
    $('dlg-confirm').close();
    await onYes();
  };
  $('dlg-confirm').showModal();
}

// ---------- вход, выход и проверка доступа ----------
export function logout(expired = false) {
  store.clear();
  location.href = 'index.html' + (expired ? '?expired=1' : '');
}

// Вызывается в начале каждой защищённой страницы: проверяет токен, загружает
// текущего пользователя, заполняет меню и скрывает элементы, недоступные роли.
// Без токена выполняется переход на страницу входа, а остальной код страницы не запускается.
export async function initPage({ adminOnly = false } = {}) {
  if (!store.get()) {
    location.replace('index.html');
    return new Promise(() => {});
  }
  let me;
  try {
    me = await api('/auth/me');
  } catch (e) {
    if (e.status !== 401) toast(e.message, true);
    return new Promise(() => {});
  }
  const isAdmin = me.role === 'admin';
  if (adminOnly && !isAdmin) {
    location.replace('lessons.html');
    return new Promise(() => {});
  }
  $('me-name').textContent = me.name;
  $('me-role').textContent = me.role;
  $('me-role').className = 'badge ' + me.role;
  for (const el of document.querySelectorAll('[data-admin]')) el.hidden = !isAdmin;
  for (const el of document.querySelectorAll('[data-user-only]')) el.hidden = isAdmin;
  $('btn-logout').addEventListener('click', () => logout());
  return me;
}
