// Страница входа и регистрации (index.html).
import { $, api, store, toast } from './app.js';

let mode = 'login';

function setMode(m) {
  mode = m;
  $('auth-error').textContent = '';
  $('tab-login').className = 'btn' + (m === 'login' ? ' primary' : '');
  $('tab-register').className = 'btn' + (m === 'register' ? ' primary' : '');
  $('name-field').hidden = m === 'login';
  $('name').required = m === 'register';
  $('auth-submit').textContent = m === 'login' ? 'Войти' : 'Зарегистрироваться';
  $('password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
}
$('tab-login').addEventListener('click', () => setMode('login'));
$('tab-register').addEventListener('click', () => setMode('register'));

$('auth-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const email = $('email').value;
  const password = $('password').value;
  $('auth-error').textContent = '';
  $('auth-submit').disabled = true;
  try {
    if (mode === 'register') {
      await api('/auth/register', {
        method: 'POST',
        body: { email, name: $('name').value, password },
      });
    }
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    store.set(r.accessToken);
    location.href = 'lessons.html';
  } catch (e) {
    $('auth-error').textContent = e.message;
    $('auth-submit').disabled = false;
  }
});

if (new URLSearchParams(location.search).has('expired')) {
  toast('Сессия истекла, войдите снова', true);
} else if (store.get()) {
  // Уже есть токен: если он действителен, сразу открываем список занятий.
  api('/auth/me').then(
    () => {
      location.replace('lessons.html');
    },
    () => store.clear(),
  );
}
