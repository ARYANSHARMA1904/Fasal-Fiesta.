/* Shared UI helpers: money formatting, count-up animation, explainer panel, About dialog. */
const ABOUT = { author: 'Aryan Sharma', github: 'https://github.com/YOUR-USERNAME/fasal-fiesta' };   // edit these two values

function inrShort(n, spoken) {
  n = Math.round(n); const hi = S.lang === 'hi', cur = spoken ? '' : hi ? '₹' : 'Rs ', unit = spoken ? (hi ? ' रुपये' : ' rupees') : '';
  if (n >= 1e7) return cur + (n / 1e7).toFixed(2) + (hi ? ' करोड़' : ' crore') + unit;
  if (n >= 1e5) return cur + (n / 1e5).toFixed(2) + (hi ? ' लाख' : ' lakh') + unit;
  return cur + n.toLocaleString('en-IN') + unit;
}
function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  (root || document).querySelectorAll('[data-count]').forEach((el) => {
    const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, cur = el.dataset.cur || '', t0 = performance.now();
    const step = (now) => { const p = Math.min(1, (now - t0) / 800); el.textContent = cur + nf(to * (1 - Math.pow(1 - p, 3)), dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function explainHtml(r) {
  if (!r.explain) return '';
  const rows = r.explain.filter((e) => e.gain > 0.005).slice(0, 5);
  if (!rows.length) return `<div class="xp"><h4>${t('ex_title')}</h4><p class="note">${t('ex_ok')}</p></div>`;
  const mx = rows[0].gain, lv = bestLever(r), weather = ['temperature', 'humidity', 'rainfall'];
  const val = (e) => (e.factor === 'soil' ? `${tr('soil', e.current)} → ${tr('soil', e.ideal)}` : `${nf(e.current, 0)} → ${nf(e.ideal, 0)}`);
  return `<div class="xp"><h4>${t('ex_title')}</h4><small>${t('ex_sub')}</small>
    ${rows.map((e) => `<div class="xr"><div class="xn"><b>${t('fx_' + e.factor)}<span class="xtag">${t(weather.includes(e.factor) ? 'ex_weather' : 'ex_manage')}</span></b><small>${val(e)}</small></div>
      <div class="track"><i style="width:${Math.max(6, (e.gain / mx) * 100)}%"></i></div><span class="xv">+${nf(e.gain, 2)} <small>${t('unit_tha')}</small></span></div>`).join('')}
    <p class="note" style="margin-top:12px"><b>${t('ex_best', { f: t('fx_' + lv.factor), g: nf(lv.gain, 2), u: t('unit_tha') })}</b><br>${t('ex_potential', { y: nf(r.potential), u: t('unit_tha') })}</p>
    <p class="note">${t('ex_note')}</p></div>`;
}
function openAbout() {
  const m = document.createElement('div'); m.className = 'modal';
  const link = ABOUT.github.includes('YOUR-USERNAME') ? '' : `<a class="btn" href="${esc(ABOUT.github)}" target="_blank" rel="noopener">${t('ab_github')}</a>`;
  m.innerHTML = `<div class="mcard" role="dialog" aria-modal="true"><button class="mx cbtn" aria-label="${t('close')}">${icon('x', 18)}</button>
    <h2>${t('about_h')}</h2><p class="mu" style="margin-bottom:0">${t('about_p')}</p>
    <div class="arch"><div class="an"><b>${t('ab_ui_t')}</b><small>${t('ab_ui')}</small></div><div class="aa">↓ REST + cookie session</div>
      <div class="an"><b>Node.js · Express · SQLite</b><small>${t('ab_api')}</small></div><div class="aa">↓ HTTP (localhost)</div>
      <div class="an hot"><b>C++17 ML engine</b><small>${t('ab_ml')}</small></div></div>
    <div class="chips">${['C++17', 'Random Forest', 'Node.js', 'Express', 'SQLite', 'Vanilla JS', 'Chart.js', 'Open-Meteo API', 'Web Speech API'].map((x) => `<span class="chipx">${x}</span>`).join('')}</div>
    <p class="note">${t('ab_stats', { n: (S.opt && S.opt.training_rows ? S.opt.training_rows.toLocaleString(loc()) : '–') })}</p><p class="note">${t('ab_honest')}</p>
    <div class="acts">${link}<span class="mu">${t('ab_by', { a: esc(ABOUT.author) })}</span></div></div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); }, onKey = (e) => { if (e.key === 'Escape') close(); };
  m.onclick = (e) => { if (e.target === m || e.target.closest('.mx')) close(); };
  document.addEventListener('keydown', onKey); document.body.appendChild(m);
}
