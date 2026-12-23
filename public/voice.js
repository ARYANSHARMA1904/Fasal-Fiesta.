/* Voice: read results aloud (speech synthesis) and fill forms by speaking (speech recognition).
   Uses the browser's Web Speech API: works in Chrome / Edge / Android Chrome; hidden when unsupported. */
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const voiceOK = { speak: 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined', listen: !!SpeechRec };
let speaking = false;
if (voiceOK.speak) window.speechSynthesis.getVoices();           // warm up the voice list

function stopSpeaking() { if (voiceOK.speak) { window.speechSynthesis.cancel(); speaking = false; } }
function syncListenBtns() {
  document.querySelectorAll('.listen').forEach((b) => { b.classList.toggle('on', speaking); b.querySelector('span').textContent = speaking ? t('v_stop') : t('v_listen'); });
}
function speak(text) {
  if (!voiceOK.speak) return toast(t('v_unsupported'), 1);
  const syn = window.speechSynthesis;
  if (speaking) { stopSpeaking(); syncListenBtns(); return; }
  const u = new SpeechSynthesisUtterance(text), want = S.lang === 'hi' ? 'hi-IN' : 'en-IN';
  u.lang = want; u.rate = 0.95;
  const norm = (v) => v.lang.replace('_', '-').toLowerCase(), voices = syn.getVoices();
  const v = voices.find((x) => norm(x) === want.toLowerCase()) || voices.find((x) => norm(x).startsWith(want.slice(0, 2).toLowerCase()));
  if (v) u.voice = v; else if (S.lang === 'hi') toast(t('v_nohindi'), 1);
  u.onend = u.onerror = () => { speaking = false; syncListenBtns(); };
  speaking = true; syncListenBtns(); syn.speak(u);
}
const listenBtn = () => (voiceOK.speak ? `<button class="btn-ghost listen" type="button">${icon('volume', 16)}<span>${t('v_listen')}</span></button>` : '');
function bindListen(sel, textFn) { const root = document.querySelector(sel); if (root) root.querySelectorAll('.listen').forEach((b) => (b.onclick = () => speak(textFn()))); }

/* what gets read aloud */
function bestLever(r) { const g = (r.explain || []).filter((e) => e.gain > 0.005); return g.find((e) => !['temperature', 'humidity', 'rainfall'].includes(e.factor)) || g[0]; }
function sayYield(r) {
  const adv = S.lang === 'hi' ? FERT_ADVICE_HI[r.fertilizer] || '' : r.advice, lv = bestLever(r);
  return t('sp_yield', { c: tr('crop', r.crop), y: nf(r.yield), f: tr('fert', r.fertilizer), a: adv }) + (lv ? ' ' + t('sp_lever', { f: t('fx_' + lv.factor) }) : '');
}
function sayAdvisor(r) {
  const a = r.results[0]; return t('sp_adv', { c: tr('crop', a.crop), r: inrShort(a.income, true), n: r.results.slice(1, 3).map((x) => tr('crop', x.crop)).join(', ') });
}
function sayDisease(r) {
  const hi = S.lang === 'hi' && DIS_HI[r.disease], noLeaf = r.disease === 'No leaf detected';
  const d = noLeaf ? t('note_noleaf') : hi ? DIS_HI[r.disease].d : r.description, step = (hi ? DIS_HI[r.disease].t : r.treatment || [])[0] || '';
  return `${tr('disease', r.disease)}. ${d} ${step}`;
}
const sayPrice = (r) => t('sp_price', { c: tr('crop', r.crop), p: nf(r.price, 0), w: t(r.trend) });

/* dictation: "temperature 28 rainfall 900 nitrogen 80" / "तापमान 28 बारिश 900 नाइट्रोजन 80" */
const FIELD_WORDS = {
  temperature: ['temperature', 'temp', 'तापमान', 'टेम्परेचर', 'टेंपरेचर'],
  humidity: ['humidity', 'आर्द्रता', 'ह्यूमिडिटी', 'हवा की नमी'],
  moisture: ['soil moisture', 'moisture', 'मिट्टी की नमी', 'मॉइस्चर', 'नमी'],
  rainfall: ['rainfall', 'rain', 'बारिश', 'वर्षा', 'रेनफॉल'],
  N: ['nitrogen', 'नाइट्रोजन'], P: ['phosphorus', 'phosphate', 'फॉस्फोरस', 'फास्फोरस'], K: ['potassium', 'potash', 'पोटैशियम', 'पोटाश', 'पोटेशियम'],
};
function hasWord(text, w) { return /^[a-z ]+$/.test(w) ? new RegExp('\\b' + w + '\\b').test(text) : text.includes(w); }
function parseSpoken(raw) {
  const text = raw.toLowerCase().replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d)).replace(/(\d),(\d{3})/g, '$1$2');
  let hits = [];
  for (const [field, words] of Object.entries(FIELD_WORDS)) for (const w of words) { let i = -1; while ((i = text.indexOf(w, i + 1)) >= 0) hits.push({ field, i, end: i + w.length }); }
  hits.sort((a, b) => b.end - b.i - (a.end - a.i));                       // longest phrase wins on overlap
  const kept = []; for (const h of hits) if (!kept.some((k) => h.i < k.end && h.end > k.i)) kept.push(h);
  kept.sort((a, b) => a.i - b.i);
  const nums = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((m) => ({ v: parseFloat(m[0]), i: m.index, end: m.index + m[0].length, used: false }));
  const out = {};
  for (const h of kept) {
    if (out[h.field] !== undefined) continue;
    let n = nums.find((x) => !x.used && x.i >= h.end && x.i - h.end <= 30) || [...nums].reverse().find((x) => !x.used && x.end <= h.i && h.i - x.end <= 20);
    if (n) { n.used = true; out[h.field] = n.v; }
  }
  for (const c of Object.keys(TERMS_HI.crop)) if (hasWord(text, c.toLowerCase()) || text.includes(TERMS_HI.crop[c])) out.crop = c;
  for (const s of Object.keys(TERMS_HI.soil)) if (hasWord(text, s.toLowerCase()) || text.includes(TERMS_HI.soil[s])) out.soil = s;
  return out;
}
function fillFields(p, found) {
  let n = 0;
  for (const [k, v] of Object.entries(found)) {
    const el = document.getElementById(p + '_' + k); if (!el) continue;
    el.value = v; n++; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  return n;
}
function dictate(p, btn) {
  if (!SpeechRec) return toast(t('v_unsupported'), 1);
  const rec = new SpeechRec(); rec.lang = S.lang === 'hi' ? 'hi-IN' : 'en-IN'; rec.interimResults = false;
  const label = btn.querySelector('span'), done = () => { btn.classList.remove('rec'); label.textContent = t('v_mic'); };
  btn.classList.add('rec'); label.textContent = t('v_listening');
  rec.onresult = (e) => { const said = e.results[0][0].transcript, n = fillFields(p, parseSpoken(said)); toast(t('v_heard', { s: said }) + ' · ' + (n ? t('v_filled', { n }) : t('v_none')), !n); };
  rec.onerror = (e) => { toast(e.error === 'not-allowed' ? t('v_denied') : t('v_none'), 1); done(); };
  rec.onend = done;
  try { rec.start(); } catch (e) { done(); }
}
const micButton = (p) => (voiceOK.listen ? `<button type="button" class="btn-ghost mic" data-mic="${p}">${icon('mic', 16)}<span>${t('v_mic')}</span></button>` : '');
function bindMic(p) { const b = document.querySelector(`[data-mic="${p}"]`); if (b) b.onclick = () => dictate(p, b); }
