// Provincies: wie heeft wat in handen, waar wordt er gevochten en hoe schuift het front.
// G.prov bewaart enkel afwijkingen: een provincie hoort bij haar land (of bij wie dat land bezet), tenzij ze veroverd is.
const PROV = require('./provincies.json'); const IDS = Object.keys(PROV); const VAN = {}; for (const p of IDS) (VAN[PROV[p].l] ??= []).push(p);
const klem = (x, a, b) => Math.max(a, Math.min(b, x)), kies = l => l[Math.floor(Math.random() * l.length)];
let E; const met = e => { E = e; };
const naamP = p => PROV[p].n, echte = iso => (VAN[iso] || []).filter(p => !PROV[p].ov);
const houder = (G, p) => G.prov[p] || G.landen[PROV[p].l].bezet || PROV[p].l;
const verlies = (G, iso) => { let t = 0; for (const p in G.prov) if (PROV[p].l === iso) t += PROV[p].w; return Math.min(1, t); };
const veroverd = (G, iso) => Object.keys(G.prov).filter(p => G.prov[p] === iso);
const extraBbp = (G, iso) => { let t = 0; for (const p in G.prov) if (G.prov[p] === iso) t += G.landen[PROV[p].l].bbp * PROV[p].w * 0.6; return t; };
function zoekProv(tekst, landen) { const q = ' ' + String(tekst || '').toLowerCase().replace(/[.,;:!?"“”()]/g, ' ') + ' '; let b = null, n = 0; for (const p of IDS) { if (PROV[p].ov || (landen && !landen.includes(PROV[p].l))) continue; const x = PROV[p].n.toLowerCase(); if (x.length > n && x.length > 2 && q.includes(' ' + x + ' ')) { b = p; n = x.length; } } return PROV[tekst] ? tekst : b; }
const vijandVan = (w, k) => k === 'a' ? w.b : w.a;
const zijde = (w, k) => k === 'a' ? [w.a, ...w.ha] : [w.b, ...w.hb]; const ander = k => k === 'a' ? 'b' : 'a';

// Waar kan deze kant aanvallen? Eerst over land, anders met een landing.
function doelen(G, w, k) {
  const wij = new Set(zijde(w, k)), zij = new Set(zijde(w, ander(k))), hoofd = k === 'a' ? w.b : w.a, H = {}; const h = p => H[p] ??= houder(G, p); const land = [], zee = [];
  for (const p of IDS) { if (PROV[p].ov) continue; const x = h(p), terug = wij.has(PROV[p].l) && zij.has(x); if (x !== hoofd && !terug) continue; if (PROV[p].b.some(q => wij.has(h(q)))) land.push({ p, terug }); else if (PROV[p].z.some(q => wij.has(h(q)))) zee.push({ p, terug, zee: 1 }); }
  if (land.length) return land.concat(zee.filter(z => z.terug)); if (zee.length) return zee; const ver = echte(hoofd).filter(p => h(p) === hoofd && (PROV[p].z.length || !PROV[p].b.length)); return (ver.length ? ver : echte(hoofd).filter(p => h(p) === hoofd)).map(p => ({ p, zee: 1, ver: 1 }));
}
// Een burgemeester die aan jouw kant staat, maakt het makkelijker.
const poort = (G, w, k, p) => G.poort?.[p] && zijde(w, k).includes(G.poort[p].door);
const DUUR = { 1: 7, 2: 13, 3: 21 };
// zet: hoe hard het front deze maand schuift. Boven nul wint de aanvaller terrein, eronder de verdediger.
function gevecht(G, w, zet, weerstand) {
  w.slag ??= []; w.wens ??= {}; w.schild ??= {}; const k = zet > 0 ? 'a' : 'b', vijand = k === 'a' ? w.b : w.a, n = echte(vijand).length, uit = []; let punten = Math.abs(zet) / 14 * 100 * n / DUUR[weerstand(vijand)];
  w.slag = w.slag.filter(s => zijde(w, ander(s.door)).includes(houder(G, s.p)) );
  for (const s of w.slag) if (s.door !== k && punten > 0) { const taai = s.p === w.wens[s.door] ? .3 : 1, x = Math.min(s.v, punten * taai); s.v -= x; punten -= x; } w.slag = w.slag.filter(s => s.v > 1 || s.door === k);
  const D = doelen(G, w, k); if (!D.length) return uit; const plaatsen = Math.min(3, n >= 12 ? 3 : n >= 6 ? 2 : 1, D.length); const mijn = () => w.slag.filter(s => s.door === k);
  const wens = D.find(d => d.p === w.wens[k]); if (w.wens[k] && !wens && zijde(w, k).includes(houder(G, w.wens[k]))) delete w.wens[k]; if (wens && !mijn().some(s => s.p === wens.p)) { if (mijn().length >= plaatsen) { const l = mijn().sort((a, b) => a.v - b.v)[0]; w.slag = w.slag.filter(s => s !== l); } w.slag.push({ p: wens.p, door: k, v: 0, zee: wens.zee }); }
  while (mijn().length < plaatsen) { const vrij = D.filter(d => !w.slag.some(s => s.p === d.p)); if (!vrij.length) break; const t = vrij.filter(d => d.terug), l = t.length ? t : vrij; const d = l.sort((a, b) => (PROV[b.p].h ? .25 : 0) + PROV[b.p].w + Math.random() * .25 - (PROV[a.p].h ? .25 : 0) - PROV[a.p].w - Math.random() * .25)[0]; w.slag.push({ p: d.p, door: k, v: 0, zee: d.zee }); }
  const L = mijn(), mnd = (G.maand + E.T(G).maand) % 12;
  for (const s of L) { const P = PROV[s.p], winter = (P.lat > 46 && [11, 0, 1].includes(mnd)) ? .6 : 1; s.oud = s.v; s.v += punten / L.length * (s.p === w.wens[k] ? 1.25 : 1) * winter * (s.zee ? .45 : 1) * (w.schild[ander(k)] === s.p ? .6 : 1) * (P.h ? .7 : 1) * (poort(G, w, k, s.p) ? 1.5 : 1) * (.8 + Math.random() * .4); if (s.v >= 100) { neemIn(G, w, s.p, k); uit.push(s.p); } }
  // Ook wie in het defensief zit, kan op één plek aanvallen waar de leider dat vraagt. Doorbreken lukt pas als het tij keert.
  // AI-landen kiezen zelf zo'n plek.
  for (const y of ['a', 'b']) { const h = y === 'a' ? w.a : w.b; if (!w.wens[y] && !E.spelerVan(G, h) && Math.random() < .5) { const t = doelen(G, w, y); if (t.length) w.wens[y] = kies(t).p; } }
  const o = ander(k), q = w.wens[o]; if (q && !uit.includes(q)) { let s = w.slag.find(x => x.p === q && x.door === o); if (!s) { const t = doelen(G, w, o).find(x => x.p === q); if (t && !w.slag.some(x => x.p === q)) w.slag.push(s = { p: q, door: o, v: 0, zee: t.zee }); } if (s) { s.oud = Math.min(s.oud ?? s.v, s.v); const h = o === 'a' ? w.a : w.b, inzet = Math.min(1, (G.troepen[h]?.[vijandVan(w, o)] || 0) / Math.max(.1, G.landen[h].leger)), vast = Math.abs(zet) < 5; s.v += (6 + Math.random() * 7) * (.5 + 1.6 * inzet) * (s.zee ? .5 : 1) * (poort(G, w, o, s.p) ? 1.5 : 1) * (vast ? 1.3 : .6); if (!vast) s.v = Math.min(85, s.v); else if (s.v >= 100) { neemIn(G, w, s.p, o); uit.push(s.p); } } }
  w.slag = w.slag.filter(s => s.v < 100); return uit;
}
function zet_(G, p, iso) { const L = PROV[p].l, c = G.landen[L]; if (iso === (c.bezet || L)) delete G.prov[p]; else G.prov[p] = iso; if (c.bezet && c.bezet !== iso && echte(L).every(q => G.prov[q] === iso)) { c.bezet = iso; for (const q of VAN[L]) delete G.prov[q]; } }
function neemIn(G, w, p, k) {
  const wij = zijde(w, k), van = houder(G, p), thuis = PROV[p].l, wie = wij.includes(thuis) && !G.landen[thuis].bezet ? thuis : wij[0]; zet_(G, p, wie); (w.genomen ??= []).push({ p, wie, m: G.maand }); if (w.genomen.length > 60) w.genomen.shift();
  const V = G.landen[van], W = G.landen[wie], hs = PROV[p].h && thuis === van; V.stab = klem(V.stab - (hs ? 8 : 1.5), 0, 100); V.steun = klem(V.steun - (hs ? 8 : 1.5), 0, 100); W.steun = klem(W.steun + (hs ? 5 : 1), 0, 100); if (w.wens[k] === p) delete w.wens[k];
  const n = naamP(p); E.meld(G, thuis === wie ? `${E.naam(wie)} herovert ${n}` : hs ? `${n}, de hoofdstreek van ${E.het(van)}, is gevallen` : `${E.naam(wie)} verovert ${n}`, hs ? `Boven de regeringsgebouwen wappert een andere vlag. ${E.Het(van)} ${E.ww(van, 'vecht', 'vechten')} voort vanuit wat overblijft.` : `De frontlijn loopt nu achter ${n}. Kolonnes burgers trekken het binnenland in.`, 'oorlog', [wie, van], hs ? 9 : 4.5);
  E.verslag(G, wie, `Je troepen ${thuis === wie ? 'heroveren' : 'veroveren'} ${n}.`, 'goed'); E.verslag(G, van, `${n} is gevallen. ${E.Het(wie)} ${E.ww(wie, 'heeft', 'hebben')} de streek in handen.`, 'alarm');
}
// Welk deel van het thuisland houdt de tegenpartij bezet?
const kwijt = (G, w, k) => { const h = k === 'a' ? w.a : w.b, zij = zijde(w, ander(k)); return echte(h).filter(p => zij.includes(houder(G, p))).reduce((t, p) => t + PROV[p].w, 0); };
const hoofdstad = iso => echte(iso).find(p => PROV[p].h) || echte(iso)[0];
function geefTerug(G, w, k) { const wij = zijde(w, k), zij = zijde(w, ander(k)); for (const p in { ...G.prov }) if (wij.includes(PROV[p].l) && zij.includes(G.prov[p])) delete G.prov[p]; }
// Veroverde streken blijven zelden stil.
function opstanden(G) { for (const p in { ...G.prov }) { const h = G.prov[p], L = PROV[p].l, H = G.landen[h], c = G.landen[L]; if (!E.bestaat(G, h)) { delete G.prov[p]; continue; } if (E.oorlogTussen(G, h, L)) continue; const kans = 0.004 + (H.stab < 40 ? 0.03 : 0) + (H.ideo !== c.ideo ? 0.004 : 0) - (PROV[p].lat && H.contra > 10 ? 0.002 : 0); if (Math.random() < kans) { delete G.prov[p]; E.meld(G, `Opstand in ${naamP(p)}`, `De bezetter is verjaagd. De streek sluit zich weer aan bij ${E.het(c.bezet || L)}.`, 'politiek', [h, L], 6); E.verslag(G, h, `${naamP(p)} komt in opstand. Je bent de streek kwijt.`, 'alarm'); E.verslag(G, L, `${naamP(p)} heeft zich bevrijd en hoort weer bij jou.`, 'goed'); E.relErbij(G, h, L, -10); } } }
module.exports = { PROV, IDS, VAN, met, naamP, echte, houder, verlies, veroverd, extraBbp, zoekProv, zijde, ander, doelen, gevecht, neemIn, kwijt, hoofdstad, geefTerug, opstanden, zet: zet_ };
