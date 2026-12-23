/* Crop Advisor: ranks all crops and fruits for the farmer's field by expected revenue. */
async function viewAdvisor() {
  $('#view').innerHTML = `<div class="split adv"><section class="card"><h2>${t('adv_title')}</h2><p class="mu">${t('adv_sub')}</p>${weatherBox('ad')}
    <div class="fgrid"><label class="f">${t('soil')}<select id="ad_soil">${optHtml('soil', S.opt.soils)}</select></label><label class="f">${t('state')}<select id="ad_state">${optHtml('state', S.opt.states)}</select></label>
    ${numF('ad_temperature', 'f_temperature', 26)}${numF('ad_humidity', 'f_humidity', 65)}${numF('ad_moisture', 'f_moisture', 55)}${numF('ad_rainfall', 'f_rainfall', 900)}
    ${numF('ad_N', 'f_nitrogen', 90)}${numF('ad_P', 'f_phosphorus', 45)}<div class="full">${numF('ad_K', 'f_potassium', 60)}</div></div>
    <div class="acts"><button class="btn" id="ad_go">${t('adv_find')}</button>${micButton('ad')}</div></section>
    <section class="card res" id="ad_out">${placeholder('compass', 'adv_placeholder')}</section></div>`;
  $('#ad_soil').value = 'Loamy'; $('#ad_state').value = 'Madhya Pradesh';
  bindWeather('ad'); bindMic('ad');
  $('#ad_go').onclick = async () => {
    const b = { soil: $('#ad_soil').value, state: $('#ad_state').value };
    ['temperature', 'humidity', 'moisture', 'rainfall', 'N', 'P', 'K'].forEach((k) => (b[k] = parseFloat($('#ad_' + k).value)));
    const btn = $('#ad_go'); btn.disabled = true; btn.textContent = t('working');
    try { S.advIn = b; S.advF = 'all'; S.advS = 'income'; renderAdvisor(await post('/api/recommend', b)); refreshBadges(); }
    catch (e) { toast(errMsg(e), 1); } finally { btn.disabled = false; btn.textContent = t('adv_find'); }
  };
}
function renderAdvisor(r) { S.advRes = r; paintAdvisor(true); }
function paintAdvisor(first) {
  const r = S.advRes, sortKey = S.advS === 'fit' ? 'fit' : 'income';
  const list = r.results.filter((x) => S.advF === 'all' || (S.advF === 'fruit') === x.fruit).sort((a, b) => b[sortKey] - a[sortKey]);
  const out = $('#ad_out'); if (!out) return;
  if (!list.length) { out.innerHTML = filtersHtml() + `<div class="empty">${t('no_results')}</div>`; return bindAdvisorUi(); }
  const top = list[0], mx = Math.max(...list.map((x) => x[sortKey]));
  const chips = (x) => `<span class="sc">${esc(tr('season', x.season))}</span>${x.fruit ? `<span class="sc fr">${t('fruit_tag')}</span>` : ''}`;
  out.innerHTML = `<div class="ahero"><div><small>${t('adv_best')}</small><div class="nm">${esc(tr('crop', top.crop))}</div><div>${chips(top).replace(/class="sc/g, 'class="mchip sc')}</div>
      <p style="margin-top:10px"><small>${t('adv_rev')} · ${t('per_ha')}</small><br><b style="font-size:1.35rem"><span data-count="${top.income}" data-dec="0" data-cur="${S.lang === 'hi' ? '₹' : 'Rs '}">${inrShort(top.income).replace(/ (lakh|crore|लाख|करोड़)$/, '')}</span></b>
      <small> (${inrShort(top.income)})</small></p></div><div class="c">${ring(Math.round(top.fit * 100), 'm')}<small>${t('fit')}</small></div></div>
    <div class="acts" style="margin:12px 0 4px">${listenBtn()}</div>${filtersHtml()}
    <div class="arows">${list.map((x, i) => `<div class="arow" data-c="${esc(x.crop)}"><span class="rk">${i + 1}</span><div><b>${esc(tr('crop', x.crop))}</b>${chips(x)}</div>
      <div class="track"><i style="width:${Math.max(5, (x[sortKey] / mx) * 100)}%"></i></div><b class="av">${sortKey === 'fit' ? Math.round(x.fit * 100) + '%' : inrShort(x.income)}</b></div>`).join('')}</div>
    <p class="note" style="margin-top:12px">${t('adv_note')} · ${icon('check', 12)} ${t('saved')}</p>`;
  bindAdvisorUi(); if (first) countUp(out);
}
const filtersHtml = () => `<div class="filters" style="margin-top:12px">${[['all', t('all')], ['crop', t('only_crops')], ['fruit', t('only_fruits')]].map(([k, l]) => `<button data-af="${k}" class="${S.advF === k ? 'on' : ''}">${l}</button>`).join('')}<span class="sp"></span>${[['income', t('sort_rev')], ['fit', t('sort_fit')]].map(([k, l]) => `<button data-as="${k}" class="${S.advS === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function bindAdvisorUi() {
  const out = $('#ad_out');
  $$('[data-af]', out).forEach((b) => (b.onclick = () => { S.advF = b.dataset.af; paintAdvisor(); }));
  $$('[data-as]', out).forEach((b) => (b.onclick = () => { S.advS = b.dataset.as; paintAdvisor(); }));
  bindListen('#ad_out', () => sayAdvisor(S.advRes));
  $$('.arow', out).forEach((row) => (row.onclick = () => {
    const nx = row.nextElementSibling; if (nx && nx.classList.contains('adet')) return nx.remove();
    $$('.adet', out).forEach((d) => d.remove());
    const x = S.advRes.results.find((c) => c.crop === row.dataset.c);
    row.insertAdjacentHTML('afterend', `<div class="adet"><span>${t('est_yield')}: <b>${nf(x.yield)}</b> ${t('unit_tha')} <small>(${nf(x.yield_low)} – ${nf(x.yield_high)})</small></span><span>${t('price')}: <b>${rs(x.price)}</b> ${t('unit_q')}</span>
      <span>${t('fertilizer')}: <b>${esc(tr('fert', x.fertilizer))}</b></span>${x.fruit ? `<span class="sc fr">${t('long_term')}</span>` : ''}
      <button class="btn-ghost" data-open="${esc(x.crop)}">${t('open_yield')} ${icon('arrow', 14)}</button></div>`);
    const ob = $('[data-open]', out); ob.onclick = (e) => { e.stopPropagation(); S.prefill = { crop: x.crop, ...pickFields(S.advIn) }; location.hash = '#/yield'; };
  }));
}
const pickFields = (b) => ({ soil: b.soil, temperature: b.temperature, humidity: b.humidity, moisture: b.moisture, rainfall: b.rainfall, N: b.N, P: b.P, K: b.K });
