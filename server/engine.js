// Spelregels. Alles wat hier gebeurt is de baas; de AI mag enkel acties voorstellen die door valideer() raken.
const { LANDEN, HYBRIDE, FRAGIEL, INTEL, naamPool } = require('./data');
const TD = require('./tijdperken'), { T, nu, TIJD, IDEO } = TD;
const DILEMMAS = require('./dilemmas'), GB = require('./gebied');

const klem = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(+x) ? +x : a));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const kies = l => l[Math.floor(Math.random() * l.length)];
const kans = p => Math.random() < p;
const id = () => Math.random().toString(36).slice(2, 9);
const r1 = x => Math.round(x * 10) / 10;

const DE = new Set('USA ARE PHL MDV SYC COM SLB MHL BHS CAF DOM'.split(' ')), MEERV = new Set('USA ARE PHL MDV SYC COM SLB MHL BHS'.split(' '));
const DENAAM = /^(Sovjet-Unie|Volksrepubliek|Republiek|Unie van)/, HETNAAM = /(Rijk|Keizerrijk|Koninkrijk)$/;
const naam = iso => nu().namen[iso] || LANDEN[iso]?.n || iso;
const het = iso => { const n = naam(iso); return (HETNAAM.test(n) ? 'het ' : DENAAM.test(n) || DE.has(iso) ? 'de ' : '') + n; };
const Het = iso => { const s = het(iso); return s[0].toUpperCase() + s.slice(1); };
const ww = (iso, enk, mv) => MEERV.has(iso) ? mv : enk;

const MAANDEN = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const datum = m => { const t = nu(), x = m + t.maand; return `${MAANDEN[((x % 12) + 12) % 12]} ${t.jaar + Math.floor(x / 12)}`; };

const POSTEN = { def: 'Defensie', bui: 'Buitenlandse Zaken', fin: 'Financiën', bin: 'Binnenlandse Zaken', int: 'Inlichtingen' };
const KARAKTERS = {
  havik: 'gelooft in kracht en afschrikking', duif: 'wil elk conflict uitpraten', technocraat: 'vertrouwt enkel op cijfers', populist: 'denkt eerst aan de peilingen',
  opportunist: 'wil zelf ooit jouw stoel', loyalist: 'volgt je tot het einde', idealist: 'heeft principes en laat dat merken', cynicus: 'verwacht altijd het slechtste',
};
const SABOTAGE = { economie: 'economische sabotage', leger: 'sabotage van legermateriaal', onrust: 'aangestookte onrust', desinformatie: 'een desinformatiecampagne', cyber: 'een cyberaanval' };
const DOELEN = {
  economie: { t: 'De motor', b: 'Laat je economie fors sneller groeien dan verwacht.' },
  web: { t: 'De spin in het web', b: n => `Sluit samen ${n} nieuwe akkoorden: handel, allianties of facties.`, n: 5 },
  veroveraar: { t: 'De veroveraar', b: n => `Breng ${n} landen onder je gezag, bezet of als vazal.`, n: 1 },
  vrede: { t: 'De vredesduif', b: 'Sta aan het einde buiten elke oorlog, met minstens 60% steun van je bevolking.' },
  schaduw: { t: 'De schaduw', b: n => `Voer ${n} geheime operaties uit zonder betrapt te worden.`, n: 4 },
  schatkist: { t: 'De boekhouder', b: 'Eindig met minder schuld dan je begon en een inflatie onder 3%.' },
  ideoloog: { t: 'De profeet', b: n => `Laat ${n} andere landen jouw ideologie overnemen.`, n: 1 },
  koers: { t: 'De architect', b: 'Voltooi één tak van je nationale koers tot de laatste stap.' },
};
const EIND = new Set(['vrede', 'schatkist']);
const doelN = (G, d) => Math.max(1, Math.round((DOELEN[d].n || 1) * (G.regels.duur || 48) / 24));

// ---------- relaties ----------
const sl = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const basisCache = {};
function basisRel(G, a, b) {
  const t = T(G), k = sl(a, b), ck = t.id + k; if (ck in basisCache) return basisCache[ck];
  const riv = t.rivalen[`${a}-${b}`] ?? t.rivalen[`${b}-${a}`]; if (riv !== undefined) return basisCache[ck] = riv;
  const A = LANDEN[a], B = LANDEN[b]; let r = 4; if (A.cont === B.cont) r += 5; if (A.sub === B.sub) r += 8;
  for (const n in t.blokken) if (t.blokken[n].has(a) && t.blokken[n].has(b)) r += n === 'BRICS' ? 10 : 20;
  for (const f of t.facties) { const x = f.leden.includes(a), y = f.leden.includes(b); if (x && y) r += 25; }
  const [x, y] = t.facties, w = (f, l) => f && f.leden.includes(l); if ((w(x, a) && w(y, b)) || (w(x, b) && w(y, a))) r -= 35;
  if (t.bonden.some(([p, q]) => sl(p, q) === k)) r += 40; if (t.vazal[a] === b || t.vazal[b] === a) r += 40;
  return basisCache[ck] = klem(r, -95, 90);
}
const BOTS = { 'communisme|fascisme': -30, 'democratie|fascisme': -18, 'communisme|democratie': -18, 'communisme|monarchie': -20, 'fascisme|monarchie': -6 };
const ideoRel = (G, a, b) => { const x = G.landen[a].ideo, y = G.landen[b].ideo; return (x === y ? 8 : BOTS[sl(x, y)] ?? -3) * (G.tijdperk === 'heden' ? 0.4 : 1); };
const grond = (G, a, b) => basisRel(G, a, b) + ideoRel(G, a, b);
const rel = (G, a, b) => a === b ? 100 : Math.round(klem(grond(G, a, b) + (G.rel[sl(a, b)] || 0), -100, 100));
const relErbij = (G, a, b, d) => { if (a === b || !G.landen[a] || !G.landen[b]) return; const k = sl(a, b), x = rel(G, a, b); G.rel[k] = klem(x + d, -100, 100) - grond(G, a, b); };

const heeftPact = (G, soort, a, b) => G.pacten.some(p => p.t === soort && ((p.a === a && p.b === b) || (p.a === b && p.b === a)));
const factieVan = (G, a) => G.facties.find(f => f.leden.includes(a));
function bond(G, a, b) {
  if (a === b) return false;
  const s = G.gebroken[sl(a, b)];
  if (heeftPact(G, 'alliantie', a, b)) return true;
  if (G.landen[a].heer === b || G.landen[b].heer === a) return true;
  if (s) return false; const f = factieVan(G, a); if (f && f.leden.includes(b)) return true;
  return T(G).bonden.some(([x, y]) => sl(x, y) === sl(a, b));
}
const oorlogTussen = (G, a, b) => G.oorlogen.find(w => (kant(w, a) && kant(w, b) && kant(w, a) !== kant(w, b)));
const kant = (w, x) => (w.a === x || w.ha.includes(x)) ? 'a' : (w.b === x || w.hb.includes(x)) ? 'b' : null;
const inOorlog = (G, x) => G.oorlogen.filter(w => kant(w, x));
const bestaat = (G, iso) => G.landen[iso] && !G.landen[iso].bezet;
const buren = iso => LANDEN[iso].b.concat(LANDEN[iso].z);
const bezittingen = (G, iso) => Object.keys(G.landen).filter(k => G.landen[k].bezet === iso);
const vazallen = (G, iso) => Object.keys(G.landen).filter(k => G.landen[k].heer === iso);
function grenst(G, a, b) { const eigen = [a, ...bezittingen(G, a), ...vazallen(G, a), ...GB.veroverd(G, a).map(p => GB.PROV[p].l)]; return eigen.some(e => buren(e).includes(b)); }
const bereik = (G, a, b) => grenst(G, a, b) ? 1 : G.landen[a].leger > 150 || Object.keys(G.landen).some(k => bond(G, a, k) && buren(k).includes(b)) ? 0.55 : 0.2;
const spelerVan = (G, iso) => Object.values(G.spelers).find(s => s.land === iso);
const bbpTotaal = (G, iso) => G.landen[iso].bbp * (1 - GB.verlies(G, iso)) + GB.extraBbp(G, iso) + bezittingen(G, iso).reduce((s, k) => s + G.landen[k].bbp * 0.6, 0);
// Wat je hebt opgebouwd telt mee aan het front: budget, doctrine, uitvindingen en een volle kas.
const middelen = (G, iso, c) => klem(Math.sqrt(c.bud.def / Math.max(.1, c.bud0.def)), .85, 1.2) * (c.gaven.includes('doctrine') ? 1.06 : 1) * (1 + Math.min(6, c.uitvindingen?.length || 0) * .015) * (c.ministers && c.kas <= 0 ? .92 : 1);
const pcn = (G, c) => c.bbp / Math.max(c.pop, 1e-4) * T(G).pcf;
const kwaliteit = (G, iso) => { const c = G.landen[iso], m = c.ministers?.def; return (0.55 + Math.min(1, pcn(G, c) / 50) * 0.9) * (0.75 + c.stab / 100 * 0.4) * (m ? 0.9 + m.kunde / 500 : 1) * middelen(G, iso, c) * Math.pow(0.94, (c.tekort || []).filter(x => x !== 'graan' && x !== 'chips').length); };
const macht = (G, iso) => G.landen[iso].leger * kwaliteit(G, iso);
const elders = (G, iso, behalve) => Object.entries(G.troepen[iso] || {}).reduce((s, [k, n]) => s + (k === behalve ? 0 : n), 0);

// ---------- nieuw spel ----------
function maakMinister(iso, post) {
  const [v, a] = naamPool(iso);
  return { naam: `${kies(v)} ${kies(a)}`, post, karakter: kies(Object.keys(KARAKTERS)), trouw: Math.round(rnd(45, 85)), kunde: Math.round(rnd(35, 90)), gezicht: Math.floor(rnd(1e6)), herinner: [], ken: kenmerken() };
}
// Voor wie op zoek gaat naar een mol: iedereen laat sporen na.
const KEN = { hand: ['links', 'rechts'], rookt: ['sigaren', 'sigaretten', 'niet'], drinkt: ['whisky', 'koffie', 'thee'], schoen: ['klein', 'gewoon', 'groot'], inkt: ['blauw', 'zwart', 'groen'] };
const kenmerken = () => Object.fromEntries(Object.entries(KEN).map(([k, v]) => [k, kies(v)]));
function maakBank(iso) {
  const [v, a] = naamPool(iso);
  return { naam: `${kies(v)} ${kies(a)}`, stijl: kies(['havik', 'duif', 'voorzichtig']), onafh: 80, druk: 0, gezicht: Math.floor(rnd(1e6)), tekst: 'De rente blijft voorlopig waar ze is.' };
}
// Binnen één land heet niemand hetzelfde, anders haal je mensen door elkaar.
function vrijeNaam(G, l, extra = []) { const c = G.landen[l], [v, a] = naamPool(l), weg = new Set([...extra, ...Object.values(c.ministers || {}).map(m => m.naam), c.bank?.naam, ...(c.inst?.zetels || []).map(z => z.n), ...G.karakters.filter(k => k.land === l).map(k => k.alias || k.naam), ...Object.values(G.mensen?.[l] || {}).map(m => m.naam)]); let n; for (let i = 0; i < 60; i++) { n = `${kies(v)} ${kies(a)}`; if (!weg.has(n)) return n; } return `${n}-${kies(a)}`; }
function bemanKabinet(G, iso) {
  const c = G.landen[iso]; const gebruikt = new Set(); c.ministers = {};
  for (const p in POSTEN) { let m; do m = maakMinister(iso, p); while (gebruikt.has(m.naam)); gebruikt.add(m.naam); c.ministers[p] = m; }
  do c.bank = maakBank(iso); while (gebruikt.has(c.bank.naam)); const P = Object.keys(POSTEN).sort(() => Math.random() - 0.5); band(c, P[0], P[1], 'vriend'); band(c, P[2], P[3], 'rivaal');
}
function band(c, a, b, wat) { (c.ministers[a].band ??= {})[b] = wat; (c.ministers[b].band ??= {})[a] = wat; }
function nieuwSpel(code, tijdperk = 'heden') {
  const G = { v: 3, code, fase: 'lobby', maand: 0, spelers: {}, regels: { duur: 48, klok: 0 }, host: null, stempel: Date.now() }; zetTijdperk(G, tijdperk); return G;
}
function zetTijdperk(G, tijdperk) {
  G.tijdperk = TIJD[tijdperk] ? tijdperk : 'heden'; const t = T(G);
  Object.assign(G, { prov: {}, karakters: [], landen: {}, rel: {}, gebroken: {}, pacten: [], sancties: [], oorlogen: [], troepen: {}, voorstellen: [], verdragen: [], raden: [], bezoeken: [], nieuws: [], krant: null, spanning: t.spanning, geschiedenis: [], kroniek: [], crisis: null, raad: null, boek: null, gebeurd: [],
    facties: t.facties.map(f => ({ ...f, leden: [...f.leden] })) });
  for (const iso in LANDEN) {
    const l = LANDEN[iso], h = G.tijdperk === 'heden'; const pop = h ? l.pop : t.pop[iso] ?? l.pop * t.popf, bbp = h ? l.bbp : t.bbp[iso] ?? Math.max(0.002, pop * (t.pc[l.cont] ?? 1) * 0.85), pc = bbp / Math.max(pop, 1e-4) * t.pcf, ideo = t.ideologie[iso];
    const reg = ideo !== 'democratie' ? 'autoritair' : h && HYBRIDE.has(iso) ? 'hybride' : 'democratie';
    const stab = h && FRAGIEL[iso] ? FRAGIEL[iso] : Math.round(klem(44 + pc * 0.7 + (reg === 'autoritair' ? 5 : 0) + rnd(-4, 4), 34, 88)), tax = Math.round(klem(18 + pc * 0.35, 16, 40)), leger = t.leger[iso] ?? +Math.min(pop * 1.6, 60).toFixed(2);
    const def = klem(leger * (12 + pc * 2.2) / 1000 / (bbp * (h ? 1 : t.pcf / t.popf / 3)) * 250, 0.9, 9);
    const c = { bbp, pop, reg, ideo, stab, stab0: stab, steun: Math.round(klem(stab + rnd(-14, 8), 20, 78)), leger, leger0: leger, kas: bbp * 0.02, schuld: bbp * rnd(0.4, 0.95), infl: r1(rnd(1.8, 3.4) + (stab < 35 ? 4 : 0)), rente: r1(rnd(2, 4) + (stab < 35 ? 4 : 0)), groei: 2,
      bel: tax, bud: { sociaal: 0, infra: r1(tax * 0.12), def: r1(def), int: 0.3 }, intel: Math.round((INTEL[iso] ?? klem(18 + Math.log10(l.bbp + 1) * 9, 10, 50)) * (h ? 1 : 0.85)), contra: 0, kern: t.kern[iso] || 0, bezet: t.eigenaar[iso] || null, kolonie: !!t.eigenaar[iso], heer: t.vazal[iso] || null, geh: '', trend: r1(klem(4.6 - pc * 0.045, 1.2, 4.6)), net: {}, casus: {}, projecten: [], gaven: [], koers: { af: {}, nu: null } };
    const rest = Object.keys(IDEO).filter(x => x !== ideo), hoofd = 58 + rnd(0, 14); c.aanhang = { [ideo]: hoofd }; const g = rest.map(x => (x === 'democratie' ? 1.4 : x === 'communisme' ? 1.2 : h ? 0.6 : 1) * rnd(0.5, 1.5)), som = g.reduce((a, b) => a + b, 0); rest.forEach((x, i) => c.aanhang[x] = (100 - hoofd) * g[i] / som);
    c.bud.sociaal = r1(Math.max(3, tax - c.bud.infra - c.bud.def - 0.3 - c.schuld / c.bbp * c.rente)); c.bud0 = { ...c.bud }; c.bel0 = tax; G.landen[iso] = c;
  }
  return G;
}
function nieuwDoel(G, s) { const k = Object.keys(DOELEN).filter(d => !s.gehad.includes(d) && !(s.behaald && EIND.has(d)) && (d !== 'veroveraar' || macht(G, s.land) > 15)); s.doel = kies(k.length ? k : Object.keys(DOELEN)); s.gehad.push(s.doel); s.stats.deals = s.stats.geheim = s.stats.bekeerd = 0; s.start.bbp = bbpTotaal(G, s.land); s.start.doelmaand = G.maand; delete s.start.gezagvrij; s.start.gezag = vazallen(G, s.land).length + bezittingen(G, s.land).length; }
// ---------- grondstoffen ----------
function leveranciers(G, iso) { const P = new Set([iso, ...bezittingen(G, iso), ...vazallen(G, iso)]); for (const p of G.pacten) if (p.a === iso) P.add(p.b); else if (p.b === iso) P.add(p.a); for (const x of factieVan(G, iso)?.leden || []) P.add(x); if (G.landen[iso].heer) P.add(G.landen[iso].heer); for (const x of [...P]) for (const k of x === iso ? [] : bezittingen(G, x)) P.add(k); for (const s of G.sancties) if (s.op === iso) { P.delete(s.van); for (const k of bezittingen(G, s.van)) P.delete(k); } for (const p of GB.veroverd(G, iso)) if (GB.PROV[p].w > .3 || GB.PROV[p].h) P.add(GB.PROV[p].l); return P; }
const heeftStof = (G, iso, stof, P = leveranciers(G, iso)) => { const b = TD.bronnen(G, stof); return !b || [...P].some(x => b.has(x)); };
const tekorten = (G, iso) => { const P = leveranciers(G, iso); return TD.stoffen(G).filter(x => !heeftStof(G, iso, x, P)); };
function neemLand(G, speler, iso) {
  speler.land = iso; speler.bevelen = []; speler.klaar = false; speler.gesprek = 8;
  speler.dossier = null; speler.briefing = null; speler.verslag = speler.verslag || []; speler.intel = {}; speler.advies = {};
  Object.assign(speler, { gast: null, pers: null, mol: null, aanwijzingen: [], doorzocht: {}, geheimen: [], eisen: [], dossier: null, behaald: 0, gehad: [] });
  speler.stats = { deals: 0, geheim: 0, bekeerd: 0, verkiezing: G.maand + Math.round(rnd(14, 22)) }; speler.start = { bbp: bbpTotaal(G, iso), schuld: G.landen[iso].schuld, invloed: invloed(G, iso), maand: G.maand, gezag: vazallen(G, iso).length + bezittingen(G, iso).length };
  G.landen[iso].tekort = tekorten(G, iso); nieuwDoel(G, speler);
  bemanKabinet(G, iso); require('./instellingen').zorg(G, iso);
  Object.assign(speler, { post: {}, archief: [], kasboek: [], klad: speler.klad || '' }); delete G.landen[iso].verkeer; speler.opbezoek = null; speler.briefing = regelBriefing(G, iso); pasBriefingToe(G, speler, speler.briefing);
}

// ---------- acties ----------
// Elke actie: { t, doel, ... }. MAX_BEVELEN per speler per maand.
const MAX_BEVELEN = 5;
const zoekIndex = {}; for (const k in LANDEN) { zoekIndex[k.toLowerCase()] = k; zoekIndex[LANDEN[k].n.toLowerCase()] = k; }
Object.assign(zoekIndex, { vs: 'USA', amerika: 'USA', usa: 'USA', 'verenigde staten van amerika': 'USA', vk: 'GBR', engeland: 'GBR', 'groot-brittannië': 'GBR', holland: 'NLD', vae: 'ARE', emiraten: 'ARE', belarus: 'BLR', congo: 'COD', saoedi: 'SAU', birma: 'MMR', swaziland: 'SWZ' });
const zoekLijst = () => { const t = nu(); return t._zoek ??= { ...zoekIndex, ...Object.fromEntries(Object.entries(t.namen).map(([k, v]) => [v.toLowerCase(), k])) }; };
const zoekLand = s => s ? zoekLijst()[String(s).trim().toLowerCase().replace(/^(de|het) /, '')] || null : null;

function valideer(G, van, a) {
  if (!a || typeof a !== 'object') return { fout: 'Onbekend bevel.' };
  const t = a.t || a.type; const doel = zoekLand(a.doel); const c = G.landen[van];
  const moetDoel = !['offensief', 'verdedig', 'verklaring', 'vrij', 'verlaat_factie', 'kernprogramma'].includes(t);
  if (moetDoel && (!doel || doel === van)) return { fout: 'Kies een ander land als doel.' };
  if (doel && G.landen[doel].bezet && t !== 'verklaring') return { fout: `${Het(doel)} ${ww(doel, 'is', 'zijn')} in handen van ${het(G.landen[doel].bezet)}. Richt je tot dat land.` };
  switch (t) {
    case 'mobiliseer': { const vrij = c.leger - elders(G, van, doel); const n = klem(a.n, 0, vrij); if (n < 0.01) return { fout: 'Geen troepen meer vrij.' }; if (bereik(G, van, doel) <= 0.2) return { fout: `Je leger raakt niet tot bij ${het(doel)}.` }; return { t, doel, n: +n.toFixed(2) }; }
    case 'terugtrek': return G.troepen[van]?.[doel] ? { t, doel } : { fout: 'Daar staan geen troepen van jou.' };
    case 'oorlog': if (oorlogTussen(G, van, doel)) return { fout: 'Je bent al in oorlog met dit land.' }; return { t, doel, inzet: ['annexeren', 'vazal', 'herstel', 'gebied'].includes(a.inzet) ? a.inzet : 'gebied', verrassing: !!a.verrassing, wens: GB.zoekProv(a.wens || a.prov, [doel, ...bezittingen(G, doel)]) || null };
    case 'steun_oorlog': { const w = G.oorlogen.find(w => (w.a === doel || w.b === doel) && !kant(w, van)); return w ? { t, doel } : { fout: `${Het(doel)} ${ww(doel, 'is', 'zijn')} niet in oorlog.` }; }
    case 'vrede': return oorlogTussen(G, van, doel) ? { t, doel, terug: !!a.terug } : { fout: 'Je bent niet in oorlog met dit land.' };
    case 'alliantie': return bond(G, van, doel) ? { fout: 'Jullie zijn al bondgenoten.' } : { t, doel };
    case 'handel': return heeftPact(G, 'handel', van, doel) ? { fout: 'Er is al een handelsakkoord.' } : { t, doel };
    case 'opzeggen': return heeftPact(G, 'alliantie', van, doel) || G.landen[van].heer === doel || G.landen[doel].heer === van || heeftPact(G, 'handel', van, doel) ? { t, doel } : { fout: 'Er is niets om op te zeggen.' };
    case 'sanctie': return G.sancties.some(s => s.van === van && s.op === doel) ? { fout: 'Er gelden al sancties.' } : { t, doel };
    case 'sanctie_weg': return G.sancties.some(s => s.van === van && s.op === doel) ? { t, doel } : { fout: 'Er gelden geen sancties.' };
    case 'hulp': { const b = klem(a.bedrag, 0, Math.max(0, c.kas)); return b > 0.0001 ? { t, doel, bedrag: +b.toPrecision(4), geheim: !!a.geheim } : { fout: 'Er zit niet genoeg in de schatkist.' }; }
    case 'wapens': { const n = klem(a.n, 0, c.leger * 0.2); return n > 0.01 ? { t, doel, n: +n.toFixed(2), geheim: !!a.geheim } : { fout: 'Je leger heeft niets te missen.' }; }
    case 'sabotage': { const schuld = zoekLand(a.schuld); return { t, doel, soort: SABOTAGE[a.soort] ? a.soort : 'economie', schuld: schuld && schuld !== van && schuld !== doel ? schuld : null }; }
    case 'spioneer': case 'omkoop': return { t, doel };
    case 'offensief': case 'verdedig': { const L = inOorlog(G, van).flatMap(w => [w.a, w.b, ...w.ha, ...w.hb]), p = GB.zoekProv(a.prov || a.provincie || a.tekst, L.concat(L.flatMap(x => bezittingen(G, x)))) || GB.zoekProv(a.prov || a.provincie || a.tekst); if (!p) return { fout: 'Noem een provincie aan het front.' }; const w = inOorlog(G, van).find(w => GB.zijde(w, t === 'offensief' ? GB.ander(kant(w, van)) : kant(w, van)).includes(GB.houder(G, p))); if (!w && t === 'offensief') { const h = GB.houder(G, p); if (h !== van && bestaat(G, h)) return valideer(G, van, { t: 'oorlog', doel: h, inzet: 'gebied', wens: p, verrassing: a.verrassing }); } return w ? { t, prov: p } : { fout: `Om ${GB.naamP(p)} wordt er niet gevochten.` }; }
    case 'afstaan': { const p = GB.zoekProv(a.prov || a.provincie || a.tekst); if (!p || GB.houder(G, p) !== van) return { fout: 'Je kan enkel een provincie afstaan die je zelf in handen hebt.' }; return { t, doel, prov: p }; }
    case 'factie': { const f = factieVan(G, van), g = factieVan(G, doel); if (f && f === g) return { fout: 'Jullie zitten al in dezelfde factie.' }; if (f && g) return { fout: `${Het(doel)} ${ww(doel, 'zit', 'zitten')} al in ${g.naam}.` }; return { t, doel, naam: String(a.naam || '').slice(0, 40) }; }
    case 'verlaat_factie': return factieVan(G, van) ? { t } : { fout: 'Je zit niet in een factie.' };
    case 'kernprogramma': return { t };
    case 'kern': return c.kern > 0 ? { t, doel } : { fout: 'Je hebt geen kernwapens.' };
    case 'verklaring': return { t, doel, tekst: String(a.tekst || '').slice(0, 300) };
    case 'vrij': { const tekst = String(a.tekst || '').trim().slice(0, 800); return tekst.length > 3 ? { t, tekst, over: LANDEN[a.over] && a.over !== van ? a.over : null, prov: GB.PROV[a.prov] ? a.prov : null, kar: (G.karakters || []).some(k => k.id === a.kar && k.van === van) ? a.kar : null, plek: String(a.plek || '').slice(0, 90) } : { fout: 'Schrijf eerst wat je wil doen.' }; }
  }
  return { fout: 'Onbekend bevel.' };
}
function beschrijf(a) {
  const d = a.doel && het(a.doel); const g = a.geheim ? ' (geheim)' : '';
  return ({
    mobiliseer: () => `Stuur ${getal(a.n)} soldaten naar de grens met ${d}`, terugtrek: () => `Trek je troepen terug bij ${d}`,
    oorlog: () => `Verklaar ${d} de oorlog (${{ annexeren: 'alles bezetten', vazal: 'vazal maken', herstel: 'herstelbetalingen', gebied: 'gebied veroveren' }[a.inzet]})`, steun_oorlog: () => `Vecht mee aan de kant van ${d}`,
    vrede: () => `Bied ${d} vrede aan${a.terug ? ', met de oude grenzen' : ''}`, alliantie: () => `Stel ${d} een alliantie voor`, handel: () => `Stel ${d} een handelsakkoord voor`, opzeggen: () => `Zeg de akkoorden met ${d} op`,
    sanctie: () => `Leg ${d} sancties op`, sanctie_weg: () => `Hef de sancties tegen ${d} op`, hulp: () => `Geef ${d} ${geld(a.bedrag)} steun${g}`, wapens: () => `Lever ${d} wapens voor ${getal(a.n)} soldaten${g}`,
    sabotage: () => `Voer ${SABOTAGE[a.soort]} uit tegen ${d}${a.schuld ? `, met sporen naar ${het(a.schuld)}` : ''}`, spioneer: () => `Bouw een spionnennet uit in ${d}`, omkoop: () => `Probeer een minister van ${d} om te kopen`, factie: () => `Nodig ${d} uit in een factie`, verlaat_factie: () => 'Verlaat je factie', kernprogramma: () => 'Start een geheim atoomprogramma', offensief: () => `Richt de aanval op ${GB.naamP(a.prov)}`, verdedig: () => `Verdedig ${GB.naamP(a.prov)} met alles wat er is`, afstaan: () => `Sta ${GB.naamP(a.prov)} af aan ${d}`, kern: () => `Kernaanval op ${d}`,
    verklaring: () => `Verklaring: “${a.tekst}”`, vrij: () => (a.prov ? GB.naamP(a.prov) + ': ' : a.over ? naam(a.over) + ': ' : '') + a.tekst,
  }[a.t] || (() => a.t))();
}
const getal = n => n >= 1 ? `${String(r1(n)).replace('.', ',')}.000`.replace(/,(\d)\.000/, '.$100') : `${Math.round(n * 1000)}`;
const geld = b => b >= 1000 ? `$${(b / 1000).toFixed(2).replace('.', ',')} biljoen` : b >= 1 ? `$${b.toFixed(1).replace('.', ',')} miljard` : `$${Math.max(1, Math.round(b * 1000))} miljoen`;

function meld(G, kop, tekst, soort, landen, zwaar = 1) { if (zwaar >= 4) { G.kroniek.push({ m: G.maand, kop, tekst: String(tekst).slice(0, 220), z: zwaar }); if (G.kroniek.length > 220) { const i = G.kroniek.findIndex(k => k.z < 6); G.kroniek.splice(i < 0 ? 0 : i, 1); } } G.nieuws.push({ m: G.maand, kop, tekst, soort, l: landen, z: zwaar }); if (G.nieuws.length > 160) G.nieuws.splice(0, G.nieuws.length - 160); }
function verslag(G, iso, tekst, soort = 'info') { const s = spelerVan(G, iso); if (s) { s.verslag.push({ m: G.maand, tekst, soort }); if (s.verslag.length > 80) s.verslag.shift(); } }
function onthoud(G, iso, tekst) { const c = G.landen[iso]; c.geh = (c.geh + ` [${datum(G.maand)}] ${tekst}`).trim(); if (c.geh.length > 420) c.geh = '…' + c.geh.slice(-400); }

// Een gebeurtenis die een ander land raakt. Dit is het alarmsysteem: enkel geraakte landen worden wakker.
function raak(G, W, van, naar, gewicht, tekst, extra = {}) { W.push({ van, naar, gewicht, tekst, ...extra }); if (G.landen[naar]) onthoud(G, naar, tekst); }

function biedAan(G, W, t, van, naar, extra) {
  if (G.voorstellen.some(v => v.t === t && v.van === van && v.naar === naar)) return;
  const v = { id: id(), t, van, naar, m: G.maand, ...extra }; G.voorstellen.push(v);
  const txt = `${Het(van)} ${ww(van, 'stelt', 'stellen')} ${{ alliantie: 'een alliantie', handel: 'een handelsakkoord', vrede: extra?.terug ? 'vrede met de oude grenzen' : 'vrede, waarbij elk houdt wat hij heeft,', factie: 'een gezamenlijke factie' }[t]} voor.`;
  if (spelerVan(G, naar)) verslag(G, naar, txt + ' Antwoord in Buitenlandse Zaken.', 'voorstel');
  else raak(G, W, van, naar, 40, txt, { voorstel: v.id, vt: t });
}
function beantwoord(G, vid, ja) {
  const i = G.voorstellen.findIndex(v => v.id === vid); if (i < 0) return null;
  const v = G.voorstellen.splice(i, 1)[0]; if (!bestaat(G, v.van) || !bestaat(G, v.naar)) return null;
  const A = Het(v.van), B = het(v.naar);
  if (!ja) { relErbij(G, v.van, v.naar, -4); verslag(G, v.van, `${Het(v.naar)} ${ww(v.naar, 'weigert', 'weigeren')} je voorstel (${v.t}).`, 'slecht'); return v; }
  if (v.t === 'vrede') { const w = oorlogTussen(G, v.van, v.naar); if (w) { if (v.terug) { GB.geefTerug(G, w, 'a'); GB.geefTerug(G, w, 'b'); } eindOorlog(G, w, null); } }
  else if (v.t === 'factie') { let f = factieVan(G, v.van), g = factieVan(G, v.naar); if (f && g) return v; if (!f && !g) G.facties.push(f = { id: id(), naam: v.fnaam || `Het pact van ${naam(v.van)}`, ideo: G.landen[v.van].ideo, leider: v.van, leden: [v.van] }); const nieuw = f ? v.naar : v.van; f = f || g; f.leden.push(nieuw); for (const x of f.leden) delete G.gebroken[sl(x, nieuw)]; relErbij(G, v.van, v.naar, 15); meld(G, `${naam(nieuw)} treedt toe tot ${f.naam}`, 'Een aanval op één lid roept voortaan alle leden op.', 'diplomatie', [v.van, v.naar], 6); for (const x of [v.van, v.naar]) { const s = spelerVan(G, x); if (s) s.stats.deals++; } }
  else { G.pacten.push({ t: v.t, a: v.van, b: v.naar, m: G.maand }); if (v.t === 'alliantie') delete G.gebroken[sl(v.van, v.naar)]; relErbij(G, v.van, v.naar, v.t === 'alliantie' ? 20 : 12);
    meld(G, v.t === 'alliantie' ? `Alliantie tussen ${het(v.van)} en ${B}` : `${A} en ${B} tekenen handelsakkoord`, v.t === 'alliantie' ? 'Een aanval op de één wordt voortaan beschouwd als een aanval op de ander.' : 'Invoerrechten verdwijnen, beide economieën krijgen een duwtje.', 'diplomatie', [v.van, v.naar], 2);
    for (const x of [v.van, v.naar]) { const s = spelerVan(G, x); if (s) s.stats.deals++; } }
  verslag(G, v.van, `${Het(v.naar)} ${ww(v.naar, 'aanvaardt', 'aanvaarden')} je voorstel (${v.t}).`, 'goed');
  return v;
}

function voerUit(G, van, a0, W) {
  if (!bestaat(G, van)) return false;
  const a = valideer(G, van, a0); if (a.fout) { verslag(G, van, `Bevel mislukt: ${a.fout}`, 'slecht'); return false; }
  require('./beloften').daad(G, van, a);
  const c = G.landen[van], d = a.doel, D = d && G.landen[d], A = Het(van), b = d && het(d);
  const wekBond = (g, tekst, wie = d) => { for (const k in G.landen) if (k !== van && k !== wie && bestaat(G, k) && bond(G, k, wie)) W.push({ van, naar: k, gewicht: g * (macht(G, k) > 60 ? 1 : 0.6), tekst, over: wie, mil: true }); };
  switch (a.t) {
    case 'mobiliseer': {
      (G.troepen[van] ??= {})[d] = a.n; const dreiging = klem(a.n * kwaliteit(G, van) / Math.max(1, macht(G, d)), 0.1, 2);
      const vriend = bond(G, van, d);
      relErbij(G, van, d, vriend ? 3 : -6 - 8 * dreiging); if (!vriend) G.spanning += 1 + 2 * dreiging;
      const tk = `${A} ${ww(van, 'trekt', 'trekken')} ${getal(a.n)} soldaten samen aan de grens met ${b}.`;
      raak(G, W, van, d, 30 + 35 * dreiging, tk, { mil: true });
      if (!vriend) { wekBond(22 + 14 * dreiging, tk); for (const k of LANDEN[d].b) if (k !== van && bestaat(G, k)) W.push({ van, naar: k, gewicht: 12 + 10 * dreiging, tekst: tk, over: d, mil: true }); }
      meld(G, `Troepenbeweging bij ${naam(d)}`, tk, 'leger', [van, d], 2 + dreiging); break;
    }
    case 'terugtrek': delete G.troepen[van][d]; relErbij(G, van, d, 7); G.spanning -= 1.5; raak(G, W, van, d, 12, `${A} ${ww(van, 'trekt', 'trekken')} de troepen terug van de grens.`); meld(G, `${A} ${ww(van, 'trekt', 'trekken')} troepen terug bij ${naam(d)}`, 'De spanning aan de grens zakt.', 'leger', [van, d], 1); break;
    case 'oorlog': { if (!klaarVoorOorlog(G, W, van, d, a)) break; const wn = a.wens || c.wens?.[d]; verklaarOorlog(G, W, van, d, a.inzet, wekBond); if (c.wens) delete c.wens[d]; const w = oorlogTussen(G, van, d); if (w && wn) (w.wens ??= {}).a = wn; break; }
    case 'steun_oorlog': {
      const w = G.oorlogen.find(w => (w.a === d || w.b === d) && !kant(w, van)); const k = w.a === d ? 'ha' : 'hb'; w[k].push(van); const vijand = w.a === d ? w.b : w.a;
      relErbij(G, van, d, 25); relErbij(G, van, vijand, -45); G.spanning += macht(G, van) > 150 ? 8 : 3;
      const tk = `${A} ${ww(van, 'mengt', 'mengen')} zich in de oorlog aan de kant van ${b}.`; raak(G, W, van, vijand, 55, tk, { mil: true }); raak(G, W, van, d, 15, tk); meld(G, `${A} ${ww(van, 'stapt', 'stappen')} in de oorlog`, tk, 'oorlog', [van, d, vijand], 5); break;
    }
    case 'vrede': case 'alliantie': case 'handel': biedAan(G, W, a.t, van, d, a.t === 'vrede' ? { terug: a.terug } : undefined); break;
    case 'offensief': case 'verdedig': { const w = inOorlog(G, van).find(w => GB.zijde(w, a.t === 'offensief' ? GB.ander(kant(w, van)) : kant(w, van)).includes(GB.houder(G, a.prov))); (a.t === 'offensief' ? w.wens ??= {} : w.schild ??= {})[kant(w, van)] = a.prov; verslag(G, van, a.t === 'offensief' ? `De generale staf legt het zwaartepunt op ${GB.naamP(a.prov)}.` : `Rond ${GB.naamP(a.prov)} worden loopgraven en depots aangelegd.`); break; }
    case 'afstaan': GB.zet(G, a.prov, d); c.steun = klem(c.steun - 6, 0, 100); relErbij(G, van, d, 24); G.spanning -= 2; raak(G, W, van, d, 20, `${A} ${ww(van, 'staat', 'staan')} ${GB.naamP(a.prov)} af.`); verslag(G, d, `${A} ${ww(van, 'staat', 'staan')} ${GB.naamP(a.prov)} aan je af.`, 'goed'); meld(G, `${GB.naamP(a.prov)} wisselt van vlag zonder één schot`, `${A} ${ww(van, 'geeft', 'geven')} de streek aan ${b}.`, 'diplomatie', [van, d], 7); break;
    case 'factie': biedAan(G, W, 'factie', van, d, { fnaam: a.naam }); break;
    case 'verlaat_factie': { const f = factieVan(G, van); f.leden = f.leden.filter(x => x !== van); for (const x of f.leden) { relErbij(G, van, x, -12); W.push({ van, naar: x, gewicht: 20, tekst: `${A} ${ww(van, 'verlaat', 'verlaten')} ${f.naam}.` }); } if (f.leider === van) f.leider = f.leden[0]; if (f.leden.length < 2) G.facties = G.facties.filter(x => x !== f); meld(G, `${naam(van)} stapt uit ${f.naam}`, 'De overblijvende leden komen in spoedzitting bijeen.', 'diplomatie', [van], 6); break; }
    case 'kernprogramma': startAtoom(G, van); break;
    case 'omkoop': case 'spioneer': case 'sabotage': operatie(G, W, van, a); break;
    case 'opzeggen': {
      G.pacten = G.pacten.filter(p => !((p.a === van && p.b === d) || (p.b === van && p.a === d))); G.gebroken[sl(van, d)] = 1; relErbij(G, van, d, -22);
      if (D.heer === van) D.heer = null; if (c.heer === d) c.heer = null;
      const tk = `${A} ${ww(van, 'zegt', 'zeggen')} alle akkoorden met ${b} op.`; raak(G, W, van, d, 38, tk); meld(G, `Breuk tussen ${het(van)} en ${b}`, tk, 'diplomatie', [van, d], 2); break;
    }
    case 'sanctie': { G.sancties.push({ van, op: d, m: G.maand }); relErbij(G, van, d, -20); G.spanning += 1; const tk = `${A} ${ww(van, 'legt', 'leggen')} ${b} economische sancties op.`; raak(G, W, van, d, 20 + 30 * klem(c.bbp / D.bbp, 0.1, 1.2), tk); meld(G, `${naam(van)} ${ww(van, 'straft', 'straffen')} ${naam(d)} met sancties`, tk, 'economie', [van, d], 2); break; }
    case 'sanctie_weg': G.sancties = G.sancties.filter(s => !(s.van === van && s.op === d)); relErbij(G, van, d, 14); raak(G, W, van, d, 14, `${A} ${ww(van, 'heft', 'heffen')} de sancties op.`); meld(G, `${A} ${ww(van, 'heft', 'heffen')} sancties tegen ${naam(d)} op`, 'De handel komt weer op gang.', 'economie', [van, d], 1); break;
    case 'hulp': {
      c.kas -= a.bedrag; D.kas += a.bedrag; const e = klem(a.bedrag / D.bbp * 900, 2, 25); relErbij(G, van, d, e); D.stab = klem(D.stab + e * 0.15, 0, 100);
      raak(G, W, van, d, 10 + e, `${A} ${ww(van, 'geeft', 'geven')} ${geld(a.bedrag)} steun.`); verslag(G, d, `${A} ${ww(van, 'stort', 'storten')} ${geld(a.bedrag)} in je schatkist${a.geheim ? ', in alle stilte' : ''}.`, 'goed');
      if (!a.geheim) meld(G, `${A} ${ww(van, 'steunt', 'steunen')} ${b}`, `Er gaat ${geld(a.bedrag)} naar de regering.`, 'economie', [van, d], 1); break;
    }
    case 'wapens': {
      c.leger -= a.n * 0.5; D.leger += a.n; relErbij(G, van, d, 12); raak(G, W, van, d, 14, `${A} ${ww(van, 'levert', 'leveren')} wapens.`); verslag(G, d, `${A} ${ww(van, 'levert', 'leveren')} wapens voor ${getal(a.n)} soldaten.`, 'goed');
      for (const w of inOorlog(G, d)) { const v = kant(w, d) === 'a' ? w.b : w.a; if (v !== van && (!a.geheim || kans(0.3))) { relErbij(G, van, v, -18); raak(G, W, van, v, 30, `${A} ${ww(van, 'bewapent', 'bewapenen')} je vijand ${het(d)}.`, { mil: true }); } }
      if (!a.geheim) meld(G, `Wapens voor ${naam(d)}`, `${A} ${ww(van, 'stuurt', 'sturen')} materieel voor ${getal(a.n)} soldaten.`, 'leger', [van, d], 2); break;
    }
    case 'kern': if (magLanceren(G, W, van, d)) kernaanval(G, W, van, d); break;
    case 'verklaring': meld(G, `${A}: “${a.tekst.slice(0, 80)}${a.tekst.length > 80 ? '…' : ''}”`, a.tekst, 'verklaring', d ? [van, d] : [van], 1); if (d) raak(G, W, van, d, 14, `${A} ${ww(van, 'verklaart', 'verklaren')}: “${a.tekst}”`); break;
  }
  G.spanning = klem(G.spanning, 0, 100); return true;
}

// Een oorlog begin je niet op een dinsdag. Zonder aanleiding moet je leger en je volk eerst maanden klaargestoomd worden.
const VOORBEREIDING = { democratie: 4, communisme: 3, fascisme: 2, monarchie: 3, junta: 3 };
function heeftAanleiding(G, a, b) { const c = G.landen[a]; return (c.casus[b] !== undefined && c.casus[b] <= G.maand) || G.oorlogen.some(w => (w.a === b && bond(G, a, w.b)) || (w.b === b && bond(G, a, w.a) && w.a !== a)); }
function klaarVoorOorlog(G, W, van, d, a) {
  const c = G.landen[van]; if (heeftAanleiding(G, van, d)) { delete c.casus[d]; return true; }
  if (a.verrassing) { c.stab = klem(c.stab - 14, 0, 100); c.steun = klem(c.steun - 14, 0, 100); for (const k in G.landen) if (k !== van && bestaat(G, k)) relErbij(G, k, van, -9); verslag(G, van, 'Je valt aan zonder aanleiding en zonder waarschuwing. Je eigen parlement leest het in de krant.', 'slecht'); return true; }
  // Een oude vete, een gespannen wereld of een goede doctrine maakt het korter.
  const n = Math.max(1, VOORBEREIDING[c.ideo] - (G.spanning > 65 ? 1 : 0) - (rel(G, van, d) < -60 ? 1 : 0) - (c.gaven.includes('doctrine') ? 1 : 0)); if (a.wens) (c.wens ??= {})[d] = a.wens;
  if (c.casus[d] !== undefined) { c.casus[d] = Math.min(c.casus[d], G.maand + n); verslag(G, van, `Je bent nog niet in oorlog met ${het(d)}. De voorbereiding loopt en je leger is klaar in ${datum(c.casus[d])}.`, 'alarm'); return false; }
  c.casus[d] = G.maand + n; (c.casusm ??= {})[d] = G.maand; verslag(G, van, `Je aanval op ${het(d)} is nog niet begonnen. Je generaals bereiden ze voor en zijn klaar in ${datum(G.maand + n)}. Dan verschijnt bij Defensie de knop om aan te vallen.`, 'alarm'); return false;
}
// ---------- de bom ----------
const ATOOM = [['Theorie op het schoolbord', 7], ['De jacht op uranium', 6], ['De eerste reactor', 9], ['Een fabriek die op geen kaart staat', 12], ['De proef in de woestijn', 7]];
function startAtoom(G, iso) {
  const c = G.landen[iso]; if (c.kern > 0) return verslag(G, iso, 'Je hebt al kernwapens. De fabriek bouwt er langzaam bij.'); if (c.atoom) return verslag(G, iso, `Het atoomprogramma loopt al: ${ATOOM[c.atoom.fase][0].toLowerCase()}.`);
  if (TD.jaar(G) < T(G).atoom) return verslag(G, iso, 'Je knapste fysicus lacht vriendelijk. Niemand weet of een atoom te splijten valt, laat staan hoe.', 'slecht'); if (macht(G, iso) < 8 && c.bbp * T(G).pcf < 90) return verslag(G, iso, 'Je land heeft er de fabrieken, de stroom en de geleerden niet voor.', 'slecht');
  c.atoom = { fase: 0, klaar: G.maand + ATOOM[0][1] }; verslag(G, iso, 'In een kelder zonder naambord beginnen twaalf wetenschappers te rekenen. Dit gaat jaren duren.');
}
function atoomTik(G, W, iso) {
  const c = G.landen[iso], p = c.atoom; if (!p) { if (c.kern > 0 && spelerVan(G, iso) && G.maand % 6 === 5 && c.kern < 200) c.kern++; return; }
  c.kas -= c.bbp * 0.0012; if (c.kas < 0) { c.schuld -= c.kas; c.kas = 0; } if (p.fase >= 2 && kans(0.05)) { const tk = `Spionagediensten vermoeden dat ${het(iso)} aan een atoombom ${ww(iso, 'werkt', 'werken')}.`; meld(G, `Rook boven een fabriek in ${naam(iso)}`, tk, 'spionage', [iso], 5); G.spanning = klem(G.spanning + 5, 0, 100); for (const k in G.landen) if (k !== iso && bestaat(G, k) && !bond(G, k, iso) && (G.landen[k].kern > 0 || rel(G, k, iso) < -40 && macht(G, k) > 40)) W.push({ van: iso, naar: k, gewicht: 48, tekst: tk }); }
  if (p.fase >= 1 && !heeftStof(G, iso, 'uranium')) { if (p.klaar <= G.maand + 1) { p.klaar++; if (G.maand % 3 === 0) verslag(G, iso, 'Het atoomprogramma ligt stil: niemand levert je uranium. Zoek een land dat het heeft.', 'slecht'); } }
  if (p.klaar > G.maand) return; if (kans(0.25)) { p.klaar = G.maand + 2 + Math.round(rnd(3)); return verslag(G, iso, 'Tegenslag in het laboratorium. De proefopstelling smolt, het team begint opnieuw.', 'slecht'); }
  p.fase++; if (p.fase < ATOOM.length) { p.klaar = G.maand + Math.max(4, Math.round(ATOOM[p.fase][1] * (c.gaven.includes('onderzoek') ? 0.8 : 1))); verslag(G, iso, `Doorbraak. Het atoomprogramma begint aan de volgende fase: ${ATOOM[p.fase][0].toLowerCase()}.`, 'goed'); }
  else { c.atoom = null; c.kern = 1; G.spanning = klem(G.spanning + 20, 0, 100); verslag(G, iso, 'De woestijn werd even helderder dan de middag. Je hebt een kernwapen. Eén.', 'goed'); meld(G, `Een tweede zon boven ${naam(iso)}`, 'Seismografen over de hele wereld slaan uit. Een nieuw land heeft de bom.', 'kern', [iso], 12); for (const k in G.landen) if (k !== iso && !bond(G, k, iso)) relErbij(G, k, iso, -10); }
}
function magLanceren(G, W, van, d) {
  const c = G.landen[van], w = oorlogTussen(G, van, d); if (!w || G.maand - w.sinds < 3) { verslag(G, van, 'Je generaals weigeren. Zonder lange oorlog met dat land draait niemand een sleutel om.', 'slecht'); return false; }
  if (G.spanning < 75 && !c.geraakt) { verslag(G, van, 'De lanceercodes blijven in de kluis. De wereld is nog niet ver genoeg afgegleden om dit te rechtvaardigen.', 'slecht'); return false; }
  if (!c.codes || c.codes.d !== d || G.maand - c.codes.m > 3) { c.codes = { d, m: G.maand }; G.spanning = klem(G.spanning + 12, 0, 100); meld(G, 'Lanceerinstallaties in beweging', `Satellieten en spionnen zien hetzelfde: ${het(van)} ${ww(van, 'maakt', 'maken')} kernwapens klaar.`, 'kern', [van, d], 10); raak(G, W, van, d, 90, `${Het(van)} ${ww(van, 'maakt', 'maken')} kernwapens klaar tegen ons.`, { mil: true }); verslag(G, d, `${Het(van)} ${ww(van, 'maakt', 'maken')} kernwapens klaar. Je hebt een maand.`, 'alarm'); verslag(G, van, 'De codes zijn uit de kluis. Bevestig volgende maand je bevel, of laat het zo.', 'alarm'); return false; }
  c.codes = null; return true;
}

function verklaarOorlog(G, W, van, d, inzet, wekBond) {
  const c = G.landen[van], D = G.landen[d], A = Het(van), b = het(d);
  const fa = factieVan(G, van); if (fa && fa.leden.includes(d)) { fa.leden = fa.leden.filter(x => x !== van); if (fa.leider === van) fa.leider = fa.leden[0]; }
  const w = { id: id(), a: van, b: d, front: 0, sinds: G.maand, inzet, ha: [], hb: [], dood: 0, ga: 0, gb: 0 }; G.oorlogen.push(w);
  if (bond(G, van, d)) { G.pacten = G.pacten.filter(p => !((p.a === van && p.b === d) || (p.b === van && p.a === d))); G.gebroken[sl(van, d)] = 1; c.stab -= 8; }
  if (D.heer === van) D.heer = null; if (c.heer === d) c.heer = null;
  G.pacten = G.pacten.filter(p => sl(p.a, p.b) !== sl(van, d));
  relErbij(G, van, d, -80); G.spanning += 6 + klem(macht(G, van) / 120, 0, 8) + klem(macht(G, d) / 120, 0, 8); c.stab = klem(c.stab - 3, 0, 100); c.steun = klem(c.steun + (c.steun > 50 ? 3 : -4), 0, 100); D.steun = klem(D.steun + 10, 0, 100);
  const tk = `${A} ${ww(van, 'verklaart', 'verklaren')} ${b} de oorlog.`;
  raak(G, W, van, d, 95, tk, { mil: true, oorlog: true }); wekBond(70, tk);
  for (const k of LANDEN[d].b) if (k !== van && bestaat(G, k)) W.push({ van, naar: k, gewicht: 32, tekst: tk, over: d, mil: true });
  for (const k of ['USA', 'CHN', 'RUS', 'FRA', 'GBR']) if (k !== van && k !== d && bestaat(G, k) && macht(G, d) > 20 && G.tijdperk !== 'ww1') W.push({ van, naar: k, gewicht: 26, tekst: tk, over: d, mil: true });
  for (const k in G.landen) if (k !== van && k !== d && (LANDEN[k].cont === LANDEN[d].cont || macht(G, k) > 100)) relErbij(G, k, van, rel(G, k, d) > 10 ? -14 : rel(G, k, d) < -40 ? 5 : -4);
  meld(G, `Oorlog: ${naam(van)} valt ${naam(d)} aan`, tk + ' Buurlanden houden hun adem in.', 'oorlog', [van, d], 9);
}

// Spionage is traag werk: eerst een contact, dan een netwerk, dan pas iemand hogerop. Zonder netwerk geen sabotage.
const NET = ['geen contacten', 'een eerste contact', 'een netwerk', 'iemand hogerop'];
const net = (G, van, d) => { if (!spelerVan(G, van)) return 2; const k = (G.karakters || []).find(k => k.van === van && k.land === d && k.rol === 'spion'), x = k ? k.stand === 'minister' ? 3 : G.maand - k.m >= 7 ? 2 : G.maand - k.m >= 3 ? 1 : 0 : 0; return Math.max(x, G.landen[van].net[d]?.n || 0); };
function betraptOp(G, W, van, d, wat, erg = 14) { const tk = `Agenten van ${het(van)} zijn betrapt op ${wat}.`; relErbij(G, van, d, -erg); delete G.landen[van].net[d]; raak(G, W, van, d, 30, tk); verslag(G, d, tk, 'alarm'); verslag(G, van, `Je mensen in ${het(d)} zijn opgepakt. Het hele netwerk is weg, je begint van nul.`, 'alarm'); meld(G, `Spionageschandaal in ${naam(d)}`, tk, 'spionage', [van, d], 3); }
function operatie(G, W, van, a) {
  const c = G.landen[van], d = a.doel, D = G.landen[d], m = c.ministers?.int, s = spelerVan(G, van), N = c.net[d] ??= { n: 0, m: -9 }, niv = net(G, van, d);
  const mijn = c.intel + (m ? (m.kunde - 60) * 0.25 : 0), hun = D.intel + D.contra + (spelerVan(G, d) ? 8 : 0); c.kas -= Math.min(c.bbp * 0.0006, 3); const dek = c.gaven.includes('dekmantel') ? 0.08 : 0;
  if (a.t === 'spioneer') {
    if (!s) return; if (G.maand - N.m < 2) return verslag(G, van, `Je agenten in ${het(d)} vragen geduld. Wie nu iets forceert, valt op.`);
    if (N.n >= 3) { N.m = G.maand; if (kans(0.4)) geheimVondst(G, s, d); else verslag(G, van, `Je bron in ${het(d)} heeft deze maand niets nieuws.`); if (kans(0.12 - dek)) betraptOp(G, W, van, d, 'spionage'); return; }
    N.m = G.maand; if (kans(klem(0.16 + (hun - mijn) / 220 + N.n * 0.05 - dek, 0.04, 0.6))) return betraptOp(G, W, van, d, 'spionage');
    if (!kans(klem(0.52 + (mijn - hun) / 170 - N.n * 0.1, 0.12, 0.8))) return verslag(G, van, `De infiltratie in ${het(d)} levert nog niets op.`, 'slecht');
    N.n++; s.stats.geheim++; verslag(G, van, `Je dienst heeft nu ${NET[N.n]} in ${het(d)}. ${['', 'Je schattingen worden scherper.', 'Je ziet de echte cijfers, en sabotage is mogelijk.', 'Je leest mee met geheime bevelen, en kan proberen iemand om te kopen.'][N.n]}`, 'goed'); return;
  }
  if (a.t === 'omkoop') {
    if (niv < 3) return verslag(G, van, `Om een minister van ${het(d)} te benaderen heb je eerst iemand hogerop nodig. Je hebt nu ${NET[niv]}.`, 'slecht'); const S = spelerVan(G, d); c.kas -= c.bbp * 0.002;
    if (kans(klem(0.35 + (hun - mijn) / 160 - dek, 0.12, 0.7))) return betraptOp(G, W, van, d, 'omkoping', 24); if (!kans(klem(0.3 + (mijn - hun) / 200, 0.08, 0.5)) || S?.mol) return verslag(G, van, 'Hij nam de envelop niet aan. Hij heeft ook niemand gebeld, voorlopig.', 'slecht');
    if (S) { S.mol = { post: kies(Object.keys(POSTEN)), voor: van, sinds: G.maand }; S.aanwijzingen = []; S.doorzocht = {}; } else { D.stab = klem(D.stab - 5, 0, 100); if (s) geheimVondst(G, s, d); } verslag(G, van, `Een minister van ${het(d)} werkt voortaan voor jou. Hij lekt, en geeft slecht advies.`, 'goed'); if (s) s.stats.geheim++; return;
  }
  const wat = SABOTAGE[a.soort]; if (niv < 2) { verslag(G, van, `Voor ${wat} in ${het(d)} heb je een netwerk nodig. Je hebt nu ${NET[niv]}. Je dienst begint daaraan.`, 'slecht'); return operatie(G, W, van, { t: 'spioneer', doel: d }); }
  if (s && G.maand - (N.sab ?? -9) < 4) return verslag(G, van, `Na de vorige operatie zoekt heel ${het(d)} naar jullie. Wacht nog even.`, 'slecht'); N.sab = G.maand;
  const lukt = kans(klem(0.42 + (mijn - hun) / 160, 0.1, 0.78)), betrapt = kans(klem(0.34 + (hun - mijn) / 170 - dek, 0.08, 0.8)), kr = lukt ? 0.6 + mijn / 250 : 0;
  if (lukt) {
    if (a.soort !== 'desinformatie' && a.soort !== 'cyber') litteken(G, d, 'bom');
    if (a.soort === 'economie') { D.bbp *= 1 - 0.003 * kr; D.groei -= 0.7; } if (a.soort === 'leger') { D.leger *= 1 - 0.025 * kr; if (D.atoom) { D.atoom.klaar += 3; verslag(G, d, 'Het laboratorium van je atoomprogramma brandde uit. Maanden werk weg.', 'alarm'); } }
    if (a.soort === 'onrust') D.stab = klem(D.stab - 3.5 * kr, 0, 100); if (a.soort === 'desinformatie') D.steun = klem(D.steun - 5 * kr, 0, 100);
    if (a.soort === 'cyber') { const buit = Math.min(Math.max(0, D.kas) * 0.1, c.bbp * 0.002); D.kas -= buit; c.kas += buit; D.intel = klem(D.intel - 2, 5, 100); }
  }
  const dader = betrapt ? van : a.schuld && lukt && kans(0.35 + mijn / 400) ? a.schuld : null;
  verslag(G, van, `De operatie tegen ${het(d)} (${wat}) is ${lukt ? 'geslaagd' : 'mislukt'}${betrapt ? ', maar jullie zijn ontmaskerd en het netwerk is weg' : dader ? ` en iedereen kijkt naar ${het(dader)}` : ''}.`, lukt && !betrapt ? 'goed' : 'slecht');
  if (betrapt) delete c.net[d]; else if (s && kans(0.5)) N.n = 1; if (lukt && !betrapt && s) s.stats.geheim++;
  if (dader) {
    relErbij(G, dader, d, -28); G.spanning += 2; const tk = `Onderzoekers wijzen ${het(dader)} aan als dader van ${wat} in ${het(d)}.`; raak(G, W, dader, d, 48, tk); verslag(G, d, tk, 'alarm'); if (dader !== van) verslag(G, dader, `${Het(d)} ${ww(d, 'beschuldigt', 'beschuldigen')} jou van ${wat}. Je weet van niets.`, 'alarm');
    meld(G, `${naam(d)} beschuldigt ${het(dader)} van sabotage`, tk, 'spionage', [dader, d], 4);
  } else if (lukt) { raak(G, W, null, d, 16, `Er was ${wat}. De dader is onbekend.`); verslag(G, d, `Je land werd getroffen door ${wat}. De dader is onbekend.`, 'alarm'); meld(G, `Mysterieuze sabotage in ${naam(d)}`, `Het gaat om ${wat}. Niemand eist de verantwoordelijkheid op.`, 'spionage', [d], 3); }
}
const GEHEIM = ['een geheime rekening van de regeringsleider in een bergstaatje', 'een vervalst rapport over de eigen legersterkte', 'een affaire tussen twee ministers en een ambassadeur', 'een plan om een bondgenoot te laten vallen', 'steekpenningen bij de bouw van het nieuwe parlement', 'een mislukte proef die in de doofpot ging', 'brieven waarin het eigen volk belachelijk wordt gemaakt', 'een geheime afspraak met de vijand van hun vrienden'];
function geheimVondst(G, s, d) { if (s.geheimen.length >= 5) return; const g = { id: id(), over: d, tekst: kies(GEHEIM), m: G.maand }; s.geheimen.push(g); verslag(G, s.land, `Je bron in ${het(d)} vond bewijs van ${g.tekst}. Het ligt in de kluis bij Inlichtingen.`, 'goed'); }

function kernaanval(G, W, van, d, vergelding) {
  const c = G.landen[van], D = G.landen[d], A = Het(van), b = het(d); c.kern = Math.max(0, c.kern - 1); D.geraakt = G.maand; litteken(G, d, 'atoom'); litteken(G, d, 'bom');
  D.bbp *= 0.75; D.pop *= 0.92; D.leger *= 0.65; D.stab = klem(D.stab - 28, 0, 100); c.stab = klem(c.stab - 15, 0, 100); G.spanning = 100;
  for (const k in G.landen) if (k !== van) relErbij(G, k, van, vergelding ? -15 : -55);
  const tk = `${A} ${ww(van, 'voert', 'voeren')} een kernaanval uit op ${b}.`; meld(G, vergelding ? `Vergelding: kernwapens op ${naam(d)}` : `Kernaanval op ${naam(d)}`, tk + ' De wereld staat stil.', 'kern', [van, d], 20); verslag(G, d, tk, 'alarm');
  raak(G, W, van, d, 100, tk, { mil: true });
  if (!vergelding) {
    for (const k in G.landen) if (k !== van && k !== d && bestaat(G, k) && (bond(G, k, d) || macht(G, k) > 150)) W.push({ van, naar: k, gewicht: bond(G, k, d) ? 85 : 45, tekst: tk, over: d, mil: true });
    if (D.kern > 0 && !spelerVan(G, d) && kans(0.9)) kernaanval(G, W, d, van, true);
  }
}

// ---------- oorlogen ----------
// Aanvallen is moeilijker dan verdedigen. Elke kant heeft dus twee cijfers: wat ze vooruit kan duwen en wat ze thuis kan tegenhouden.
// Enkel wie in de aanval sterker is dan de ander in de verdediging, wint terrein. Anders zit het front vast.
function slagkracht(G, w) {
  const kantje = (ik, jij, hulp, bijJij) => { const L = G.landen[ik], aan = Math.min(L.leger, G.troepen[ik]?.[jij] || 0), rest = Math.max(0, L.leger - elders(G, ik, jij) - aan), ber = bereik(G, ik, jij), q = kwaliteit(G, ik); let val = (aan * Math.max(ber, 0.8) + rest * 0.5 * ber) * q, hou = Math.max(0.05, L.leger - elders(G, ik, jij) * 0.7) * q * 1.3; for (const h of hulp) if (bestaat(G, h)) { const m = macht(G, h) * 0.45; val += m * bereik(G, h, jij); hou += m * bereik(G, h, bijJij); } return [Math.max(val, 0.01), Math.max(hou, 0.01)]; };
  return [kantje(w.a, w.b, w.ha, w.b), kantje(w.b, w.a, w.hb, w.a)];
}
function vecht(G) {
  for (const w of [...G.oorlogen]) {
    if (!bestaat(G, w.a) || !bestaat(G, w.b)) { G.oorlogen = G.oorlogen.filter(x => x !== w); continue; }
    const [[Aval, Ahou], [Bval, Bhou]] = slagkracht(G, w), vooruit = Math.log(Aval / Bhou), achteruit = Math.log(Bval / Ahou); const A = vooruit > achteruit ? Aval : Ahou, B = vooruit > achteruit ? Bhou : Bval; const zet = klem(vooruit > 0 && vooruit >= achteruit ? 3 + 9 * vooruit : achteruit > 0 ? -3 - 9 * achteruit : 0, -12, 14) + rnd(-3, 3); w.zet = Math.round(zet);
    const va = klem(0.01 * B / A, 0.003, 0.035), vb = klem(0.012 * A / B, 0.003, 0.04); const la = G.landen[w.a], lb = G.landen[w.b];
    w.dood += la.leger * va + lb.leger * vb; la.leger *= 1 - va; lb.leger *= 1 - vb; for (const h of w.ha.concat(w.hb)) G.landen[h].leger *= 0.994;
    const winst = GB.gevecht(G, w, zet, iso => weerstand(G, iso)); const ka = GB.kwijt(G, w, 'a'), kb = GB.kwijt(G, w, 'b'); w.front = Math.round(100 * (kb - ka)); lb.bbp *= 0.998 - kb * 0.006; la.bbp *= 0.999 - ka * 0.006;
    const duur = G.maand - w.sinds; if (duur > 2) { la.steun = klem(la.steun - 1, 0, 100); lb.steun = klem(lb.steun - 0.5, 0, 100); }
    const op = (k, x) => x >= 0.995 || (x > 0.55 && GB.zijde(w, GB.ander(k)).includes(GB.houder(G, GB.hoofdstad(k === 'a' ? w.a : w.b))) && kans((x - 0.45) * 0.7));
    if (op('b', kb)) { eindOorlog(G, w, 'a'); continue; } if (op('a', ka)) { eindOorlog(G, w, 'b'); continue; }
    if (!winst.length) { const s = w.slag.filter(x => (x.door === 'a') === (zet > 0)).sort((x, y) => y.v - x.v)[0]; if (s) meld(G, `Slag om ${GB.naamP(s.p)}`, `${s.v > 60 ? 'De verdedigers houden nog enkele wijken.' : s.v > 25 ? 'Er wordt gevochten om elke brug.' : 'De eerste granaten vallen op de buitenwijken.'} ${Het(s.door === 'a' ? w.a : w.b)} ${ww(s.door === 'a' ? w.a : w.b, 'valt', 'vallen')} aan.`, 'oorlog', [w.a, w.b], 3); }
  }
  GB.opstanden(G);
}
// Grote landen geven zich niet over na één verloren slag.
const weerstand = (G, iso) => { const c = G.landen[iso]; return c.pop > 60 || c.leger0 > 320 ? 3 : c.pop > 12 || c.leger0 > 90 ? 2 : 1; };
function eindOorlog(G, w, wint) {
  if (w.dood > 25) { litteken(G, w.a, 'rouw'); litteken(G, w.b, 'rouw'); }
  G.oorlogen = G.oorlogen.filter(x => x !== w); if (G.troepen[w.a]) delete G.troepen[w.a][w.b]; if (G.troepen[w.b]) delete G.troepen[w.b][w.a]; G.spanning = klem(G.spanning - 6, 0, 100);
  G.voorstellen = G.voorstellen.filter(v => !(v.t === 'vrede' && sl(v.van, v.naar) === sl(w.a, w.b)));
  if (!wint) { relErbij(G, w.a, w.b, 15); meld(G, `Vrede tussen ${het(w.a)} en ${het(w.b)}`, `De wapens zwijgen na ${Math.max(1, G.maand - w.sinds)} maanden.`, 'diplomatie', [w.a, w.b], 6); return; }
  const v = wint === 'a' ? w.a : w.b, o = wint === 'a' ? w.b : w.a, O = G.landen[o], V = G.landen[v], inzet = wint === 'a' ? w.inzet : 'gebied', kv = wint, ko = GB.ander(wint); GB.geefTerug(G, w, kv);
  const alles = GB.kwijt(G, w, ko) > 0.995; if (inzet === 'vazal' || inzet === 'herstel') GB.geefTerug(G, w, ko);
  V.steun = klem(V.steun + 10, 0, 100); O.stab = klem(O.stab - 15, 0, 100); O.steun = klem(O.steun - 20, 0, 100);
  if (inzet === 'annexeren' || (inzet === 'gebied' && alles)) {
    for (const k of bezittingen(G, o)) bevrijd(G, k); for (const k of vazallen(G, o)) G.landen[k].heer = null;
    O.bezet = v; for (const p of GB.VAN[o]) if (G.prov[p] === v) delete G.prov[p]; O.kolonie = false; O.leger *= 0.1; O.heer = null; ruimOp(G, o); G.spanning = klem(G.spanning + 8, 0, 100);
    for (const k in G.landen) if (k !== v && LANDEN[k].cont === LANDEN[o].cont) relErbij(G, k, v, -12);
    meld(G, `${naam(o)} capituleert`, `${Het(v)} ${ww(v, 'bezet', 'bezetten')} het hele land. De regering vlucht.`, 'oorlog', [v, o], 12);
    const s = spelerVan(G, o); if (s) { verslag(G, o, `Je land is bezet door ${het(v)}. Kies een nieuw land om terug te vechten.`, 'alarm'); s.land = null; s.verloren = o; }
  } else if (inzet === 'vazal') { O.heer = v; meld(G, `${naam(o)} wordt vazal van ${het(v)}`, 'De regering blijft, maar de bevelen komen van elders.', 'oorlog', [v, o], 10); verslag(G, o, `Je bent verslagen en betaalt voortaan schatting aan ${het(v)}. Zeg de akkoorden op om je los te maken, met alle risico’s van dien.`, 'alarm'); }
  else if (inzet === 'gebied') { const l = GB.veroverd(G, v).filter(p => GB.PROV[p].l === o).map(GB.naamP), b = O.bbp * 0.02; O.schuld += b; V.kas += b; meld(G, `${naam(o)} tekent de overgave`, l.length ? `${Het(v)} ${ww(v, 'houdt', 'houden')} ${l.slice(0, 6).join(', ')}${l.length > 6 ? ' en meer' : ''}. De rest van het land blijft zelfstandig.` : `Het land blijft heel, maar betaalt ${geld(b)}.`, 'oorlog', [v, o], 10); verslag(G, o, `Je hebt de oorlog verloren. ${l.length ? `Je bent ${l.join(', ')} kwijt.` : 'Je grenzen blijven, je trots niet.'}`, 'alarm'); }
  else { const b = O.bbp * 0.05; O.schuld += b; V.kas += b; meld(G, `${naam(o)} geeft zich over aan ${het(v)}`, `Het land betaalt ${geld(b)} aan herstelbetalingen.`, 'oorlog', [v, o], 8); }
  verslag(G, v, `Je wint de oorlog tegen ${het(o)}.`, 'goed');
}
function bevrijd(G, k, stil) { const c = G.landen[k]; c.bezet = null; c.kolonie = false; c.stab = 38; c.stab0 = Math.max(c.stab0, 42); c.leger = Math.max(c.leger, c.leger0 * 0.3); if (!stil) meld(G, `${naam(k)} is vrij`, 'Er hangt een nieuwe vlag, er komt een nieuwe regering.', 'diplomatie', [k], 5); }
function ruimOp(G, iso) {
  for (const p in { ...G.prov }) if (G.prov[p] === iso) delete G.prov[p];
  G.pacten = G.pacten.filter(p => p.a !== iso && p.b !== iso); G.sancties = G.sancties.filter(s => s.van !== iso && s.op !== iso); G.voorstellen = G.voorstellen.filter(v => v.van !== iso && v.naar !== iso);
  for (const f of G.facties) if (f.leden.includes(iso)) { f.leden = f.leden.filter(x => x !== iso); if (f.leider === iso) f.leider = f.leden[0]; } G.facties = G.facties.filter(f => f.leden.length > 1);
  delete G.troepen[iso]; for (const k in G.troepen) delete G.troepen[k][iso];
  G.oorlogen = G.oorlogen.filter(w => w.a !== iso && w.b !== iso); for (const w of G.oorlogen) { w.ha = w.ha.filter(x => x !== iso); w.hb = w.hb.filter(x => x !== iso); }
}

// ---------- wat een vrij bevel verder kan doen ----------
const BUDGRENS = { bel: [5, 60], sociaal: [0, 45], infra: [0, 15], def: [0, 15], int: [0, 3] };
function schuifBegroting(G, iso, d) { const c = G.landen[iso], uit = []; for (const k in BUDGRENS) { const x = klem(d?.[k] || 0, k === 'int' ? -1 : -5, k === 'int' ? 1 : 5); if (!x) continue; const o = k === 'bel' ? c : c.bud, oud = o[k]; o[k] = r1(klem(oud + x, ...BUDGRENS[k])); if (o[k] !== oud) uit.push(`${{ bel: 'belastingen', sociaal: 'sociale uitgaven', infra: 'infrastructuur', def: 'defensie', int: 'inlichtingen' }[k]} naar ${String(o[k]).replace('.', ',')}% van het bbp`); } if (uit.length) verslag(G, iso, `Nieuwe begroting: ${uit.join(', ')}.`, 'info'); }
function bankActie(G, s, d) {
  const iso = s.land, c = G.landen[iso], b = c.bank, wat = d?.wat, p = klem(d?.pct || 1, 0.1, 5); if (!b || !wat) return;
  if (wat === 'lager' || wat === 'hoger') { b.druk = wat === 'lager' ? -1 : 1; b.onafh = klem(b.onafh - 7, 0, 95); verslag(G, iso, `Je vraagt ${b.naam} om een ${wat === 'lager' ? 'lagere' : 'hogere'} rente.`); }
  else if (wat === 'print') { c.kas += c.bbp * p / 100; c.geprint = (c.geprint || 0) + p; b.onafh = klem(b.onafh - 6 * p, 0, 95); verslag(G, iso, `Er is ${geld(c.bbp * p / 100)} bijgedrukt.`); meld(G, `Geldpers draait in ${naam(iso)}`, 'Economen waarschuwen voor de prijzen in de winkel.', 'economie', [iso], 2); }
  else if (wat === 'leen') { if (c.schuld / c.bbp > 2.5) return verslag(G, iso, 'Niemand wil je nog geld lenen.', 'slecht'); c.kas += c.bbp * p / 100; c.schuld += c.bbp * p / 100; verslag(G, iso, `Je leent ${geld(c.bbp * p / 100)}.`); }
  else if (wat === 'aflossen') { const x = Math.min(c.kas, c.schuld, c.bbp * p / 100); c.kas -= x; c.schuld -= x; verslag(G, iso, `Je lost ${geld(x)} schuld af.`, 'goed'); }
  else if (wat === 'ontsla') { const oud = b.naam; c.bank = maakBank(iso); c.bank.onafh = 45; c.infl += 0.8; c.stab = klem(c.stab - 4, 0, 100); meld(G, `Gouverneur ${oud} aan de deur gezet`, `De markten reageren nerveus op het ontslag in ${naam(iso)}.`, 'economie', [iso], 3); verslag(G, iso, `${c.bank.naam} is de nieuwe gouverneur.`); }
}
// Grote plannen lopen over meerdere maanden en leveren pas op het einde iets op.
function startProject(G, iso, p) {
  const c = G.landen[iso]; if (!p?.naam) return; c.projecten ??= []; const uitv = p.soort === 'uitvinding'; if (/(kern|atoom)(bom|wapen)|nucleair wapen|waterstofbom/i.test(p.naam)) return startAtoom(G, iso);
  if (c.projecten.length >= 4) return verslag(G, iso, `Er lopen al vier grote projecten. “${p.naam}” moet wachten.`, 'slecht'); if (uitv && c.projecten.some(x => x.uitv)) return verslag(G, iso, `Je onderzoekers zijn nog bezig met iets anders. “${p.naam}” komt op de lijst.`, 'slecht');
  const e = netjesEffect(p.effect); let zwaar = 0; for (const k in e) if (k !== 'spanning' && (k === 'infl' ? e[k] < 0 : e[k] > 0)) zwaar += Math.abs(e[k]) / EFF[k]; const min = (uitv ? 9 : 3) + Math.round(zwaar * (uitv ? 7 : 5)); let n = Math.max(min, Math.min(+p.maanden || min, uitv ? 36 : 30)); if (uitv && c.gaven.includes('onderzoek')) n = Math.round(n * 0.75);
  c.projecten.push({ naam: String(p.naam).slice(0, 80), klaar: G.maand + n, sinds: G.maand, uitv, effect: e, tekst: String(p.resultaat || '').slice(0, 240) });
}
function projectenAf(G, iso) { const c = G.landen[iso]; if (!c.projecten?.length) return; for (const p of c.projecten.filter(p => p.klaar <= G.maand)) { if (c.bezet) continue; pasEffectToe(G, iso, p.effect); if (p.uitv && kans(0.2) && !p.pech) { p.pech = 1; p.klaar = G.maand + 3; verslag(G, iso, `De eerste proef met ${p.naam} mislukte. Je onderzoekers vragen nog drie maanden.`, 'slecht'); continue; } if (p.uitv) { (c.uitvindingen ??= []).push(p.naam); if (c.uitvindingen.length > 8) c.uitvindingen.shift(); } c.af = (c.af || 0) + 1; verslag(G, iso, `Project klaar: ${p.naam}. ${p.tekst}`, 'goed'); meld(G, `${naam(iso)} voltooit: ${p.naam}`, p.tekst || 'De regering knipt een lint door.', 'politiek', [iso], 4); } c.projecten = c.projecten.filter(p => p.klaar > G.maand); }

// ---------- maandelijkse economie ----------
function economie(G) {
  for (const iso in G.landen) projectenAf(G, iso);
  const druk = {}; for (const s of G.sancties) if (bestaat(G, s.van)) druk[s.op] = (druk[s.op] || 0) + klem(G.landen[s.van].bbp / G.landen[s.op].bbp, 0, 3);
  const handel = {}; for (const p of G.pacten) if (p.t === 'handel') { handel[p.a] = (handel[p.a] || 0) + 1; handel[p.b] = (handel[p.b] || 0) + 1; }
  for (const iso in G.landen) {
    const c = G.landen[iso]; if (c.bezet) { const o = G.landen[c.bezet].stab < 40; if (kans(c.kolonie ? T(G).dekol * (o ? 12 : 1) * (TD.jaar(G) >= 1957 ? 6 : 1) : o ? 0.05 : 0.008)) bevrijd(G, iso); continue; }
    const s = spelerVan(G, iso), oorl = inOorlog(G, iso).some(w => w.a === iso || w.b === iso), m = c.ministers || {};
    c.tekort = s || c.leger > 60 ? tekorten(G, iso) : []; const kr = G.crisis?.druk > 0 ? G.crisis.druk / 100 : 0, cr = kr && G.crisis.e || {};
    const sanc = klem((druk[iso] || 0) * 0.9, 0, 4);
    const doelGroei = c.trend + (c.bud.infra - c.bud0.infra) * 0.45 - (c.bel - c.bel0) * 0.09 - (c.rente - 3) * 0.2 - Math.max(0, c.infl - 5) * 0.12 - sanc + Math.min(handel[iso] || 0, 6) * 0.22
      - (oorl ? 2 : 0) - (c.tekort?.length || 0) * 0.3 + (cr.groei || 0) * kr - Math.max(0, G.spanning - 45) * 0.025 + (c.stab - 55) * 0.018 + (m.fin ? (m.fin.kunde - 60) * 0.01 : 0) - Math.max(0, c.schuld / c.bbp - 1.2) * 1.2;
    c.groei = c.groei * 0.7 + (doelGroei + rnd(-0.4, 0.4)) * 0.3; c.bbp *= 1 + klem(c.groei, -18, 12) / 1200;
    const tekortPct = c.bud.sociaal + c.bud.infra + c.bud.def + c.bud.int - c.bel;
    const doelInfl = 2 + Math.max(0, tekortPct) * 0.12 - (c.rente - 3) * 0.55 + sanc * 0.9 + (c.tekort?.includes('graan') ? 0.8 : 0) + (cr.infl || 0) * kr + (oorl ? 2 : 0) + (c.stab < 35 ? 3 : 0) + (c.geprint || 0) * 1.6 + (c.bank ? (80 - c.bank.onafh) * 0.02 : 0);
    c.geprint = (c.geprint || 0) * 0.85; c.infl = klem(c.infl * 0.82 + doelInfl * 0.18 + rnd(-0.15, 0.15), -2, 80);
    const B = bbpTotaal(G, iso), in_ = B * c.bel / 1200 * (m.fin ? 0.97 + m.fin.kunde / 2000 : 1) + vazallen(G, iso).reduce((t, k) => t + G.landen[k].bbp * 0.02 / 12, 0);
    const uit = c.bbp * (c.bud.sociaal + c.bud.infra + c.bud.def + c.bud.int) / 1200 + c.schuld * c.rente / 1200 + (c.heer ? c.bbp * 0.02 / 12 : 0) + (oorl ? c.bbp * 0.0015 : 0);
    if (s) { c.saldo = in_ - uit; c.kas += c.saldo; if (c.kas < 0) { c.schuld += -c.kas; c.kas = 0; verslag(G, iso, 'De schatkist is leeg. Financiën leent bij om de facturen te betalen.', 'slecht'); } }
    else { c.rente += klem((3 + (c.infl - 2.5) * 0.9 - c.rente), -0.25, 0.25); c.kas = Math.max(c.kas, 0) + c.bbp * 0.00015; }
    const doelLeger = (1 - GB.verlies(G, iso) * 0.8) * c.leger0 * klem(c.bud.def / c.bud0.def, 0.4, 4) * (oorl ? 1.35 : 1); c.leger += (doelLeger - c.leger) * 0.05;
    c.intel = klem(c.intel + (s ? (c.bud.int - 0.3) * 1.5 : 0), 5, 100); c.contra = c.contra * 0.8; for (const k in c.net) if (s && G.maand - c.net[k].m > 5 && kans(0.12)) { if (--c.net[k].n <= 0) delete c.net[k]; verslag(G, iso, `Je netwerk in ${het(k)} verwatert. Niemand belde nog.`, 'slecht'); } ideoTik(G, iso, s);
    if (s) {
      const doelSteun = 52 + (c.bud.sociaal - c.bud0.sociaal) * 2 - (c.bel - c.bel0) * 1.6 + (c.groei - 1.5) * 4 - Math.max(0, c.infl - 3.5) * 2.2 + (cr.steun || 0) * kr + (m.bin ? (m.bin.kunde - 60) * 0.1 : 0);
      c.steun = klem(c.steun + (doelSteun - c.steun) * 0.12 + rnd(-1.5, 1.5), 0, 100); c.stab = klem(c.stab + (c.steun * 0.5 + 35 - c.stab) * 0.05 + (c.reg === 'autoritair' ? 0.4 : 0), 0, 100);
      if (c.stab < 25 && kans(0.3)) { verslag(G, iso, 'Er wordt openlijk over een staatsgreep gepraat.', 'alarm'); }
      if (c.stab < 12 && kans(0.5)) valRegering(G, s, 'staatsgreep'); else if (c.ideo === 'democratie' && G.maand >= s.stats.verkiezing) { s.stats.verkiezing = G.maand + 24;
        if (c.steun >= 42) { c.stab = klem(c.stab + 6, 0, 100); verslag(G, iso, `Je wint de verkiezingen met ${Math.round(c.steun)}% steun.`, 'goed'); meld(G, `Regering van ${het(iso)} herkozen`, 'De kiezer geeft een nieuw mandaat.', 'politiek', [iso], 3); } else valRegering(G, s, 'verkiezing'); }
    } else { c.stab = klem(c.stab + (c.stab0 - c.stab) * 0.02 + rnd(-0.6, 0.6) - sanc * 0.2, 3, 100); c.steun = klem(c.steun + rnd(-1.5, 1.5), 10, 90); }
  }
  for (const k in G.rel) { G.rel[k] *= 0.988; if (Math.abs(G.rel[k]) < 0.5) delete G.rel[k]; }
  G.spanning = klem(G.spanning + (22 - G.spanning) * 0.05 + G.oorlogen.length * 0.6, 0, 100);
}
// ---------- ideologie ----------
function schuifIdeo(G, iso, naar, x) { const a = G.landen[iso].aanhang; if (!(naar in a)) return; const oud = a[naar]; a[naar] = klem(oud + x, 1, 96); const rest = 100 - oud, f = (100 - a[naar]) / Math.max(1, rest); for (const k in a) if (k !== naar) a[k] *= f; }
function ideoTik(G, iso, s) {
  const c = G.landen[iso], a = c.aanhang; if (s) { schuifIdeo(G, iso, c.ideo, (c.steun - 45) * 0.03 + rnd(-0.8, 0.8)); if (c.steun < 38) schuifIdeo(G, iso, kies(Object.keys(IDEO).filter(x => x !== c.ideo)), 1.6); }
  const top = Object.keys(a).sort((x, y) => a[y] - a[x])[0]; if (top === c.ideo || a[top] < 50 || a[top] < a[c.ideo] + 12) return;
  if (!s) { if (kans(0.2)) wisselIdeo(G, iso, top); return; }
  if (!s.dossier?.wissel && G.maand > (s.wisselrust || 0)) { s.wisselrust = G.maand + 5; s.dossier = { wissel: top, titel: 'Het volk wil iets anders', tekst: `Op de pleinen hangt een nieuwe vlag. ${IDEO[top]} is niet langer een gefluister, het is de meerderheid. Je kabinet kijkt naar jou.`, keuzes: [{ label: `Omarm de omwenteling: ${IDEO[top].toLowerCase()}`, effect: { steun: 8, stab: -6 }, uitkomst: 'Je hangt zelf de nieuwe vlag op. Oude vrienden bellen niet meer.' }, { label: 'Sla het neer', effect: { stab: -8, steun: -8 }, uitkomst: 'De pleinen zijn leeg. De gevangenissen niet.' }, { label: 'Geef hen een stoel aan tafel', effect: { stab: 2, steun: -3 }, uitkomst: 'Niemand is tevreden, iedereen blijft zitten.' }] }; }
}
function wisselIdeo(G, iso, naar, door) {
  const c = G.landen[iso]; if (c.ideo === naar || !IDEO[naar]) return; const oud = c.ideo; c.ideo = naar; c.reg = naar === 'democratie' ? 'democratie' : 'autoritair'; c.aanhang[naar] = Math.max(c.aanhang[naar], 40); schuifIdeo(G, iso, naar, 12); if (!door) c.stab = klem(c.stab - 8, 0, 100);
  const f = factieVan(G, iso); if (f && f.leider !== iso && f.ideo !== naar && G.tijdperk !== 'heden' && kans(0.6)) { f.leden = f.leden.filter(x => x !== iso); } meld(G, `Omwenteling in ${naam(iso)}`, `${IDEO[oud]} maakt plaats voor ${IDEO[naar].toLowerCase()}. In de ambassades worden portretten vervangen.`, 'politiek', [iso], 8);
  for (const s of Object.values(G.spelers)) if (s.land && s.land !== iso && G.landen[s.land].ideo === naar && (rel(G, iso, s.land) > 0 || G.landen[iso].heer === s.land)) s.stats.bekeerd++;
}
// Wat een land meemaakt, laat sporen na op het gebouw.
const litteken = (G, l, k) => { if (G.landen[l]) (G.landen[l].litteken ??= {})[k] = G.maand; };
function valRegering(G, s, hoe, eigen) {
  const c = G.landen[s.land]; litteken(G, s.land, 'val'); for (const k of G.karakters) if (k.land === s.land && k.lijst) k.pop = klem(k.pop + 2, 5, 92); bemanKabinet(G, s.land); s.advies = {}; c.stab = klem(Math.max(c.stab, 38), 0, 100); c.steun = 48; c.kas *= 0.5; s.stats.gevallen = (s.stats.gevallen || 0) + 1;
  verslag(G, s.land, eigen || hoe === 'verkiezing' ? eigen || 'Je verliest de verkiezingen. Je blijft achter de schermen aan de touwtjes trekken, maar het hele kabinet is vervangen en de kas half leeg.' : 'Staatsgreep. Je overleeft het, maar je kabinet niet. De halve schatkist is weg.', 'alarm');
  meld(G, hoe !== 'staatsgreep' ? `Regering van ${het(s.land)} weggestemd` : `Staatsgreep in ${naam(s.land)}`, hoe !== 'staatsgreep' ? 'Een nieuw kabinet legt de eed af.' : 'Tanks in de hoofdstad, een nieuw kabinet aan de macht.', 'politiek', [s.land], 6);
}

// ---------- centrale bank ----------
function bankBeslist(G, iso) {
  const c = G.landen[iso], b = c.bank; const wens = 2.5 + (c.infl - 2) * 1.15 + { havik: 0.7, duif: -0.7, voorzichtig: 0 }[b.stijl] - Math.max(0, 1 - c.groei) * 0.3;
  let stap = klem(wens - c.rente, -0.5, 0.5); if (Math.abs(stap) < 0.2) stap = 0;
  if (b.druk && kans((110 - b.onafh) / 100)) stap = b.druk * 0.5; const luisterde = b.druk && Math.sign(stap) === Math.sign(b.druk);
  if (b.druk && !luisterde) verslag(G, iso, `Gouverneur ${b.naam} legt je druk naast zich neer.`, 'slecht');
  b.druk = 0; b.onafh = klem(b.onafh + 1, 0, 95); const oud = c.rente; c.rente = r1(klem(c.rente + Math.round(stap * 4) / 4, 0, 40) * 4 / 4);
  const nr = c.rente.toFixed(1).replace('.', ','); b.tekst = c.rente > oud ? `Ik trek de rente op naar ${nr}%. Met een inflatie van ${c.infl.toFixed(1).replace('.', ',')}% kan ik niet anders.` : c.rente < oud ? `De rente zakt naar ${nr}%. De economie heeft lucht nodig.` : `De rente blijft op ${nr}%. Ik wacht de cijfers van volgende maand af.`;
}

// ---------- reacties van AI-landen zonder taalmodel ----------
function regelReactie(G, iso, evs) {
  const acties = [], antwoorden = {}; let toon = null; const c = G.landen[iso];
  const e = [...evs].sort((a, b) => b.gewicht - a.gewicht)[0]; const R = e.van ? rel(G, iso, e.van) : 0;
  for (const v of evs.filter(x => x.voorstel)) { const r = rel(G, iso, v.van); 
    if (v.vt === 'handel') antwoorden[v.voorstel] = kans(klem(0.45 + r / 70, 0.03, 0.96)); else if (v.vt === 'factie') { const f = factieVan(G, v.van) || factieVan(G, iso); antwoorden[v.voorstel] = kans(klem((r - 30) / 70 + ((f?.ideo || G.landen[v.van].ideo) === c.ideo ? 0.15 : -0.25) + (G.spanning - 40) / 200 + (G.landen[v.van].gaven?.includes('magneet') ? 0.15 : 0), 0.01, 0.8)); } else if (v.vt === 'alliantie') antwoorden[v.voorstel] = kans(klem((r - 18) / 60, 0.02, 0.9));
    else { const w = oorlogTussen(G, iso, v.van); const goed = w ? (kant(w, iso) === 'a' ? w.front : -w.front) : 0; antwoorden[v.voorstel] = kans(klem(0.55 - goed / 110, 0.05, 0.97)); }
    toon = antwoorden[v.voorstel] ? 'We aanvaarden het voorstel en kijken uit naar de samenwerking.' : 'Het moment is niet rijp voor dit voorstel.'; }
  if (e.oorlog && e.naar === iso) { toon = 'We verdedigen elke meter van ons land. Wie ons aanvalt, zal dat betreuren.'; if (e.van) acties.push({ t: 'sanctie', doel: e.van }); }
  else if (e.mil && e.van && R < 45) {
    const over = e.over; const tegen = macht(G, e.van), wij = macht(G, iso);
    if (over && bond(G, iso, over) && G.oorlogen.some(w => w.b === over && w.a === e.van)) { if (!inOorlog(G, iso).length && kans(wij > 40 ? 0.7 : 0.35)) { acties.push({ t: 'steun_oorlog', doel: over }); toon = `Een aanval op ${het(over)} is een aanval op ons.`; } else { acties.push({ t: 'sanctie', doel: e.van }); toon = `We veroordelen de aanval op ${het(over)} en leggen sancties op.`; } }
    else if (!over && !bond(G, iso, e.van)) { const n = Math.min(c.leger * 0.4, Math.max(1, c.leger * 0.2)); acties.push({ t: 'mobiliseer', doel: e.van, n }); toon = 'We zetten ons leger in staat van paraatheid. Trek die troepen terug.'; if (tegen > wij * 2) { const h = Object.keys(G.landen).filter(k => k !== e.van && bestaat(G, k) && !bond(G, iso, k) && rel(G, iso, k) > 35).sort((a, b) => macht(G, b) - macht(G, a))[0]; if (h) acties.push({ t: 'alliantie', doel: h }); } }
    else if (over && kans(0.5)) { acties.push({ t: 'verklaring', doel: e.van, tekst: `We volgen de situatie rond ${het(over)} van dichtbij en roepen op tot kalmte.` }); }
    else if (over && R < 0) acties.push({ t: 'sanctie', doel: e.van });
  } else if (e.gewicht >= 38 && e.van && !e.voorstel) { if (R < 5 && c.intel > 45 && kans(0.35)) acties.push({ t: 'sabotage', doel: e.van, soort: kies(Object.keys(SABOTAGE)) }); else acties.push({ t: 'sanctie', doel: e.van }); toon = 'Dit blijft niet zonder gevolgen.'; }
  else if (e.gewicht > 14 && e.gewicht < 38 && e.van && R > 35 && !heeftPact(G, 'handel', iso, e.van) && kans(0.4)) { acties.push({ t: 'handel', doel: e.van }); toon = 'We waarderen dit gebaar en willen de banden aanhalen.'; }
  return { land: iso, verklaring: toon, acties, antwoorden, geheugen: null };
}

// ---------- briefing zonder taalmodel ----------
function regelBriefing(G, iso) {
  const c = G.landen[iso], sp_ = spelerVan(G, iso); const adv = {}; const dreig = Object.keys(G.landen).filter(k => k !== iso && bestaat(G, k)).map(k => [k, rel(G, iso, k) - (buren(iso).includes(k) ? 25 : 0) - (G.troepen[k]?.[iso] ? 80 : 0)]).sort((a, b) => a[1] - b[1]);
  const vijand = dreig[0][0], vriend = dreig.filter(x => !heeftPact(G, 'handel', iso, x[0]) && LANDEN[x[0]].bbp > 40).sort((a, b) => b[1] + Math.log(G.landen[b[0]].bbp) * 6 - a[1] - Math.log(G.landen[a[0]].bbp) * 6)[0]?.[0];
  const w = inOorlog(G, iso)[0], aanGrens = Object.keys(G.troepen).find(k => k !== iso && G.troepen[k][iso] && !bond(G, k, iso));
  adv.def = w ? { tekst: `Het front eist alles op. We moeten meer mensen naar ${het(w.a === iso ? w.b : w.a)} sturen.`, voorstel: { t: 'mobiliseer', doel: w.a === iso ? w.b : w.a, n: c.leger * 0.6 } } : aanGrens ? { tekst: `${Het(aanGrens)} ${ww(aanGrens, 'heeft', 'hebben')} troepen aan onze grens. Ik wil daar een antwoord op.`, voorstel: { t: 'mobiliseer', doel: aanGrens, n: c.leger * 0.35 } } : { tekst: `Geen acute dreiging. Ik hou ${het(vijand)} in het oog.`, voorstel: null };
  const kw = vriend || vijand; adv.bui = { tekst: vriend ? `${Het(kw)} ${ww(kw, 'staat', 'staan')} open voor een handelsakkoord. Dat ligt voor het grijpen.` : 'Onze ambassades melden weinig nieuws.', voorstel: vriend ? { t: 'handel', doel: kw } : null };
  const sch = c.schuld / c.bbp * 100; adv.fin = { tekst: (c.saldo ?? 0) < 0 ? `We geven elke maand ${geld(-c.saldo)} meer uit dan er binnenkomt. De schuld staat op ${Math.round(sch)}% van het bbp.` : `De boeken kloppen. De schuld staat op ${Math.round(sch)}% van het bbp.`, voorstel: null };
  adv.bin = { tekst: c.steun < 40 ? 'De mensen zijn boos. Meer geld voor sociale zaken of lagere belastingen, anders verliezen we ze.' : c.infl > 5 ? 'In de winkels wordt er enkel nog over de prijzen gepraat.' : 'De straat is rustig. Voorlopig.', voorstel: null };
  adv.int = { tekst: `We weten te weinig over ${het(vijand)}. Geef me een team en ik geef je hun plannen.`, voorstel: { t: 'spioneer', doel: vijand } };
  if (c.tekort?.length) adv.fin.tekst += ` We hebben geen eigen toegang tot ${c.tekort.map(x => TD.STOF[x]).join(' en ')}.`;
  if (sp_) { const los = DILEMMAS.filter(d => (!d.tijd || d.tijd.includes(G.tijdperk)) && !(sp_.gezien || []).includes(d.titel)); if (kans(0.6) && los.length) { const d = kopieer(kies(los)); (sp_.gezien ??= []).push(d.titel); return { adviezen: adv, bank: null, dossier: d }; } }
  return { adviezen: adv, bank: null, dossier: null };
}
const kopieer = o => JSON.parse(JSON.stringify(o));
const EFF = { steun: 10, stab: 10, groei: 1.5, infl: 2.5, kas: 1, leger: 8, intel: 6, spanning: 6 };
// Wat je vandaag beslist, voel je een beetje. Wat veel verandert, moet eerst gebouwd worden.
const EFFNU = { steun: 5, stab: 5, groei: .5, infl: 1.5, kas: 1, leger: 3, intel: 2, spanning: 5 };
function netjesEffect(e, max = EFF) { const o = {}; for (const k in max) if (e && Number.isFinite(+e[k]) && +e[k]) o[k] = Math.round(klem(e[k], -max[k], max[k]) * 100) / 100; return o; }
function pasEffectToe(G, iso, e, max) {
  const c = G.landen[iso]; e = netjesEffect(e, max);
  if (e.steun) c.steun = klem(c.steun + e.steun, 0, 100); if (e.stab) c.stab = klem(c.stab + e.stab, 0, 100); if (e.groei) c.groei += e.groei; if (e.infl) c.infl += e.infl;
  if (e.kas) c.kas += e.kas / 100 * c.bbp; if (c.kas < 0) { c.schuld -= c.kas; c.kas = 0; } if (e.leger) c.leger *= 1 + e.leger / 100; if (e.intel) c.intel = klem(c.intel + e.intel, 5, 100); if (e.spanning) G.spanning = klem(G.spanning + e.spanning, 0, 100);
  return e;
}
function pasBriefingToe(G, s, b) {
  const iso = s.land; s.advies = {};
  for (const p in POSTEN) { const a = b.adviezen?.[p]; if (!a) continue; let v = null; if (a.voorstel) { const x = valideer(G, iso, a.voorstel); if (!x.fout && !['kern', 'vrij'].includes(x.t)) v = x; } s.advies[p] = { tekst: String(a.tekst || '').slice(0, 320), voorstel: v }; }
  if (b.bank && G.landen[iso].bank) G.landen[iso].bank.tekst = String(b.bank).slice(0, 300);
  const d = b.dossier; if (s.dossier?.wissel) return; s.dossier = d && d.titel && Array.isArray(d.keuzes) && d.keuzes.length > 1 ? { titel: String(d.titel).slice(0, 80), tekst: String(d.tekst || '').slice(0, 420), keuzes: d.keuzes.slice(0, 3).map(k => ({ label: String(k.label || '').slice(0, 90), effect: netjesEffect(k.effect), uitkomst: String(k.uitkomst || '').slice(0, 220) })) } : null;
}
// Ministers die hun eigen ding doen.
function eigenzinnig(G, s, W) {
  const c = G.landen[s.land];
  for (const p in c.ministers) { const m = c.ministers[p]; m.trouw = klem(m.trouw + rnd(-2, 1.2) + (c.gaven.includes('trouw') ? 0.6 : 0) + (m.karakter === 'loyalist' ? 0.8 : m.karakter === 'opportunist' ? -0.8 : 0), 0, 100);
    if (m.trouw < 32 ? kans(0.14) : kans(0.012)) {
      const geheim = s.bevelen.find(b => ['sabotage', 'spioneer'].includes(b.t) || b.geheim || (b.t === 'vrij' && /geheim|stiekem|sabot|spion|undercover|infiltr/i.test(b.tekst))), gd = geheim && (geheim.doel || geheim.over); const v = s.advies[p]?.voorstel;
      if (geheim && ['int', 'def', 'bui'].includes(p)) { verslag(G, s.land, `Er is gelekt uit je kabinet. ${m.naam} was de laatste die het dossier in handen had.`, 'alarm'); relErbij(G, s.land, gd, -10); meld(G, `Lek in ${naam(s.land)}`, `Een bron binnen de regering: “${beschrijf(geheim)}.”`, 'spionage', [s.land, gd].filter(Boolean), 4); if (gd) raak(G, W, s.land, gd, 34, `Gelekt document van ${het(s.land)}: ${beschrijf(geheim)}.`); }
      else if (v && !['oorlog', 'kern', 'alliantie'].includes(v.t)) { verslag(G, s.land, `${m.naam} wachtte niet op jou en deed het zelf: ${beschrijf(v)}.`, 'alarm'); voerUit(G, s.land, v, W); }
      else { c.steun = klem(c.steun - 4, 0, 100); verslag(G, s.land, `${m.naam} haalt in een interview uit naar jouw beleid.`, 'slecht'); }
      break;
    } }
}

// ---------- score ----------
function invloed(G, iso) { if (!bestaat(G, iso)) return 0; const p = G.pacten.filter(x => x.a === iso || x.b === iso);
  return Math.sqrt(bbpTotaal(G, iso)) * 0.8 + Math.sqrt(macht(G, iso)) * 1.6 + p.filter(x => x.t === 'handel').length * 1.2 + p.filter(x => x.t === 'alliantie').length * 2.5 + vazallen(G, iso).length * 6 + bezittingen(G, iso).length * 4 + GB.veroverd(G, iso).length * 1.5 - GB.verlies(G, iso) * 12 + G.landen[iso].stab * 0.12 + G.landen[iso].steun * 0.08; }
function voortgang(G, s) {
  if (!s.land) return 0; const c = G.landen[s.land], n = doelN(G, s.doel); let x = 0; const gezag = vazallen(G, s.land).length + bezittingen(G, s.land).filter(k => !G.landen[k].kolonie).length;
  if (s.doel === 'economie') x = (bbpTotaal(G, s.land) / s.start.bbp - 1) / ((c.trend + 1.2) / 100 * Math.max(G.regels.duur || 48, 24) / 12 * (s.behaald ? 0.6 : 1)); if (s.doel === 'web') x = s.stats.deals / n; if (s.doel === 'veroveraar') x = (gezag - (s.start.gezagvrij ??= gezag)) / n;
  if (s.doel === 'vrede') x = (inOorlog(G, s.land).length ? 0 : 0.5) + Math.min(0.5, c.steun / 120); if (s.doel === 'schaduw') x = s.stats.geheim / n; if (s.doel === 'schatkist') x = (c.schuld < s.start.schuld ? 0.5 : 0) + (c.infl < 3 ? 0.5 : 0);
  if (s.doel === 'ideoloog') x = s.stats.bekeerd / n; if (s.doel === 'koers') x = Math.max(0, ...Object.values(c.koers.af)) / 5; return klem(x, 0, 1);
}
const score = (G, s) => s.land ? Math.round(100 * invloed(G, s.land) / Math.max(1, s.start.invloed) + 35 * (s.behaald || 0) + 35 * (voortgang(G, s) >= 1 ? 1 : voortgang(G, s) * 0.4) - 10 * (s.stats.gevallen || 0)) : 0;

// ---------- wat een speler mag zien ----------
function zicht(G, pid) {
  const ik = G.spelers[pid], iso = ik?.land; const landen = {};
  const ruis = (k, x, p) => { let h = 0; for (const q of k + (iso || '')) h = (h * 31 + q.charCodeAt(0)) % 997; return x * (1 + (h / 997 - 0.5) * p); };
  for (const k in G.landen) { const c = G.landen[k]; const open = k === iso || (iso && net(G, iso, k) >= 2) || c.bezet === iso && iso;
    landen[k] = { b: +c.bbp.toPrecision(4), p: +c.pop.toPrecision(4), l: +(open ? c.leger : ruis(k, c.leger, iso && G.landen[iso].net?.[k] ? 0.2 : 0.5)).toPrecision(open ? 4 : 2), s: open ? Math.round(c.stab) : Math.round(ruis(k, c.stab, 0.3) / 10) * 10, r: iso && k !== iso ? rel(G, iso, k) : null, g: c.ideo[0], kl: c.kolonie || undefined, n: c.kern > 0 ? 1 : undefined, bz: c.bezet || undefined, h: c.heer || undefined, o: open || undefined, i: open ? r1(c.infl) : undefined, gr: open ? r1(c.groei) : undefined, bo: iso && k !== iso && bond(G, iso, k) ? 1 : undefined }; }
  const c = iso && G.landen[iso]; const klaar = G.fase === 'klaar';
  return {
    tijd: { id: G.tijdperk, naam: T(G).naam, jaar: T(G).jaar, maand: T(G).maand, namen: T(G).namen, intro: T(G).intro }, facties: G.facties, crisis: G.crisis && { titel: G.crisis.titel, tekst: G.crisis.tekst, druk: Math.round(G.crisis.druk) },
    code: G.code, fase: G.fase, maand: G.maand, datum: datum(G.maand), regels: G.regels, host: G.host, ik: pid, spanning: Math.round(G.spanning), deadline: G.deadline || null,
    spelers: Object.entries(G.spelers).map(([k, s]) => ({ id: k, naam: s.naam, land: s.land, klaar: s.klaar, online: s.online, score: score(G, s), doel: klaar ? DOELEN[s.doel]?.t : undefined, gehaald: klaar ? voortgang(G, s) >= 1 : undefined, behaald: klaar ? s.behaald : undefined, ideo: s.land ? G.landen[s.land].ideo : null })),
    landen, pacten: G.pacten, sancties: G.sancties, prov: G.prov, oorlogen: G.oorlogen.map(w => ({ ...w, wens: undefined, schild: undefined, genomen: (w.genomen || []).slice(-8), slag: (w.slag || []).map(s => ({ ...s, v: Math.round(s.v), oud: Math.round(s.oud || 0) })), kwijt: { a: Math.round(100 * GB.kwijt(G, w, 'a')), b: Math.round(100 * GB.kwijt(G, w, 'b')) }, mijnwens: iso && kant(w, iso) ? w.wens?.[kant(w, iso)] : undefined, front: Math.round(w.front), dood: Math.round(w.dood) })),
    troepen: Object.entries(G.troepen).flatMap(([v, o]) => Object.entries(o).map(([n, x]) => ({ van: v, naar: n, n: v === iso ? x : +(+x).toPrecision(1) }))),
    nieuws: G.nieuws.slice(-60), krant: G.krant, gesch: G.geschiedenis.slice(-60),
    mij: c ? { land: iso, reg: c.reg, kas: c.kas, schuld: c.schuld, saldo: c.saldo ?? 0, bbp: c.bbp, bbpt: bbpTotaal(G, iso), pop: c.pop, stab: r1(c.stab), steun: r1(c.steun), infl: r1(c.infl), rente: c.rente, groei: r1(c.groei), leger: c.leger, vrij: c.leger - elders(G, iso), intel: Math.round(c.intel), contra: Math.round(c.contra), kern: c.kern, heer: c.heer, bel: c.bel, bud: c.bud,
      ministers: Object.fromEntries(Object.entries(c.ministers).map(([p, m]) => [p, { ...m, ken: undefined, kar: undefined, herinner: undefined, band: Object.entries(m.band || {}).map(([q, w]) => ({ met: c.ministers[q]?.naam, w })), trouw: m.trouw > 70 ? 'hoog' : m.trouw > 45 ? 'redelijk' : m.trouw > 28 ? 'laag' : 'kritiek', uitleg: KARAKTERS[m.karakter], advies: ik.advies[p] }])), bank: c.bank, projecten: c.projecten || [], uitvindingen: c.uitvindingen || [], ideo: c.ideo, aanhang: Object.fromEntries(Object.entries(c.aanhang).map(([k, v]) => [k, Math.round(v)])), tekort: c.tekort || [], leveranciers: Object.fromEntries((c.tekort || []).concat(['uranium']).map(x => [x, [...(TD.bronnen(G, x) || [])].filter(k => bestaat(G, k) && k !== iso).sort((p, q) => rel(G, iso, q) - rel(G, iso, p)).slice(0, 4)])), uranium: heeftStof(G, iso, 'uranium'), atoom: c.atoom ? { fase: c.atoom.fase, van: ATOOM.length, naam: ATOOM[c.atoom.fase][0] } : null, codes: c.codes || null,
      casus: Object.entries(c.casus).map(([k, m]) => ({ op: k, m, klaar: m <= G.maand, sinds: c.casusm?.[k] ?? m - 3 })), netten: Object.entries(c.net).filter(([, x]) => x.n).map(([k, x]) => ({ land: k, n: x.n, t: NET[x.n] })), ...require('./verhaal').zicht(G, ik), ...require('./karakters').zicht(G, ik), ...require('./instellingen').zicht(G, ik), ...require('./raden').zicht(G, ik), ...require('./huis').zicht(G, ik), ...require('./post').zicht(G, ik), veroverd: GB.veroverd(G, iso), verloren_: GB.echte(iso).filter(p => G.prov[p]),
      bevelen: ik.bevelen.map(b => ({ ...b, tekst: beschrijf(b) })), max: G.regels.bevelen || MAX_BEVELEN, klaar: ik.klaar, verslag: ik.verslag.slice(-40), dossier: ik.dossier, leest: !!ik.leest, doel: { t: DOELEN[ik.doel].t, b: typeof DOELEN[ik.doel].b === 'function' ? DOELEN[ik.doel].b(doelN(G, ik.doel)) : DOELEN[ik.doel].b, v: voortgang(G, ik), af: ik.behaald }, gesprek: ik.gesprek, verkiezing: c.ideo !== 'democratie' ? null : ik.stats.verkiezing,
      voorstellen: G.voorstellen.filter(v => v.naar === iso), uit: G.voorstellen.filter(v => v.van === iso),
      spionage: Object.values(G.spelers).filter(s => s.land && s.land !== iso && net(G, iso, s.land) >= 3).map(s => ({ land: s.land, bevelen: s.bevelen.map(beschrijf) })) } : null,
    verloren: ik && !iso ? ik.verloren || null : null,
  };
}

module.exports = { vrijeNaam, valRegering, litteken, ww, GB, ruimOp, zetTijdperk, factieVan, tekorten, heeftStof, heeftAanleiding, atoomTik, startAtoom, net, betraptOp, geheimVondst, schuifIdeo, wisselIdeo, nieuwDoel, band, zoekLijst, bevrijd, kopieer, biedAan, verklaarOorlog, KEN, EFFNU, EIND, IDEO, T, TD, metTijd: TD.metTijd, vazallen, bezittingen, rnd, sl, schuifBegroting, bankActie, startProject, nieuwSpel, neemLand, valideer, voerUit, beschrijf, vecht, economie, bankBeslist, regelReactie, regelBriefing, pasBriefingToe, pasEffectToe, eigenzinnig, beantwoord, zicht, score, invloed, voortgang, maakMinister, maakBank,
  rel, relErbij, bond, bestaat, macht, buren, inOorlog, oorlogTussen, kant, spelerVan, verslag, meld, onthoud, datum, naam, het, Het, geld, getal, zoekLand, klem, kans, kies, id, zoekIndex, POSTEN, KARAKTERS, SABOTAGE, DOELEN, MAX_BEVELEN, netjesEffect };

GB.met(module.exports);
