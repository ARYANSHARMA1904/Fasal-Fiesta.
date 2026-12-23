// Dev tool: runs real predictions on the C++ engine and writes samples.json (demo history for guest accounts).
// Usage: start the engine (engine/fasalfiesta --port 8081), then: node scripts/make-samples.js
const fs = require('fs'); const path = require('path');
const URL = process.env.ENGINE_URL || 'http://127.0.0.1:8081';
const post = async (p, b) => (await fetch(URL + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json();
(async () => {
  const Y = [['Rice','Clayey',26,70,60,1100,75,35,35],['Wheat','Loamy',19,55,50,550,100,50,35],['Mango','Red',27,60,50,950,60,40,70],
    ['Maize','Loamy',25,65,55,750,90,45,30],['Banana','Clayey',27,75,65,1400,150,45,180],['Potato','Sandy',17,70,60,600,80,40,60],
    ['Apple','Loamy',18,65,55,1000,50,30,40],['Cotton','Black',28,50,45,650,70,40,40],['Grapes','Sandy',24,60,45,650,90,50,100],
    ['Tomato','Red',23,68,58,700,60,40,50],['Orange','Loamy',25,60,50,900,100,40,60],['Wheat','Sandy',22,45,35,400,50,30,20]];
  const P = [['Wheat','Madhya Pradesh','Rabi'],['Mango','Uttar Pradesh','Zaid'],['Rice','Chhattisgarh','Kharif'],['Banana','Maharashtra','Kharif'],['Tomato','Gujarat','Zaid']];
  const now = new Date(); const out = [];
  for (let i = 0; i < Y.length; i++) {
    const y = Y[i], input = { crop: y[0], soil: y[1], temperature: y[2], humidity: y[3], moisture: y[4], rainfall: y[5], N: y[6], P: y[7], K: y[8] };
    const r = await post('/api/yield', input);
    out.push({ type: 'yield', hoursAgo: 3 + i * 13, summary: `${r.crop} · ${r.yield.toFixed(2)} t/ha · ${r.fertilizer}`, input, result: r });
  }
  for (let i = 0; i < P.length; i++) {
    const input = { crop: P[i][0], state: P[i][1], season: P[i][2], month: now.getMonth() + 1, year: now.getFullYear() };
    const r = await post('/api/price', input);
    out.push({ type: 'price', hoursAgo: 8 + i * 29, summary: `${r.crop} · ${r.state} · Rs ${r.price}/q`, input, result: r });
  }
  const A = [{ soil: 'Loamy', temperature: 26, humidity: 65, moisture: 55, rainfall: 900, N: 90, P: 45, K: 60, state: 'Madhya Pradesh' },
             { soil: 'Red', temperature: 29, humidity: 70, moisture: 50, rainfall: 1100, N: 70, P: 35, K: 80, state: 'Maharashtra' }];
  for (let i = 0; i < A.length; i++) {
    const r = await post('/api/recommend', A[i]), top = r.results[0];
    out.push({ type: 'advisor', hoursAgo: 6 + i * 52, summary: `${top.crop} · Rs ${top.income}/ha`, input: A[i], result: r });
  }
  [['Early Blight', 0.62], ['Healthy', 0.81], ['Powdery Mildew', 0.57]].forEach(([name, conf], i) => out.push({
    type: 'disease', hoursAgo: 14 + i * 37, summary: `${name} · ${Math.round(conf * 100)}%`, input: {},
    result: { disease: name, confidence: conf, mode: 'sample record', note: 'Sample record (not from an uploaded image).', description: '', treatment: [], top: [{ name, probability: conf }] } }));
  fs.writeFileSync(path.join(__dirname, '..', 'samples.json'), JSON.stringify(out, null, 1));
  console.log('wrote', out.length, 'samples');
})();
