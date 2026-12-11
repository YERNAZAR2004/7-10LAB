const state = { token: localStorage.getItem("sg_token") || "", user: null, mode: "login", resources: [] };
const $ = (selector) => document.querySelector(selector);
const api = async (url, options = {}) => {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(url, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || `HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return payload;
};
function toast(message) {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
}
function openModal(mode = "login") {
  $("#authModal").hidden = false; setMode(mode); $("#authFeedback").textContent = "";
}
function closeModal() { $("#authModal").hidden = true; }
function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".modal-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  const register = mode === "register";
  $("#nameField").hidden = !register;
  $("#modalTitle").textContent = register ? "Аккаунт ашу" : "Қош келдіңіз";
  $("#modalDescription").textContent = register ? "Жаңа аккаунт бірнеше секундта дайын болады." : "Аккаунтыңызға қауіпсіз кіріңіз.";
  $("#authSubmit").innerHTML = register ? "Тіркелу <span>↗</span>" : "Жүйеге кіру <span>↗</span>";
}
function feedback(element, message, success = false) {
  element.textContent = message; element.classList.toggle("success", success);
}
async function loadResources() {
  try {
    const result = await api("/api/resources");
    state.resources = result.data.resources;
    renderResources();
    if (state.user?.role === "admin") renderManageList();
  } catch (error) { $("#resourceGrid").innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`; }
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function renderResources() {
  $("#resourceCount").textContent = `${state.resources.length} РЕСУРС ҚОЛЖЕТІМДІ`;
  if (!state.resources.length) {
    $("#resourceGrid").innerHTML = '<div class="loading-card">Әзірге ресурс жоқ. Әкімші жүйеге кіріп, алғашқы ресурсты қоса алады.</div>';
    return;
  }
  $("#resourceGrid").innerHTML = state.resources.map((r) => `
    <article class="resource-card"><span class="category">${escapeHtml(r.category || "Жалпы")}</span>
    <h3>${escapeHtml(r.title)}</h3><p>${escapeHtml(r.description)}</p>
    <small>ҚОСЫЛҒАН: ${new Date(r.createdAt).toLocaleDateString("kk-KZ")}</small></article>`).join("");
}
async function loadProfile() {
  const result = await api("/api/profile");
  state.user = result.data.user;
  $("#dashboard").hidden = false;
  $("#profileName").textContent = state.user.name;
  $("#profileEmail").textContent = state.user.email;
  $("#profileInitial").textContent = state.user.name.charAt(0).toUpperCase();
  $("#profileRole").textContent = state.user.role.toUpperCase();
  $("#dashboardTitle").textContent = `Қош келдіңіз, ${state.user.name.split(" ")[0]}`;
  $("#dashboardSubtitle").textContent = state.user.role === "admin" ? "Әкімші басқару орталығы" : "Сіздің жеке пайдаланушы кеңістігіңіз";
  const admin = state.user.role === "admin";
  $("#adminPanel").hidden = !admin; $("#managePanel").hidden = !admin;
  if (admin) await loadAdminStats();
  await loadResources();
  $("#dashboard").scrollIntoView({ behavior: "smooth", block: "start" });
}
async function loadAdminStats() {
  const result = await api("/api/admin/stats");
  $("#statUsers").textContent = result.data.users;
  $("#statAdmins").textContent = result.data.admins;
  $("#statResources").textContent = result.data.resources;
}
function renderManageList() {
  $("#manageList").innerHTML = state.resources.length ? state.resources.map((r) => `
    <div class="manage-item"><span><b>${escapeHtml(r.title)}</b> · ${escapeHtml(r.category || "Жалпы")}</span>
    <div class="manage-actions"><button data-edit="${r.id}">Өзгерту</button><button class="delete" data-delete="${r.id}">Жою</button></div></div>`).join("") : '<p class="form-feedback">Басқарылатын ресурс жоқ.</p>';
}
async function logout() {
  state.token = ""; state.user = null; localStorage.removeItem("sg_token");
  $("#dashboard").hidden = true; toast("Жүйеден сәтті шықтыңыз."); window.scrollTo({ top: 0, behavior: "smooth" });
}
$("#openLogin").addEventListener("click", () => openModal("login"));
$("#openRegister").addEventListener("click", () => openModal("register"));
$("#heroRegister").addEventListener("click", () => openModal("register"));
$("#closeModal").addEventListener("click", closeModal);
$("#authModal").addEventListener("click", (e) => { if (e.target === $("#authModal")) closeModal(); });
document.querySelectorAll(".modal-tabs button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
$("#mobileMenu").addEventListener("click", () => openModal(state.token ? "login" : "register"));
$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  const body = Object.fromEntries(form.entries());
  const endpoint = state.mode === "register" ? "/api/register" : "/api/login";
  try {
    const result = await api(endpoint, { method: "POST", body: JSON.stringify(body) });
    if (state.mode === "register") {
      feedback($("#authFeedback"), "Тіркелу сәтті! Енді email және құпиясөз арқылы кіріңіз.", true);
      e.currentTarget.reset();
      setMode("login");
    } else {
      state.token = result.data.token; localStorage.setItem("sg_token", state.token);
      closeModal(); await loadProfile(); toast("Жүйеге сәтті кірдіңіз!");
    }
  } catch (error) { feedback($("#authFeedback"), error.message); }
});
$("#logoutBtn").addEventListener("click", logout);
$("#resourceForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget).entries());
  try {
    await api("/api/resources", { method: "POST", body: JSON.stringify(data) });
    e.currentTarget.reset(); feedback($("#adminFeedback"), "Ресурс сәтті қосылды.", true);
    await loadResources(); await loadAdminStats(); toast("Жаңа ресурс қосылды.");
  } catch (error) { feedback($("#adminFeedback"), error.message); }
});
$("#manageList").addEventListener("click", async (e) => {
  const del = e.target.dataset.delete, edit = e.target.dataset.edit;
  if (del) {
    if (!confirm("Осы ресурсты жоюға сенімдісіз бе?")) return;
    try { await api(`/api/resources/${del}`, { method: "DELETE" }); await loadResources(); await loadAdminStats(); toast("Ресурс жойылды."); }
    catch (error) { toast(error.message); }
  }
  if (edit) {
    const resource = state.resources.find((r) => r.id === edit);
    if (!resource) return;
    const title = prompt("Жаңа атауы:", resource.title);
    if (title === null) return;
    const description = prompt("Жаңа сипаттамасы:", resource.description);
    if (description === null) return;
    try {
      await api(`/api/resources/${edit}`, { method: "PUT", body: JSON.stringify({ title, description }) });
      await loadResources(); toast("Ресурс жаңартылды.");
    } catch (error) { toast(error.message); }
  }
});
$("#copyToken").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(state.token); toast("JWT токені көшірілді."); }
  catch { toast("Браузер токенді көшіруге рұқсат бермеді."); }
});
(async function init() {
  await loadResources();
  if (state.token) {
    try { await loadProfile(); }
    catch { state.token = ""; localStorage.removeItem("sg_token"); }
  }
})();
