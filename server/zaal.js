// AI-leiders die tijdens een zitting echt rondlopen in de raadzaal. De server bepaalt waar ze heen gaan, zodat iedereen hetzelfde ziet.
// Hier wordt niets bewaard: wie binnenkomt, krijgt de stand van dat moment.
const E = require('./engine'), R = require('./raden'); const TEMPO = 26, ZAAL = { l: 104, r: 338, tafel: [176, 186, 196, 244, 254, 264] };
const stoel = i => { const rij = i % 6 < 3 ? 0 : 1, n = i % 3; return i < 6 ? 127 - rij * 8 + n * 27 : 259 + n * 27; };
const nuX = a => { const d = a.naar - a.x, w = Math.min(Math.abs(d), (Date.now() - a.t) / 1000 * TEMPO); return a.x + Math.sign(d) * w; }, zet = (a, x, zit = false) => { a.x = nuX(a); a.t = Date.now(); a.naar = Math.max(ZAAL.l, Math.min(ZAAL.r, Math.round(x))); a.zit = zit; };
const MOMPEL = { voor: ['Wij staan hierachter.', 'Dit had jaren geleden al gemoeten.', 'Goed voorstel. Nu nog iemand die het betaalt.'], tegen: ['Hier krijg ik thuis last mee.', 'Niet met onze stem.', 'Wie heeft dit geschreven?'], twijfelt: ['Ik wacht tot iemand mij iets aanbiedt.', 'We horen graag nog een argument.', 'De koffie is hier beter dan het voorstel.'], los: ['Eindelijk eens zonder stembriefjes.', 'Hoe gaat het bij u thuis?', 'Ze hebben de stoelen vervangen.'] };
module.exports = ({ huizen, spellen, io }) => {
  const zalen = new Map(), uit = Z => [...Z.ai].map(([land, a]) => ({ land, x: Math.round(nuX(a)), naar: a.naar, zit: a.zit }));
  function tik() {
    for (const q of zalen.keys()) if (!huizen.get(q)?.size) zalen.delete(q);
    for (const [q, m] of huizen) {
      const [code, , soort, rid] = q.split(':'); if (soort !== 'raad' || rid === 'wereld' || !m.size) continue; const G = spellen.get(code), r = G?.raden?.find(r => r.id === rid); if (!r?.zit || G.fase !== 'bezig') { if (zalen.delete(q)) io.to(q).emit('raadai', []); continue; }
      const L = R.aiLeden(G, r), Z = zalen.get(q) || { ai: new Map(), nieuw: true }; let anders = Z.nieuw; for (const l of Z.ai.keys()) if (!L.includes(l)) { Z.ai.delete(l); anders = true; } L.forEach((l, i) => { if (!Z.ai.has(l)) { const x = Z.nieuw ? Math.round(ZAAL.l + (i + .5) / L.length * (ZAAL.r - ZAAL.l)) : ZAAL.r, a = { x, naar: x, t: Date.now(), zit: false, bij: 0 }; if (!Z.nieuw || Math.random() < .4) zet(a, stoel(i), true); Z.ai.set(l, a); anders = true; } });
      const T = r.zit.tafel?.wie || [], sluit = Object.values(G.spelers).some(s => s.klaar && r.leden.includes(s.land));
      L.forEach((l, i) => { const a = Z.ai.get(l), er = Math.abs(nuX(a) - a.naar) < 1, ga = (x, zit) => { if (!zit && !T.includes(l)) for (let n = 0; n < 6 && [...Z.ai].some(([k, b]) => k !== l && Math.abs(b.naar - x) < 12); n++) x += x > 220 ? -13 : 13; if (a.naar !== Math.round(x) || a.zit !== !!zit) { zet(a, x, !!zit); anders = true; } }; if (Date.now() < a.bij) return; if (T.includes(l)) return ga(ZAAL.tafel[T.filter(x => L.includes(x)).indexOf(l) % 6]); if (sluit) return ga(stoel(i), true); if (!er || Math.random() > .22) return; const k = Math.random();
        if (k < .4) return ga(stoel(i), true); const vriend = L.filter(x => x !== l).sort((x, y) => E.rel(G, l, y) - E.rel(G, l, x))[Math.random() < .7 ? 0 : 1], mens = [...m.values()].filter(p => p.x > ZAAL.l)[0]; ga(k < .75 && vriend ? nuX(Z.ai.get(vriend)) + (Math.random() < .5 ? -13 : 13) : mens && k < .88 ? mens.x + (Math.random() < .5 ? -16 : 16) : ZAAL.l + Math.random() * (ZAAL.r - ZAAL.l)); });
      if (L.length && Math.random() < .07 && !T.length) { const l = L[Math.random() * L.length | 0], n = R.neiging(G, r, l), w = MOMPEL[r.zit.los ? 'los' : n > 22 ? 'voor' : n < -22 ? 'tegen' : 'twijfelt']; io.to(q).emit('zegt', { id: 'ai:' + l, naam: E.metTijd(G, () => E.naam(l)), tekst: w[Math.random() * w.length | 0], mompel: 1 }); }
      Z.nieuw = false; zalen.set(q, Z); if (anders) io.to(q).emit('raadai', uit(Z));
    }
  }
  return { tik, stand: q => zalen.has(q) ? uit(zalen.get(q)) : [], bij(q, l, x) { const Z = zalen.get(q), a = Z?.ai.get(l); if (!a) return; if (Math.abs(nuX(a) - x) > 20) zet(a, x + (nuX(a) < x ? -15 : 15)); else zet(a, nuX(a)); a.bij = Date.now() + 45000; io.to(q).emit('raadai', uit(Z)); } };
};
