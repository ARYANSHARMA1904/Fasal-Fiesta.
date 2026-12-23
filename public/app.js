/* Fasal Fiesta dashboard: auth, theme, English/Hindi, and the four modules. */
const S = { user: null, lang: localStorage.getItem('ff_lang') || 'en', theme: document.documentElement.dataset.theme || 'dark', opt: null, tok: 0, q: '', hf: 'all', eng: null, amode: 'login' };
const FRUITS = ['Mango', 'Banana', 'Apple', 'Orange', 'Grapes', 'Pomegranate', 'Papaya', 'Guava'];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (k, v = {}) => String((I18N[S.lang][k] ?? I18N.en[k] ?? k)).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const tr = (cat, val) => (S.lang === 'hi' && TERMS_HI[cat] && TERMS_HI[cat][val]) || val;
const loc = () => (S.lang === 'hi' ? 'hi-IN' : 'en-IN');
const nf = (n, d = 2) => Number(n).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d });
const rs = (n) => (S.lang === 'hi' ? '₹' : 'Rs ') + Number(n).toLocaleString('en-IN');
const ftime = (s) => new Date(s.replace(' ', 'T') + 'Z').toLocaleString(loc(), { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short', year: 'numeric' });
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const errMsg = (e) => (e.code && I18N[S.lang]['e_' + e.code]) || (e.code ? e.message : t('e_generic'));

const ICON = {
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.5 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.5 5-7"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  scan: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  drop: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  upload: '<polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
};
const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
const TYPE_ICON = { yield: 'sprout', advisor: 'compass', disease: 'scan', price: 'tag' };

/* ---------- helpers ---------- */
function toast(msg, isErr) {
  const d = document.createElement('div'); d.className = 'toast' + (isErr ? ' err' : ''); d.textContent = msg;
  $('#toast').appendChild(d); setTimeout(() => d.remove(), 3800);
}
async function api(url, opt = {}) {
  const r = await fetch(url, { credentials: 'same-origin', ...opt });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && S.user && !url.startsWith('/api/auth')) { S.user = null; showAuth(); }
    const e = new Error(j.error || 'Request failed'); e.code = j.code; throw e;
  }
  return j;
}
const post = (u, b) => api(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
let charts = [];
const mk = (el, cfg) => { const c = new Chart(el, cfg); charts.push(c); return c; };
const killCharts = () => { charts.forEach((c) => c.destroy()); charts = []; };
function applyChartTheme() { Chart.defaults.color = css('--mu'); Chart.defaults.borderColor = css('--bd'); Chart.defaults.font.family = css('font-family') || 'sans-serif'; }
const grad = (el, color, h) => { const g = el.getContext('2d').createLinearGradient(0, 0, 0, h); g.addColorStop(0, color + '99'); g.addColorStop(1, color + '00'); return g; };
function spark(el, data, color) {
  return mk(el, { type: 'line', data: { labels: data.map((_, i) => i), datasets: [{ data, borderColor: color, borderWidth: 2, fill: true, backgroundColor: grad(el, color, 56), tension: .4, pointRadius: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } } } });
}
const ring = (pct, cls = '') => `<div class="ring ${cls}"><svg viewBox="0 0 36 36"><circle class="rb" cx="18" cy="18" r="15.9155"/><circle class="rf" cx="18" cy="18" r="15.9155" stroke-dasharray="${pct} 100"/></svg><span>${pct}%</span></div>`;
const placeholder = (ic, key) => `<div class="placeholder"><div><div class="ti">${icon(ic, 24)}</div><p>${t(key)}</p></div></div>`;
const optHtml = (cat, list) => list.map((v) => `<option value="${esc(v)}">${esc(tr(cat, v))}</option>`).join('');
const cropOpts = (list) => `<optgroup label="${t('grp_crops')}">${optHtml('crop', list.filter((c) => !FRUITS.includes(c)))}</optgroup><optgroup label="${t('grp_fruits')}">${optHtml('crop', list.filter((c) => FRUITS.includes(c)))}</optgroup>`;
const monLabel = (lbl) => { const [m, y] = lbl.split(' '); const i = MONTHS.en.indexOf(m); return `${MONTHS[S.lang][i]} ${y}`; };
const seasonOf = (m) => (m >= 6 && m <= 10 ? 'Kharif' : m >= 3 && m <= 5 ? 'Zaid' : 'Rabi');
const seasonProg = (m) => (m >= 6 && m <= 10 ? (m - 5) / 5 : m >= 3 && m <= 5 ? (m - 2) / 3 : (m >= 11 ? m - 10 : m + 2) / 4);

/* ---------- theme & language ---------- */
function setTheme(th, persist = true) {
  S.theme = th; document.documentElement.dataset.theme = th; localStorage.setItem('ff_theme', th); applyChartTheme(); paintCtls();
  if (persist && S.user) api('/api/me/prefs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: S.lang, theme: th }) }).catch(() => {});
  if (S.user) { go(); drawRight(); }
}
function setLang(l, persist = true) {
  S.lang = l; localStorage.setItem('ff_lang', l); document.documentElement.lang = l; applyStatic(); paintCtls();
  if (persist && S.user) api('/api/me/prefs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: l, theme: S.theme }) }).catch(() => {});
  if (S.user) { fillRightSelect(); greet(); paintEng(); go(); drawRight(); renderMenu(); } else renderAuth();
}
function paintCtls() {
  $$('.ctls').forEach((c) => {
    c.innerHTML = `<div class="seg"><button data-l="en" class="${S.lang === 'en' ? 'on' : ''}">EN</button><button data-l="hi" class="${S.lang === 'hi' ? 'on' : ''}">हिं</button></div>
      <button class="cbtn" data-theme title="${t('theme')}" aria-label="${t('theme')}">${icon(S.theme === 'dark' ? 'sun' : 'moon', 18)}</button>`;
    $$('[data-l]', c).forEach((b) => (b.onclick = () => setLang(b.dataset.l)));
    $('[data-theme]', c).onclick = () => setTheme(S.theme === 'dark' ? 'light' : 'dark');
  });
}
function applyStatic() {
  $$('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t)));
  $$('[data-tp]').forEach((e) => (e.placeholder = t(e.dataset.tp)));
}
function greet() { $('#hi').textContent = t('hi', { n: S.user.guest ? t('farmer') : S.user.name.split(' ')[0] }); }
function paintEng() { const e = $('#eng'); e.className = 'eng ' + (S.eng === 'online' ? 'on' : 'off'); $('#engtxt').textContent = t(S.eng === 'online' ? 'eng_on' : S.eng === 'outdated' ? 'eng_old' : 'eng_off'); }
async function pollHealth() { try { S.eng = (await (await fetch('/api/health')).json()).engine; } catch (e) { S.eng = 'offline'; } paintEng(); }

/* ---------- auth ---------- */
function showAuth() { killCharts(); $('#app').hidden = true; $('#auth').hidden = false; renderAuth(); }
function renderAuth() {
  const su = S.amode === 'signup';
  $('#auth').innerHTML = `<div class="corner ctls"></div>
  <div class="acard"><div class="apitch"><div class="logo"><span>${icon('leaf', 26)}</span>Fasal Fiesta<em>.</em></div>
    <h2>${t('a_pitch_h')}</h2><p>${t('a_pitch_p')}</p>
    <ul><li><i>${icon('check', 14)}</i>${t('a_f1')}</li><li><i>${icon('check', 14)}</i>${t('a_f2')}</li><li><i>${icon('check', 14)}</i>${t('a_f3')}</li></ul></div>
  <form class="aform" id="aform" novalidate>
    <h2>${t(su ? 'a_welcome_signup' : 'a_welcome_login')}</h2>
    <div class="tabs"><button type="button" data-m="login" class="${su ? '' : 'on'}">${t('a_login')}</button><button type="button" data-m="signup" class="${su ? 'on' : ''}">${t('a_signup')}</button></div>
    ${su ? `<label class="f">${t('a_name')}<input type="text" id="a_name" autocomplete="name" maxlength="60"></label>` : ''}
    <label class="f">${t('a_email')}<input type="text" id="a_email" inputmode="email" autocomplete="email"></label>
    <label class="f">${t('a_pass')}<input type="password" id="a_pass" autocomplete="${su ? 'new-password' : 'current-password'}" style="background:var(--w1);border:1px solid var(--bd);color:var(--tx);border-radius:12px;padding:11px 13px;font:inherit;width:100%"></label>
    <div class="aerr" id="aerr"></div>
    <button class="btn" id="asub">${t(su ? 'a_signup' : 'a_login')}</button>
    <div class="or">${t('or')}</div>
    <button class="btn alt" type="button" id="ademo">${t('a_demo')}</button>
    <p class="fine">${t('a_fine')}</p></form></div>`;
  paintCtls();
  $$('.tabs button').forEach((b) => (b.onclick = () => { S.amode = b.dataset.m; renderAuth(); }));
  const run = async (fn) => { $('#aerr').textContent = ''; $('#asub').disabled = $('#ademo').disabled = true; try { S.user = (await fn()).user; await enter(); } catch (e) { $('#aerr').textContent = errMsg(e); } finally { const a = $('#asub'); if (a) a.disabled = $('#ademo').disabled = false; } };
  $('#aform').onsubmit = (ev) => { ev.preventDefault(); const b = { email: $('#a_email').value, password: $('#a_pass').value, lang: S.lang, theme: S.theme }; if (su) b.name = $('#a_name').value; run(() => post('/api/auth/' + S.amode, b)); };
  $('#ademo').onclick = () => run(() => post('/api/auth/guest', { lang: S.lang, theme: S.theme }));
}
function renderMenu() {
  const u = S.user; if (!u) return;
  $('#avatar').textContent = (u.guest ? 'G' : u.name[0] || 'F').toUpperCase();
  $('#menu').innerHTML = `<div class="who"><b>${esc(u.guest ? t('farmer') : u.name)}</b><small>${esc(u.guest ? t('guest_label') : u.email)}</small></div><button id="mabout">${t('about')}</button><button id="mlogout">${t('logout')}</button><button class="dng" id="mdel">${t('delete_acc')}</button>`;
  $('#mabout').onclick = openAbout;
  $('#mlogout').onclick = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => {}); S.user = null; showAuth(); };
  $('#mdel').onclick = async () => { if (!confirm(t('confirm_del'))) return; await api('/api/me', { method: 'DELETE' }).catch(() => {}); S.user = null; showAuth(); };
}
$('#avatar').onclick = (e) => { e.stopPropagation(); $('#menu').hidden = !$('#menu').hidden; };
document.addEventListener('click', () => ($('#menu').hidden = true));

async function enter() {                                   // after a successful login / signup / session restore
  if (S.user.lang && S.user.lang !== S.lang) { S.lang = S.user.lang; localStorage.setItem('ff_lang', S.lang); document.documentElement.lang = S.lang; }
  if (S.user.theme && S.user.theme !== S.theme) { S.theme = S.user.theme; document.documentElement.dataset.theme = S.theme; localStorage.setItem('ff_theme', S.theme); }
  applyChartTheme(); applyStatic(); $('#auth').hidden = true; $('#app').hidden = false; paintCtls(); greet(); renderMenu();
  try { S.opt = await api('/api/options'); } catch (e) { S.opt = { crops: [], soils: [], price_crops: [], states: [], seasons: [] }; toast(errMsg(e), 1); }
  fillRightSelect(); loadRight(); pollHealth(); go();
}

/* ---------- right panel (price chart + season) ---------- */
let RP = null, RI = 3, rchart = null;
function fillRightSelect() {
  const sel = $('#rcrop'), cur = sel.value || 'Wheat'; if (!S.opt) return;
  sel.innerHTML = cropOpts(S.opt.price_crops); sel.value = cur; sel.onchange = loadRight;
}
async function loadRight() {
  const d = new Date(), m = d.getMonth() + 1;
  try { RP = await post('/api/price?save=0', { crop: $('#rcrop').value, state: 'Madhya Pradesh', season: seasonOf(m), month: m, year: d.getFullYear() }); RI = 3; drawRight(); }
  catch (e) { $('#rprice').textContent = '–'; $('#rtrend').textContent = errMsg(e); }
}
function areaCfg(labels, data, sel) {
  const amb = css('--amb'); const el = $('#rchart');
  return { type: 'line', data: { labels, datasets: [{ data, borderColor: amb, borderWidth: 2.5, fill: true, backgroundColor: grad(el, amb, 170), tension: .42,
      pointRadius: data.map((_, i) => (i === sel ? 6 : 0)), pointBackgroundColor: '#fff', pointBorderColor: amb, pointBorderWidth: 3, pointHoverRadius: 5 }] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { intersect: false, mode: 'index' }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => rs(c.parsed.y) } } },
      scales: { x: { display: false }, y: { display: false, grace: '12%' } } } };
}
function drawRight() {
  drawSeason(); if (!RP) return;
  $('#rlabel').textContent = t('price_est', { s: tr('state', 'Madhya Pradesh') });
  $('#rprice').textContent = rs(RP.prices[RI]);
  const nx = RP.prices[RI + 1], ch = nx ? ((nx - RP.prices[RI]) / RP.prices[RI]) * 100 : 0, tp = $('#rtrend');
  const word = ch > 1 ? 'rising' : ch < -1 ? 'falling' : 'stable';
  tp.className = 'pill ' + (word === 'falling' ? 'fall' : word === 'stable' ? 'flat' : ''); tp.textContent = `${t(word)} (${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%)`;
  $('#rmonths').innerHTML = RP.labels.slice(3, 8).map((l, i) => `<button data-i="${i + 3}" class="${i + 3 === RI ? 'on' : ''}">${monLabel(l).split(' ')[0]}</button>`).join('');
  $$('#rmonths button').forEach((b) => (b.onclick = () => { RI = +b.dataset.i; drawRight(); }));
  if (rchart) rchart.destroy();
  rchart = new Chart($('#rchart'), areaCfg(RP.labels.map(monLabel), RP.prices, RI));
}
function drawSeason() {
  const m = new Date().getMonth() + 1, nm = seasonOf(m), p = Math.round(seasonProg(m) * 100);
  $('#rseason').innerHTML = `<span>${t('season_prog', { s: tr('season', nm) })}</span>${ring(p)}`;
}

/* ---------- router ---------- */
const VIEWS = { dashboard: viewDash, advisor: viewAdvisor, yield: viewYield, disease: viewDisease, price: viewPrice, history: viewHistory };
function go() {
  if (!S.user) return;
  const name = location.hash.replace(/^#\//, '') || 'dashboard', key = VIEWS[name] ? name : 'dashboard';
  S.tok++; killCharts(); stopSpeaking();
  $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === key));
  $('#title').textContent = t('nav_' + key);
  Promise.resolve(VIEWS[key](S.tok)).catch((e) => toast(errMsg(e), 1));
  refreshBadges();
}
window.addEventListener('hashchange', go);
async function refreshBadges() {
  try { const st = await api('/api/stats'); $('#hbadge').textContent = st.total || ''; const b = $('#bbadge'); b.hidden = !st.today; b.textContent = st.today; } catch (e) {}
}
$('#rsearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { S.q = e.target.value.trim(); S.hf = 'all'; if (location.hash === '#/history') go(); else location.hash = '#/history'; } });

/* ---------- history rows ---------- */
const labelOf = (x) => { const r = x.result || {};
  if (x.type === 'advisor') return r.results.slice(0, 3).map((c) => tr('crop', c.crop)).join(' · ');
  return x.type === 'yield' ? `${tr('crop', r.crop)} · ${tr('fert', r.fertilizer)}` : x.type === 'disease' ? `${tr('disease', r.disease)} · ${Math.round(r.confidence * 100)}%` : `${tr('crop', r.crop)} · ${tr('state', r.state)}`; };
const shortOf = (x) => { const r = x.result || {};
  if (x.type === 'advisor') return `${inrShort(r.results[0].income)} ${t('per_ha_s')}`;
  return x.type === 'yield' ? `${nf(r.yield)} ${t('unit_tha')}` : x.type === 'disease' ? tr('disease', r.disease) : rs(r.price); };
const rowHtml = (x, del) => `<div class="row${del ? ' d' : ''}" data-id="${x.id}"><span class="ic">${icon(TYPE_ICON[x.type], 16)}</span><div><b>${t('type_' + x.type)}</b><small>${esc(labelOf(x))}</small></div><time>${ftime(x.created_at)}</time><span class="val">${esc(shortOf(x))}</span><span class="ok">${t('completed')}</span>${del ? `<button class="xdel" data-del="${x.id}" title="${t('del')}">${icon('trash', 16)}</button>` : ''}</div>`;
function detailHtml(x) {
  const KM = { N: 'nitrogen', P: 'phosphorus', K: 'potassium' }, chips = [];
  for (const [k, v] of Object.entries(x.input || {})) chips.push(`<span class="chipx">${t('lbl_' + (KM[k] || k))}: <b>${esc(['crop', 'soil', 'state', 'season'].includes(k) ? tr(k, v) : v)}</b></span>`);
  if (x.type === 'disease') (x.result.top || []).forEach((p) => chips.push(`<span class="chipx">${esc(tr('disease', p.name))}: <b>${Math.round(p.probability * 100)}%</b></span>`));
  if (x.type === 'advisor') x.result.results.slice(0, 4).forEach((c) => chips.push(`<span class="chipx">${esc(tr('crop', c.crop))}: <b>${inrShort(c.income)}</b></span>`));
  if (x.demo) chips.push(`<span class="chipx">${t('sample_tag')}</span>`);
  return `<div class="detail">${chips.join('')}</div>`;
}

/* ---------- dashboard ---------- */
async function viewDash(tok) {
  const v = $('#view'); v.innerHTML = '<div class="sk"></div><div class="sk"></div>';
  const [st, hist] = await Promise.all([api('/api/stats'), api('/api/history?limit=4')]);
  if (tok !== S.tok) return;
  const ly = st.latest.yield, lp = st.latest.price, week = st.daily.reduce((a, d) => a + d.n, 0);
  const rc = st.recentConfidence, avg = rc.length ? Math.round(rc.reduce((a, b) => a + b, 0) / rc.length) : null, mx = Math.max(1, ...st.topCrops.map((c) => c.n));
  v.innerHTML = `${st.demo ? `<div class="notice">${icon('info', 16)}<span>${t('sample_notice')}</span></div>` : ''}
  <section class="card"><div class="heroTop">
    <div class="fcard"><div class="chip"></div><div><small>${t('latest_yield')}</small><div class="v">${ly ? nf(ly.result.yield) + ' <small>' + t('unit_tha') + '</small>' : '–'}</div></div>
      <div class="ft"><span>${ly ? esc(tr('crop', ly.result.crop) + ' · ' + tr('soil', ly.input.soil)) : t('empty_short')}</span>${icon('leaf', 22)}</div></div>
    <div class="tile"><span class="ti">${icon('drop', 18)}</span><small>${t('fertilizer')}</small><b>${ly ? esc(tr('fert', ly.result.fertilizer)) : '–'}</b><small>${t('recommended')}</small></div>
    <div class="tile"><span class="ti">${icon('tag', 18)}</span><small>${t('price')}</small><b>${lp ? rs(lp.result.price) : '–'}</b><small>${lp ? esc(tr('crop', lp.result.crop)) + ' · ' + t('unit_q') : ''}</small></div></div>
    <div class="hh"><div><h3>${t('history')}</h3><small>${t('latest_analyses')}</small></div><a class="btn-ghost" href="#/history">${t('view_all')}</a></div>
    <div>${hist.length ? hist.map((x) => rowHtml(x)).join('') : `<div class="empty">${t('empty_hist')}</div>`}</div></section>
  <a class="card cta" href="#/advisor"><div><h3>${t('cta_title')}</h3><p>${t('cta_sub')}</p></div><span class="btn">${t('cta_btn')} ${icon('arrow', 16)}</span></a>
  <div class="grid2">
    <div class="card stat amb"><div class="sico amb">${icon('chart', 22)}</div><div><div class="cap">${t('total_analyses')}</div><div class="sval"><span data-count="${st.total}" data-dec="0">${st.total}</span></div><small>${t('this_week', { n: week })}</small></div><div class="spark"><canvas id="sp1"></canvas></div></div>
    <div class="card stat mint"><div class="sico mint">${icon('leaf', 22)}</div><div><div class="cap">${t('avg_conf')}</div><div class="sval">${avg === null ? '–' : avg + '%'}</div><small>${t('recent_runs', { n: rc.length })}</small></div><div class="spark"><canvas id="sp2"></canvas></div></div>
  </div>
  <section class="card bars" style="margin-top:16px"><h3 style="font-weight:500;margin-bottom:6px">${t('top_crops')}</h3>
    ${st.topCrops.length ? st.topCrops.map((c) => `<div class="br"><span>${esc(tr('crop', c.crop))}</span><div class="track"><i style="width:${(c.n / mx) * 100}%"></i></div><small>${nf(c.avg, 1)} ${t('unit_tha')}</small></div>`).join('') : `<div class="empty">${t('empty_hist')}</div>`}</section>`;
  $$('.row', v).forEach((r) => (r.onclick = () => (location.hash = '#/history')));
  spark($('#sp1'), st.daily.map((d) => d.n), css('--amb')); spark($('#sp2'), rc.length > 1 ? rc : [0, rc[0] || 0], css('--mint')); countUp(v);
}

/* ---------- yield & fertilizer ---------- */
const numF = (id, key, val) => `<label class="f">${t(key)}<input type="number" id="${id}" value="${val}" step="any"></label>`;
async function viewYield() {
  $('#view').innerHTML = `<div class="split"><section class="card"><h2>${t('y_title')}</h2><p class="mu">${t('y_sub')}</p>${weatherBox('y')}
    <div class="fgrid"><label class="f">${t('crop')}<select id="y_crop">${cropOpts(S.opt.crops)}</select></label><label class="f">${t('soil')}<select id="y_soil">${optHtml('soil', S.opt.soils)}</select></label>
    ${numF('y_temperature', 'f_temperature', 25)}${numF('y_humidity', 'f_humidity', 65)}${numF('y_moisture', 'f_moisture', 55)}${numF('y_rainfall', 'f_rainfall', 1000)}
    ${numF('y_N', 'f_nitrogen', 60)}${numF('y_P', 'f_phosphorus', 30)}<div class="full">${numF('y_K', 'f_potassium', 30)}</div></div>
    <div class="acts"><button class="btn" id="y_go">${t('predict')}</button><button class="btn-ghost" id="y_sample">${t('sample')}</button>${micButton('y')}</div></section>
    <section class="card res" id="y_out">${placeholder('sprout', 'placeholder_y')}</section></div>`;
  bindWeather('y'); bindMic('y'); if (S.prefill) { fillFields('y', S.prefill); S.prefill = null; }
  $('#y_sample').onclick = () => { $('#y_crop').value = 'Mango'; $('#y_soil').value = 'Red'; Object.entries({ temperature: 27, humidity: 60, moisture: 50, rainfall: 950, N: 60, P: 40, K: 70 }).forEach(([k, v]) => ($('#y_' + k).value = v)); };
  $('#y_go').onclick = async () => {
    const b = { crop: $('#y_crop').value, soil: $('#y_soil').value }; ['temperature', 'humidity', 'moisture', 'rainfall', 'N', 'P', 'K'].forEach((k) => (b[k] = parseFloat($('#y_' + k).value)));
    const btn = $('#y_go'); btn.disabled = true; btn.textContent = t('working');
    try { renderYield(await post('/api/yield', b)); refreshBadges(); } catch (e) { toast(errMsg(e), 1); } finally { btn.disabled = false; btn.textContent = t('predict'); }
  };
}
function renderYield(r) {
  killCharts();
  $('#y_out').innerHTML = `<div class="lead"><div><small>${t('est_yield')}</small><div class="big"><span data-count="${r.yield}" data-dec="2">${nf(r.yield)}</span> <small>${t('unit_tha')}</small></div><small>${t('range', { a: nf(r.yield_low), b: nf(r.yield_high) })}</small></div>
    <div class="c">${ring(Math.round(r.confidence * 100), 'm')}<small>${t('confidence')}</small></div></div>
    <p><small>${t('rec_fert')}</small><br><span class="tag">${esc(tr('fert', r.fertilizer))}</span></p>
    <p>${esc(S.lang === 'hi' ? FERT_ADVICE_HI[r.fertilizer] || r.advice : r.advice)}</p>
    <div class="acts" style="margin:10px 0 0">${listenBtn()}</div>
    ${r.alternatives && r.alternatives.length > 1 ? `<p class="note">${t('also')}: ${r.alternatives.slice(1).map((a) => esc(tr('fert', a.name))).join(', ')}</p>` : ''}
    ${explainHtml(r)}
    <div class="cbox"><canvas id="y_chart"></canvas></div><p class="note">${t('note_y')} · ${icon('check', 12)} ${t('saved')}</p>`;
  mk($('#y_chart'), { type: 'bar', data: { labels: ['N', 'P', 'K'], datasets: [{ label: t('your_soil'), data: r.nutrients.current, backgroundColor: css('--mint'), borderRadius: 8 }, { label: t('ideal_for', { c: tr('crop', r.crop) }), data: r.nutrients.ideal, backgroundColor: css('--amb'), borderRadius: 8 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: t('nutrients') } }, scales: { y: { grid: { color: css('--bd') } }, x: { grid: { display: false } } } } });
  bindListen('#y_out', () => sayYield(r)); countUp($('#y_out'));
}

/* ---------- disease ---------- */
async function viewDisease() {
  $('#view').innerHTML = `<div class="split"><section class="card"><h2>${t('d_title')}</h2><p class="mu">${t('d_sub')}</p>
    <div class="drop" id="d_drop"><div class="ti">${icon('upload', 30)}</div><div id="d_txt">${t('drop')}</div><img id="d_prev" alt="" hidden></div>
    <input type="file" id="d_file" accept="image/jpeg,image/png,image/bmp" hidden>
    <div class="acts"><button class="btn" id="d_go">${t('analyse')}</button></div></section>
    <section class="card res" id="d_out">${placeholder('scan', 'placeholder_d')}</section></div>`;
  const drop = $('#d_drop'), file = $('#d_file');
  const show = () => { const f = file.files[0]; if (!f) return; const p = $('#d_prev'); p.src = URL.createObjectURL(f); p.hidden = false; $('#d_txt').textContent = f.name; };
  drop.onclick = () => file.click(); file.onchange = show;
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; show(); } };
  $('#d_go').onclick = async () => {
    const f = file.files[0]; if (!f) return toast(t('choose_img'), 1);
    const fd = new FormData(); fd.append('image', f); const btn = $('#d_go'); btn.disabled = true; btn.textContent = t('working');
    try { renderDisease(await api('/api/disease', { method: 'POST', body: fd })); refreshBadges(); } catch (e) { toast(errMsg(e), 1); } finally { btn.disabled = false; btn.textContent = t('analyse'); }
  };
}
function renderDisease(r) {
  const hi = S.lang === 'hi' && DIS_HI[r.disease], noLeaf = r.disease === 'No leaf detected', demo = /^demo/i.test(r.mode || '');
  const desc = noLeaf ? t('note_noleaf') : hi ? DIS_HI[r.disease].d : r.description, steps = hi ? DIS_HI[r.disease].t : r.treatment || [];
  $('#d_out').innerHTML = `<div class="lead"><div><small>${t('likely')}</small><div class="big" style="font-size:2rem">${esc(tr('disease', r.disease))}</div></div>${noLeaf ? '' : ring(Math.round(r.confidence * 100), 'm')}</div>
    <p>${esc(desc)}</p>${steps.length ? `<p><b>${t('treatment')}</b></p><ul>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${r.top ? `<div class="tops"><p><small>${t('top_pred')}</small></p>${r.top.map((p) => `<div class="br"><span>${esc(tr('disease', p.name))}</span><div class="track"><i style="width:${Math.round(p.probability * 100)}%"></i></div><small>${Math.round(p.probability * 100)}%</small></div>`).join('')}</div>` : ''}
    <div class="acts" style="margin:10px 0 0">${listenBtn()}</div>
    <p class="note">${demo ? `<span class="tag" style="font-size:.74rem;padding:3px 10px">${t('demo_mode')}</span> ${t('note_demo')}` : esc(r.mode || '')} · ${icon('check', 12)} ${t('saved')}</p>`;
  bindListen('#d_out', () => sayDisease(r));
}

/* ---------- price ---------- */
async function viewPrice() {
  const d = new Date(), m = d.getMonth() + 1;
  $('#view').innerHTML = `<div class="split"><section class="card"><h2>${t('p_title')}</h2><p class="mu">${t('p_sub')}</p>
    <div class="fgrid"><label class="f full">${t('crop')}<select id="p_crop">${cropOpts(S.opt.price_crops)}</select></label>
    <label class="f">${t('state')}<select id="p_state">${optHtml('state', S.opt.states)}</select></label><label class="f">${t('season')}<select id="p_season">${optHtml('season', S.opt.seasons)}</select></label>
    <label class="f">${t('month')}<input type="number" id="p_month" min="1" max="12" value="${m}"></label><label class="f">${t('year')}<input type="number" id="p_year" min="2020" max="2100" value="${d.getFullYear()}"></label></div>
    <div class="acts"><button class="btn" id="p_go">${t('estimate')}</button></div></section>
    <section class="card res" id="p_out">${placeholder('trend', 'placeholder_p')}</section></div>`;
  $('#p_crop').value = 'Wheat'; $('#p_state').value = 'Madhya Pradesh'; $('#p_season').value = seasonOf(m);
  $('#p_go').onclick = async () => {
    const b = { crop: $('#p_crop').value, state: $('#p_state').value, season: $('#p_season').value, month: parseInt($('#p_month').value), year: parseInt($('#p_year').value) };
    const btn = $('#p_go'); btn.disabled = true; btn.textContent = t('working');
    try { renderPrice(await post('/api/price', b)); refreshBadges(); } catch (e) { toast(errMsg(e), 1); } finally { btn.disabled = false; btn.textContent = t('estimate'); }
  };
}
function renderPrice(r) {
  killCharts(); const w = r.trend;
  $('#p_out').innerHTML = `<div class="lead"><div><small>${t('est_price')}</small><div class="big"><span data-count="${r.price}" data-dec="0" data-cur="${S.lang === 'hi' ? '₹' : 'Rs '}">${rs(r.price)}</span> <small>${t('unit_q')}</small></div></div></div>
    <p><span class="pill ${w === 'falling' ? 'fall' : w === 'stable' ? 'flat' : ''}">${t('next_month', { t: t(w), p: (r.change_pct >= 0 ? '+' : '') + r.change_pct.toFixed(1) })}</span></p>
    <div class="acts" style="margin:10px 0 0">${listenBtn()}</div>
    <div class="cbox"><canvas id="p_chart"></canvas></div><p class="note">${t('note_p')} · ${icon('check', 12)} ${t('saved')}</p>`;
  const amb = css('--amb'), el = $('#p_chart');
  mk(el, { type: 'line', data: { labels: r.labels.map(monLabel), datasets: [{ data: r.prices, borderColor: amb, borderWidth: 2.5, fill: true, backgroundColor: grad(el, amb, 210), tension: .4, pointRadius: r.prices.map((_, i) => (i === r.selected_index ? 6 : 2)), pointBackgroundColor: '#fff', pointBorderColor: amb, pointBorderWidth: 2 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, title: { display: true, text: t('price_trend') }, tooltip: { callbacks: { label: (c) => rs(c.parsed.y) } } }, scales: { y: { grid: { color: css('--bd') } }, x: { grid: { display: false } } } } });
  bindListen('#p_out', () => sayPrice(r)); countUp($('#p_out'));
}

/* ---------- history ---------- */
async function viewHistory(tok) {
  const v = $('#view'); v.innerHTML = '<div class="sk"></div>';
  const all = await api('/api/history?limit=200'); if (tok !== S.tok) return;
  const draw = () => {
    const q = S.q.toLowerCase(), list = all.filter((x) => (S.hf === 'all' || x.type === S.hf) && (!q || (labelOf(x) + ' ' + t('type_' + x.type) + ' ' + x.summary).toLowerCase().includes(q)));
    v.innerHTML = `<section class="card"><div class="filters">${['all', 'yield', 'advisor', 'disease', 'price'].map((f) => `<button data-f="${f}" class="${S.hf === f ? 'on' : ''}">${f === 'all' ? t('all') : t('type_' + f)}</button>`).join('')}<span class="sp"></span>
      <label class="search" style="flex:0 1 220px;background:var(--w1);border-radius:999px;border:1px solid var(--bd)"><span>${icon('search', 15)}</span><input id="hq" value="${esc(S.q)}" placeholder="${t('search_ph')}"></label>
      ${all.length ? `<button class="btn-ghost danger" id="hclear">${t('clear_all')}</button>` : ''}</div>
      <div id="hrows">${list.length ? list.map((x) => rowHtml(x, true)).join('') : `<div class="empty">${all.length ? t('no_results') : t('empty_hist')}</div>`}</div></section>`;
    $$('[data-f]', v).forEach((b) => (b.onclick = () => { S.hf = b.dataset.f; draw(); }));
    $('#hq').oninput = (e) => { S.q = e.target.value; clearTimeout(draw.t); draw.t = setTimeout(() => { draw(); const i = $('#hq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); };
    const hc = $('#hclear'); if (hc) hc.onclick = async () => { if (!confirm(t('confirm_clear'))) return; await api('/api/history', { method: 'DELETE' }); all.length = 0; draw(); refreshBadges(); };
    $$('.row', v).forEach((row) => (row.onclick = (e) => {
      const del = e.target.closest('[data-del]'), id = +row.dataset.id, x = all.find((a) => a.id === id);
      if (del) { api('/api/history/' + id, { method: 'DELETE' }).then(() => { all.splice(all.indexOf(x), 1); draw(); refreshBadges(); }); return; }
      const nxt = row.nextElementSibling; if (nxt && nxt.classList.contains('detail')) { nxt.remove(); row.classList.remove('open'); } else { row.insertAdjacentHTML('afterend', detailHtml(x)); row.classList.add('open'); }
    }));
  };
  draw();
}

/* ---------- boot ---------- */
(async function boot() {
  document.documentElement.lang = S.lang; applyChartTheme(); applyStatic(); paintCtls();
  $$('[data-i]').forEach((e) => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i, +e.dataset.s || 18)));
  setInterval(() => S.user && pollHealth(), 10000);
  $('#aboutbtn').onclick = openAbout;
  try { S.user = (await api('/api/me')).user; await enter(); } catch (e) { showAuth(); }
})();
