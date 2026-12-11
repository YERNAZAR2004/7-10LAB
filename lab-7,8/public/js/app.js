const $ = (s) => document.querySelector(s);
const state = { notes: [], sql: [], orm: [], categories: [], mode: 'mongo', editId: null };
const api = async (url, options = {}) => {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.message || 'Сұранысты орындау мүмкін болмады.'); error.status = response.status; error.code = data.error || 'REQUEST_ERROR'; throw error; }
  return data;
};
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText = value => value ? new Date(value).toLocaleDateString('kk-KZ', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const statusClass = value => value === 'Аяқталды' ? 'done' : value === 'Орындалуда' ? 'progress' : 'planned';
const toast = message => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2600); };

function navigate(view) {
  document.querySelectorAll('.view').forEach(el => el.classList.toggle('active', el.id === `view-${view}`));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  const names = { overview:'Шолу', mongo:'MongoDB жазбалары', mysql:'MySQL тапсырмалары', sequelize:'Sequelize ORM', validation:'Валидация және қателер' };
  $('#crumb').textContent = names[view]; $('#sidebar').classList.remove('open');
  if (view === 'mongo') loadNotes(); if (view === 'mysql') loadSQL(); if (view === 'sequelize') loadORM();
}
document.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.view)));
document.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.go)));
$('#mobileMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
$('#refreshBtn').addEventListener('click', () => refreshAll().then(() => toast('Деректер жаңартылды.')).catch(e => toast(e.message)));
$('#today').textContent = new Date().toLocaleDateString('kk-KZ', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

async function loadHealth() {
  try {
    const h = await api('/api/health');
    $('#mongoStatus').textContent = h.mongo ? 'Қосылған' : 'Қосылмаған';
    $('#mysqlStatus').textContent = h.mysql ? 'Қосылған' : 'Қосылмаған';
    $('#mongoPill').textContent = h.mongo ? '● MongoDB қосылған' : '● Қосылмаған';
    $('#mysqlPill').textContent = h.mysql ? '● MySQL қосылған' : '● Қосылмаған';
  } catch { $('#mongoStatus').textContent = 'Қате'; $('#mysqlStatus').textContent = 'Қате'; }
}
async function loadNotes() {
  const q = $('#noteSearch').value.trim();
  state.notes = await api(`/api/notes${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  renderNotes();
}
function renderNotes() {
  const rows = state.notes.filter(n => !$('#noteCategory').value || n.category === $('#noteCategory').value).filter(n => !$('#notePriority').value || n.priority === $('#notePriority').value);
  $('#noteCountLabel').textContent = `${rows.length} жазба`;
  $('#notesTable').innerHTML = rows.length ? rows.map(n => `<tr><td><div class="row-title"><span class="row-dot"></span><div><b>${escapeHTML(n.title)}</b><small class="row-sub">${escapeHTML(n.content || 'Сипаттама жоқ')}</small></div></div></td><td><span class="tag">${escapeHTML(n.category)}</span></td><td>${escapeHTML(n.priority)}</td><td><span class="status ${n.completed?'done':'planned'}">${n.completed?'Аяқталды':'Белсенді'}</span></td><td>${dateText(n.createdAt)}</td><td><div class="row-actions"><button title="Өңдеу" data-edit="${n._id}">✎</button><button title="Жою" data-delete="${n._id}">×</button></div></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">Әзірге жазба жоқ. Жаңа жазба қосыңыз.</td></tr>';
  $('#notesTable').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openModal('mongo', state.notes.find(n => n._id === b.dataset.edit)));
  $('#notesTable').querySelectorAll('[data-delete]').forEach(b => b.onclick = () => removeRecord('mongo', b.dataset.delete));
  $('#recentNotes').innerHTML = state.notes.slice(0,4).map(n => `<div class="recent-item"><div class="recent-symbol">${escapeHTML((n.title||'N')[0].toUpperCase())}</div><div><b>${escapeHTML(n.title)}</b><small>${escapeHTML(n.category)} · ${escapeHTML(n.priority)}</small></div><span class="recent-date">${dateText(n.createdAt)}</span></div>`).join('') || '<div class="empty-state">MongoDB ішінде әзірге жазба жоқ.</div>';
  $('#noteTotal').textContent = state.notes.length;
  const categories = [...new Set(state.notes.map(n => n.category).filter(Boolean))];
  const selected = $('#noteCategory').value;
  $('#noteCategory').innerHTML = '<option value="">Барлық санаттар</option>' + categories.map(c => `<option>${escapeHTML(c)}</option>`).join('');
  $('#noteCategory').value = selected;
}
async function loadSQL() {
  const [tasks, categories] = await Promise.all([api('/api/sql/tasks'), api('/api/sql/categories')]);
  state.sql = tasks; state.categories = categories;
  $('#sqlCountLabel').textContent = `${tasks.length} жазба · mysql2 Promise API`;
  $('#sqlTable').innerHTML = tasks.length ? tasks.map(t => `<tr><td>#${t.id}</td><td><div class="row-title"><span class="row-dot"></span><b>${escapeHTML(t.title)}</b></div><small class="row-sub">${escapeHTML(t.description || '')}</small></td><td>${escapeHTML(t.category_name || 'Санатсыз')}</td><td><span class="status ${statusClass(t.status)}">${escapeHTML(t.status)}</span></td><td>${dateText(t.due_date)}</td><td><div class="row-actions"><button data-edit="${t.id}">✎</button><button data-delete="${t.id}">×</button></div></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">MySQL кестесінде жазба жоқ.</td></tr>';
  $('#sqlTable').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openModal('mysql', state.sql.find(t => String(t.id) === b.dataset.edit)));
  $('#sqlTable').querySelectorAll('[data-delete]').forEach(b => b.onclick = () => removeRecord('mysql', b.dataset.delete));
  $('#sqlTotal').textContent = tasks.length;
  $('#categoryTotal').textContent = categories.length;
  $('#completedTotal').textContent = tasks.filter(t => t.status === 'Аяқталды').length;
}
async function loadORM() {
  state.orm = await api('/api/orm/tasks');
  $('#ormCountLabel').textContent = `${state.orm.length} тапсырма · Sequelize модельдері`;
  $('#ormTable').innerHTML = state.orm.length ? state.orm.map(t => `<tr><td><b>${escapeHTML(t.title)}</b><small class="row-sub">${escapeHTML(t.description || '')}</small></td><td>${escapeHTML(t.Category?.name || 'Санатсыз')}</td><td>${(t.Tags||[]).map(x => `<span class="tag">${escapeHTML(x.name)}</span>`).join(' ') || '—'}</td><td><span class="status ${statusClass(t.status)}">${escapeHTML(t.status)}</span></td><td>${dateText(t.dueDate)}</td><td><div class="row-actions"><button data-edit="${t.id}">✎</button><button data-delete="${t.id}">×</button></div></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">Sequelize модельдерінде жазба жоқ.</td></tr>';
  $('#ormTable').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openModal('sequelize', state.orm.find(t => String(t.id) === b.dataset.edit)));
  $('#ormTable').querySelectorAll('[data-delete]').forEach(b => b.onclick = () => removeRecord('sequelize', b.dataset.delete));
  $('#ormTotal');
}
async function refreshAll() {
  await loadHealth();
  const results = await Promise.allSettled([loadNotes(), loadSQL(), loadORM()]);
  const failed = results.find(r => r.status === 'rejected');
  if (failed) console.warn('Дерек жүктеу қатесі:', failed.reason);
}

const modal = $('#modalBackdrop');
function field(label, name, value = '', type = 'text', placeholder = '') { return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${escapeHTML(value ?? '')}" placeholder="${placeholder}" /></div>`; }
function selectField(label, name, options, value) { return `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">${options.map(o => `<option value="${escapeHTML(o.value)}" ${String(o.value)===String(value)?'selected':''}>${escapeHTML(o.label)}</option>`).join('')}</select></div>`; }
function openModal(mode, record = null) {
  state.mode = mode; state.editId = record?.id || record?._id || null;
  const isMongo = mode === 'mongo';
  $('#modalEyebrow').textContent = isMongo ? 'MONGODB / DOCUMENT' : mode === 'mysql' ? 'MYSQL / SQL RECORD' : 'SEQUELIZE / ORM MODEL';
  $('#modalTitle').textContent = record ? 'Жазбаны өңдеу' : isMongo ? 'Жаңа MongoDB жазбасы' : 'Жаңа тапсырма';
  let html = field(isMongo ? 'Тақырып' : 'Тапсырма атауы', 'title', record?.title || '', 'text', 'Атауын енгізіңіз').replace('name="title"', 'name="title" required minlength="3" maxlength="150"');
  if (isMongo) {
    html += `<div class="form-two">${field('Санат','category',record?.category || 'Жалпы')}${selectField('Басымдық','priority',['Төмен','Орташа','Жоғары'].map(x=>({value:x,label:x})),record?.priority || 'Орташа')}</div>`;
    html += `<div class="field"><label for="f-content">Сипаттама</label><textarea id="f-content" name="content" placeholder="Қосымша ақпарат...">${escapeHTML(record?.content || '')}</textarea></div>`;
    html += selectField('Күйі','completed',[{value:'false',label:'Белсенді'},{value:'true',label:'Аяқталды'}],String(record?.completed || false));
  } else {
    html += `<div class="field"><label for="f-description">Сипаттама</label><textarea id="f-description" name="description" placeholder="Тапсырма сипаттамасы...">${escapeHTML(record?.description || '')}</textarea></div>`;
    html += `<div class="form-two">${selectField('Күйі','status',['Жоспарда','Орындалуда','Аяқталды'].map(x=>({value:x,label:x})),record?.status || 'Жоспарда')}${selectField('Санат','categoryId',[{value:'',label:'Санатсыз'},...state.categories.map(c=>({value:c.id,label:c.name}))],record?.categoryId || '')}</div>`;
    html += field('Орындау мерзімі','dueDate',record?.dueDate || record?.due_date || '', 'date');
    if (mode === 'sequelize') html += field('Тегтер (үтір арқылы)','tags',(record?.Tags || []).map(t=>t.name).join(', '),'text','мысалы: оқу, жоба');
  }
  $('#formFields').innerHTML = html; modal.classList.add('show');
}
function closeModal() { modal.classList.remove('show'); $('#recordForm').reset(); }
$('#addNoteBtn').onclick = () => openModal('mongo'); $('#addSqlBtn').onclick = () => openModal('mysql'); $('#addOrmBtn').onclick = () => openModal('sequelize');
$('#closeModal').onclick = closeModal; $('#cancelModal').onclick = closeModal;
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
$('#recordForm').addEventListener('submit', async e => {
  e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget).entries());
  const mode = state.mode; let url, body;
  if (mode === 'mongo') { url = '/api/notes'; body = { ...data, completed: data.completed === 'true' }; }
  else { url = mode === 'mysql' ? '/api/sql/tasks' : '/api/orm/tasks'; body = { ...data, categoryId: data.categoryId || null, dueDate: data.dueDate || null }; if (mode === 'sequelize') body.tags = (data.tags || '').split(',').map(s=>s.trim()).filter(Boolean); }
  if (state.editId) url += `/${state.editId}`;
  try {
    await api(url, { method: state.editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
    closeModal(); await refreshAll(); toast(state.editId ? 'Жазба сәтті жаңартылды.' : 'Жаңа жазба қосылды.');
  } catch (err) { toast(err.message); }
});
async function removeRecord(mode, id) {
  if (!confirm('Бұл жазбаны жоюға сенімдісіз бе?')) return;
  const url = mode === 'mongo' ? `/api/notes/${id}` : mode === 'mysql' ? `/api/sql/tasks/${id}` : `/api/orm/tasks/${id}`;
  try { await api(url, { method:'DELETE' }); await refreshAll(); toast('Жазба жойылды.'); }
  catch (e) { toast(e.message); }
}

document.querySelectorAll('[data-error]').forEach(button => button.addEventListener('click', async () => {
  const code = button.dataset.error; const panel = $('#errorResult');
  panel.innerHTML = '<b>Сұраныс орындалуда...</b><p>Сервер жауабы күтілуде.</p>';
  try { await api(`/api/lab8/errors/${code}`); } catch (error) {
    panel.innerHTML = `<b>HTTP ${error.status || code} · ${escapeHTML(error.code || 'ERROR')}</b><p>${escapeHTML(error.message)}</p><code>GET /api/lab8/errors/${code}</code>`;
  }
}));
$('#noteSearch').addEventListener('input', () => { clearTimeout(window.searchTimer); window.searchTimer = setTimeout(() => loadNotes().catch(e=>toast(e.message)), 250); });
$('#noteCategory').addEventListener('change', renderNotes); $('#notePriority').addEventListener('change', renderNotes);
refreshAll().catch(e => { console.error(e); toast('Деректер қорына қосылуды тексеріңіз.'); });
