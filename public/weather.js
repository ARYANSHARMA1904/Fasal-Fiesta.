/* Weather auto-fill: search a place (or use GPS) -> fills temperature, humidity and rainfall from Open-Meteo via our API. */
function weatherBox(p) {
  return `<div class="wbox"><div class="wh">${icon('cloud', 16)}<b>${t('w_title')}</b></div>
    <div class="wrow"><input type="text" id="${p}_wq" placeholder="${t('w_ph')}" autocomplete="off">
      <button type="button" class="btn-ghost" id="${p}_wgo" title="${t('w_search')}" aria-label="${t('w_search')}">${icon('search', 15)}</button>
      <button type="button" class="btn-ghost" id="${p}_wloc" title="${t('w_loc')}" aria-label="${t('w_loc')}">${icon('pin', 15)}</button></div>
    <div class="wpick" id="${p}_wpick"></div><div class="wnote" id="${p}_wnote"></div></div>`;
}
function bindWeather(p) {
  const q = document.getElementById(p + '_wq'), pick = document.getElementById(p + '_wpick'), note = document.getElementById(p + '_wnote');
  const busy = (on) => { document.getElementById(p + '_wgo').disabled = document.getElementById(p + '_wloc').disabled = on; };
  const fail = (e) => toast(e.code === 'weather_down' ? t('w_err') : errMsg(e), 1);
  async function load(place) {
    busy(true); note.textContent = '…'; pick.innerHTML = '';
    try {
      const w = await api(`/api/weather?lat=${place.lat}&lon=${place.lon}`);
      fillFields(p, { temperature: w.temperature, humidity: w.humidity, rainfall: w.rainfall });
      const st = place.admin1 && S.opt.states.find((s) => s.toLowerCase() === place.admin1.toLowerCase()), sel = document.getElementById(p + '_state');
      if (st && sel) sel.value = st;
      note.innerHTML = `<b>${esc(place.name)}${place.admin1 ? ', ' + esc(place.admin1) : ''}</b> · ${t('w_filled', { t: w.temperature, h: w.humidity, r: w.rainfall })}<br><small>${t('w_basis')}</small>`;
    } catch (e) { note.textContent = ''; fail(e); } finally { busy(false); }
  }
  async function search() {
    const v = q.value.trim(); if (v.length < 2) return;
    busy(true); note.textContent = ''; pick.innerHTML = '';
    try {
      const list = await api('/api/geocode?q=' + encodeURIComponent(v));
      if (!list.length) { note.textContent = t('w_none'); return; }
      if (list.length === 1) { busy(false); return await load(list[0]); }
      pick.innerHTML = `<small>${t('w_pick')}</small>` + list.map((pl, i) => `<button type="button" class="chipx pickb" data-i="${i}">${esc(pl.name)}${pl.admin1 ? ', ' + esc(pl.admin1) : ''}${pl.cc !== 'IN' && pl.country ? ', ' + esc(pl.country) : ''}</button>`).join('');
      pick.querySelectorAll('.pickb').forEach((b) => (b.onclick = () => load(list[+b.dataset.i])));
    } catch (e) { fail(e); } finally { busy(false); }
  }
  document.getElementById(p + '_wgo').onclick = search;
  q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } };
  document.getElementById(p + '_wloc').onclick = () => {
    if (!navigator.geolocation) return toast(t('w_geo_denied'), 1);
    busy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { busy(false); load({ name: t('w_here'), admin1: '', lat: +pos.coords.latitude.toFixed(3), lon: +pos.coords.longitude.toFixed(3) }); },
      () => { busy(false); toast(t('w_geo_denied'), 1); }, { timeout: 10000 });
  };
}
