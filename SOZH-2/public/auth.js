// Браузер жағы: JWT токенін localStorage-та сақтау және API сұраныстарына қосу
const Auth = {
  get token() { try { return localStorage.getItem('sf_token'); } catch { return null; } },
  get user() { try { return JSON.parse(localStorage.getItem('sf_user') || 'null'); } catch { return null; } },
  save(token, user) { try { localStorage.setItem('sf_token', token); localStorage.setItem('sf_user', JSON.stringify(user)); } catch {} },
  logout() { try { localStorage.removeItem('sf_token'); localStorage.removeItem('sf_user'); } catch {} location.href = '/'; }
};

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
  const r = await fetch(url, { ...options, headers });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && Auth.token) { try { localStorage.removeItem('sf_token'); localStorage.removeItem('sf_user'); } catch {} }
  if (!r.ok) throw Object.assign(new Error(data.error || 'Сұраныс орындалмады'), { status: r.status });
  return data;
}

// Навигацияда кіру/шығу сілтемесін көрсету
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('header nav');
  if (!nav) return;
  const u = Auth.user;
  const el = document.createElement('span');
  el.className = 'nav-user';
  if (u && Auth.token) {
    el.innerHTML = '<span class="badge"></span><a href="#" id="logoutLink">Шығу</a>';
    el.querySelector('.badge').textContent = u.full_name + ' · ' + (u.role === 'admin' ? 'Admin' : 'User');
    el.querySelector('#logoutLink').addEventListener('click', e => { e.preventDefault(); Auth.logout(); });
  } else {
    el.innerHTML = '<a href="/login">Кіру / Тіркелу</a>';
  }
  nav.appendChild(el);
  if (u && Auth.token && u.role === 'admin') { const ad = document.createElement('a'); ad.href = '/admin'; ad.textContent = 'Admin панель'; ad.className = 'nav-admin'; nav.insertBefore(ad, el); }
  const docs = document.createElement('a'); docs.href = '/api-docs'; docs.textContent = 'API Docs'; nav.insertBefore(docs, el);
});
