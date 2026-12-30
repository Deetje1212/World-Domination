// De wereldkaart: vectorlanden op canvas, schuiven en zoomen, troepen en fronten erbovenop.
(() => {
  const BW = 10000, BH = 4900; const cv = document.getElementById('wereld'), g = cv.getContext('2d'); let geo = {}, info = {}, S = null, modus = 'relatie', gekozen = null, zweef = null, kiesbaar = false;
  let z = .1, ox = 0, oy = 0, B = 0, D = 0, dpr = 1, open = false, wacht = false;
  const pad = {}, vak = {}, KLEIN = [];
  async function laad(landen) {
    info = landen; const r = await (await fetch('kaart.json')).json();
    for (const k in r) { const p = new Path2D(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const ring of r[k]) { let x = 0, y = 0; for (let i = 0; i < ring.length; i += 2) { x += ring[i]; y += ring[i + 1]; p[i ? 'lineTo' : 'moveTo'](x, y); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } p.closePath(); } pad[k] = p; vak[k] = [a, b, c, d]; geo[k] = 1; if (info[k] && Math.max(c - a, d - b) < 60) KLEIN.push(k); }
  }
  const meng = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)); const rgb = a => `rgb(${a})`;
  const NEUT = [62, 84, 88], GOED = [92, 168, 138], SLECHT = [186, 66, 50];
  const IDEOKL = { d: '#5b8fb8', c: '#b5453a', f: '#6b5a48', m: '#b9a14e', j: '#7d8562' }; const PAL = ['#e0a43c', '#5fb0c9', '#c96a9a', '#8fb255', '#d9743a', '#8a7fd0', '#d8c86a', '#4fa38c', '#c94f4f', '#9aa7b5', '#b98a5a', '#6f8fd8'];
  function kleur(k) {
    if (!S || !S.landen[k]) return '#33464a'; const l = S.landen[k], baas = l.bz || (modus === 'macht' ? l.h : null) || k, mij = S.mij?.land;
    if (modus === 'spelers' || kiesbaar) { const i = S.spelers.findIndex(s => s.land === (l.bz || l.h || k)); return i >= 0 ? PAL[i % 12] : '#40585c'; }
    if (modus === 'ideologie') return IDEOKL[(l.bz ? S.landen[l.bz] : l).g]; if (modus === 'facties') { const i = S.facties.findIndex(f => f.leden.includes(l.bz || k) || f.leden.includes(l.h)); return i < 0 ? '#40585c' : PAL[(i * 5 + 1) % 12]; }
    if (l.bz === mij || k === mij) return k === mij ? '#e0a43c' : l.kl ? '#a87d3a' : '#c48f38'; if (l.bz) return kleurRel(S.landen[baas]?.r ?? 0);
    if (modus === 'stabiliteit') return rgb(meng(SLECHT, GOED, l.s / 100)); if (modus === 'macht') return rgb(meng(NEUT, [224, 200, 130], Math.min(1, Math.sqrt(l.l) / 38)));
    return kleurRel(l.r ?? 0);
  }
  const kleurRel = r => rgb(r >= 0 ? meng(NEUT, GOED, Math.min(1, r / 75)) : meng(NEUT, SLECHT, Math.min(1, -r / 75)));
  const kaartx = (x, y) => [(x - ox) / z, (y - oy) / z];
  function pas() { const m = Math.max(B / BW, D / BH * .8); z = Math.max(m * .92, Math.min(z, 3)); const w = BW * z, h = BH * z; ox = w < B ? (B - w) / 2 : Math.min(60, Math.max(B - w - 60, ox)); oy = h < D ? (D - h) / 2 : Math.min(90, Math.max(D - h - 120, oy)); }
  function vraag() { if (!wacht) { wacht = true; requestAnimationFrame(() => { wacht = false; if (open) teken(); }); } }
  function landlaag(q, kl, rand) { for (const k in pad) { q.fillStyle = kl(k); q.fill(pad[k]); if (rand) { q.strokeStyle = rand; q.stroke(pad[k]); } } }
  function teken() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0f2630'; g.fillRect(0, 0, B, D);
    g.setTransform(z * dpr, 0, 0, z * dpr, ox * dpr, oy * dpr); g.lineWidth = .8 / z; g.lineJoin = 'round'; g.strokeStyle = 'rgba(120,180,190,.10)'; g.beginPath(); for (let i = 0; i <= 20; i++) { g.moveTo(i * 500, 0); g.lineTo(i * 500, BH); if (i < 11) { g.moveTo(0, i * 490); g.lineTo(BW, i * 490); } } g.stroke();
    landlaag(g, kleur, '#0f2630');
    for (const k of KLEIN) { const l = info[k]; g.beginPath(); g.arc(l.x, l.y, 4.2 / z, 0, 7); g.fillStyle = kleur(k); g.fill(); g.lineWidth = 1 / z; g.strokeStyle = '#d9d2bd88'; g.stroke(); }
    if (S) for (const k in S.landen) if (S.landen[k].bz && !S.landen[k].kl) { g.save(); g.clip(pad[k]); g.strokeStyle = 'rgba(15,20,24,.55)'; g.lineWidth = 2 / z; const v = vak[k], st = 9 / z; g.beginPath(); for (let i = v[0] - (v[3] - v[1]); i < v[2]; i += st) { g.moveTo(i, v[3]); g.lineTo(i + v[3] - v[1], v[1]); } g.stroke(); g.restore(); }
    for (const [k, kl, d] of [[zweef, '#d9d2bd', 1.4], [gekozen, '#fff3d0', 2.6]]) if (k && pad[k]) { g.strokeStyle = kl; g.lineWidth = d / z; g.stroke(pad[k]); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const P = k => [info[k].x * z + ox, info[k].y * z + oy];
    // namen
    g.textAlign = 'center'; g.textBaseline = 'middle'; const bezet = []; const orde = Object.keys(info).sort((a, b) => (vak[b][2] - vak[b][0]) * (vak[b][3] - vak[b][1]) - (vak[a][2] - vak[a][0]) * (vak[a][3] - vak[a][1]));
    if (S) for (const s of S.spelers) if (s.land) { orde.splice(orde.indexOf(s.land), 1); orde.unshift(s.land); }
    for (const k of orde) { const sp = S?.spelers.find(s => s.land === k), v = vak[k], w = Math.min(v[2] - v[0], 900) * z; const n = info[k].n; if (S?.landen[k]?.kl && z < .35 && k !== gekozen) continue; g.font = `${sp ? 700 : 600} ${sp ? 14 : Math.max(11, Math.min(17, w / 7))}px Barlow`; const tw = g.measureText(n).width; if (!sp && k !== gekozen && tw > w * 1.25) continue; const [x, y] = P(k); if (x < -80 || y < -20 || x > B + 80 || y > D + 20) continue; const vkn = [x - tw / 2 - 3, y - 9, x + tw / 2 + 3, y + (sp ? 22 : 9)]; if (bezet.some(q => q[0] < vkn[2] && q[2] > vkn[0] && q[1] < vkn[3] && q[3] > vkn[1])) continue; bezet.push(vkn); g.lineWidth = 3; g.strokeStyle = 'rgba(12,26,32,.8)'; g.strokeText(n, x, y); g.fillStyle = '#f1ead6'; g.fillText(n, x, y); if (sp) { g.font = '600 12px Barlow'; g.strokeText(sp.naam, x, y + 14); g.fillStyle = '#ffd98a'; g.fillText(sp.naam, x, y + 14); } }
    if (!S || kiesbaar) return;
    // troepen
    for (const t of S.troepen) { const [a, b] = P(t.van), [c, d] = P(t.naar); const mx = a + (c - a) * .72, my = b + (d - b) * .72, h = Math.atan2(d - b, c - a), mij = t.van === S.mij?.land; g.strokeStyle = mij ? '#ffd98a' : '#f0b8a4'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(a, b); g.lineTo(mx, my); g.stroke(); g.setLineDash([]); g.save(); g.translate(mx, my); g.rotate(h); g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(9, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.fill(); g.restore(); }
    for (const w of S.oorlogen) { const [a, b] = P(w.a), [c, d] = P(w.b); const f = .5 + w.front / 220, x = a + (c - a) * f, y = b + (d - b) * f; g.strokeStyle = '#ff5a42'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#ff5a42'; g.fill(); g.strokeStyle = '#1a1210'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
  }
  function vind(x, y) { const [a, b] = kaartx(x, y); let best = null, bd = 9 / z; for (const k of KLEIN) { const d = Math.hypot(info[k].x - a, info[k].y - b); if (d < bd) { bd = d; best = k; } } if (best) return best; g.setTransform(1, 0, 0, 1, 0, 0); for (const k in info) { const v = vak[k]; if (a >= v[0] && a <= v[2] && b >= v[1] && b <= v[3] && g.isPointInPath(pad[k], a, b)) return k; } return null; }
  function zoom(f, x, y) { const [a, b] = kaartx(x, y); z *= f; pas(); ox = x - a * z; oy = y - b * z; pas(); vraag(); }
  const vingers = new Map(); let bewogen = 0, knijp = 0;
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); vingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (vingers.size === 1) bewogen = 0; knijp = 0; };
  cv.onpointermove = e => { const o = vingers.get(e.pointerId); if (!o) { const k = vind(e.offsetX, e.offsetY); if (k !== zweef) { zweef = k; cv.style.cursor = k ? 'pointer' : 'grab'; cv.title = k ? info[k].n : ''; vraag(); } return; } if (vingers.size === 1) { ox += e.offsetX - o[0]; oy += e.offsetY - o[1]; bewogen += Math.abs(e.offsetX - o[0]) + Math.abs(e.offsetY - o[1]); pas(); vraag(); } vingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (vingers.size === 2) { bewogen = 99; const [p, q] = [...vingers.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (knijp) zoom(d / knijp, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); knijp = d; } };
  cv.onpointerup = cv.onpointercancel = e => { if (vingers.has(e.pointerId) && vingers.size === 1 && bewogen < 8 && e.type === 'pointerup') { const k = vind(e.offsetX, e.offsetY); gekozen = k; api.opLand?.(k); vraag(); } vingers.delete(e.pointerId); knijp = 0; };
  function maat() { const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(devicePixelRatio || 1, 2); B = r.width; D = r.height; cv.width = B * dpr; cv.height = D * dpr; pas(); vraag(); }
  addEventListener('resize', maat); document.fonts?.ready.then(vraag);
  const api = window.Kaart = {
    laad, opLand: null, zet(s) { S = s; vraag(); }, modus(m) { modus = m; vraag(); }, kiesbaar(x) { kiesbaar = x; vraag(); }, zoom: f => zoom(f, B / 2, D / 2),
    open(x) { open = x; if (x) maat(); }, kies(k, vlieg) { gekozen = k; if (k && vlieg && info[k]) { const v = vak[k]; z = Math.max(z, Math.min(B / Math.max(900, (v[2] - v[0]) * 2.6), .9)); pas(); ox = B * .42 - info[k].x * z; oy = D * (innerWidth < 760 ? .26 : .5) - info[k].y * z; pas(); } vraag(); },
    mini() { const c = document.createElement('canvas'); c.width = 124; c.height = 31; const q = c.getContext('2d'); q.fillStyle = '#0d2a33'; q.fillRect(0, 0, 124, 31); q.setTransform(.0124, 0, 0, .0066, 0, 0); landlaag(q, k => { const r = S?.landen[k]?.r; return k === S?.mij?.land ? '#ffd070' : r < -40 ? '#d2604a' : '#58b7c0'; }); return c; }, kleurSpeler: i => PAL[i % 12],
  };
})();
