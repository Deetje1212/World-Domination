const path = require('path'), fs = require('fs'), http = require('http'), crypto = require('crypto'), zlib = require('zlib');
// .env inlezen als die er is (lokaal spelen); op Render staan de sleutels bij Environment.
try { for (const r of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) { const m = r.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); } } catch {}
const express = require('express'), { Server } = require('socket.io');
const E = require('./engine'), AI = require('./ai'), Beurt = require('./beurt'), V = require('./verhaal'), KR = require('./karakters'), { LANDEN } = require('./data');

const app = express(), server = http.createServer(app), io = new Server(server, { maxHttpBufferSize: 3e6, perMessageDeflate: { threshold: 2048 } });
app.disable('x-powered-by'); app.use(require('compression')());
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h', setHeaders: (r, p) => { if (/\.(html|js|css)$/.test(p)) r.setHeader('Cache-Control', 'no-cache'); } }));
const { TIJD, IDEO } = E.TD; const LANDJSON = JSON.stringify({ prov: Object.fromEntries(Object.entries(E.GB.PROV).map(([k, v]) => [k, [v.l, v.n, v.h ? 1 : 0, v.ov ? 1 : 0, v.w]])), tijden: Object.values(TIJD).map(t => ({ id: t.id, naam: t.naam, kort: t.kort, intro: t.intro })), ideo: IDEO, stof: E.TD.STOF, landen: LANDEN, posten: E.POSTEN, sabotage: E.SABOTAGE }); app.get('/landen.json', (q, r) => r.type('json').send(LANDJSON));
app.get('/gezond', (q, r) => r.send('ok'));
app.get('/status', (q, r) => r.json({ ai: AI.status(), spellen: spellen.size }));

// ---------- opslag ----------
const spellen = new Map(); const MAP = process.env.OPSLAG_MAP || path.join(__dirname, '..', 'opslag'); const MAX_SPELLEN = 30;
const ADMIN = process.env.ADMIN_WACHTWOORD || crypto.randomBytes(4).toString('hex');
const bronGeheim = process.env.OPSLAG_GEHEIM || process.env.ADMIN_WACHTWOORD || Object.entries(process.env).filter(([k]) => /^(GEMINI|GROQ)_/.test(k) && !/MODELS|URL/.test(k)).sort().map(x => x[1]).join('|'); const geheim = crypto.createHash('sha256').update(bronGeheim || crypto.randomBytes(32)).digest();
const pak = G => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', geheim, iv); const d = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(G))), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64'); };
const uitpak = s => { const b = Buffer.from(s, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', geheim, b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); return JSON.parse(zlib.gunzipSync(Buffer.concat([c.update(b.subarray(28)), c.final()]), { maxOutputLength: 2e7 })); };
function laadIn(G) { if (G.v !== 3) throw new Error('oude versie'); for (const s of Object.values(G.spelers)) s.online = false; if (G.fase === 'verwerken') G.fase = 'bezig'; G.deadline = null; spellen.set(G.code, G); return G; }
function bewaar(G) { try { fs.mkdirSync(MAP, { recursive: true }); fs.writeFile(path.join(MAP, G.code + '.sav'), pak(G), () => {}); } catch {} }
try { for (const f of fs.readdirSync(MAP)) if (f.endsWith('.sav') && f !== 'instellingen.sav' && Date.now() - fs.statSync(path.join(MAP, f)).mtimeMs < 14 * 864e5) try { laadIn(uitpak(fs.readFileSync(path.join(MAP, f), 'utf8'))); } catch {} } catch {}

let ingesteld = false; try { AI.invoer(uitpak(fs.readFileSync(path.join(MAP, 'instellingen.sav'), 'utf8'))); ingesteld = true; } catch {}
const bewaarInstellingen = () => { ingesteld = true; const b = pak(AI.uitvoer()); try { fs.mkdirSync(MAP, { recursive: true }); fs.writeFile(path.join(MAP, 'instellingen.sav'), b, () => {}); } catch {} return b; };
AI.zoekLokaal();

// ---------- hulpjes ----------
const nieuweCode = () => { let c; do c = Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[crypto.randomInt(31)]).join(''); while (spellen.has(c)); return c; };
const kamer = (G, pid) => `${G.code}:${pid}`;
const stuur = (G, pid) => io.to(kamer(G, pid)).emit('staat', E.metTijd(G, () => E.zicht(G, pid)));
const stuurAlle = G => { for (const p in G.spelers) if (G.spelers[p].online) stuur(G, p); };
const stuurBackup = G => io.to(G.code).emit('backup', { code: G.code, maand: G.maand, stempel: G.stempel, data: pak(G) });
const schoon = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const zetKlok = G => { G.deadline = G.regels.klok && G.fase === 'bezig' ? Date.now() + G.regels.klok * 60000 : null; };

async function draai(G) {
  if (G.fase !== 'bezig') return; G.fase = 'verwerken'; const terug = JSON.stringify(G); stuurAlle(G);
  let na = null; const t0 = Date.now(); try { na = await Beurt.verwerk(G, t => io.to(G.code).emit('voortgang', t), true); if (G.fase === 'verwerken') G.fase = 'bezig'; }
  catch (e) { console.error('beurt mislukt', e); const oud = JSON.parse(terug); for (const p in oud.spelers) oud.spelers[p].online = G.spelers[p]?.online; for (const k of Object.keys(G)) delete G[k]; Object.assign(G, oud); G.fase = 'bezig'; for (const s of Object.values(G.spelers)) s.klaar = false; io.to(G.code).emit('melding', { soort: 'slecht', tekst: 'De maand kon niet afgerond worden. Probeer het opnieuw.' }); }
  zetKlok(G); G.gebruikt = Date.now(); bewaar(G); stuurAlle(G); io.to(G.code).emit('nieuwemaand', G.maand); stuurBackup(G); AI.meet(Date.now() - t0);
  if (na) { const m = G.maand; na(() => { if (G.maand === m && spellen.get(G.code) === G && G.fase !== 'verwerken') stuurAlle(G); }).then(() => { if (G.maand === m && spellen.get(G.code) === G) { bewaar(G); stuurBackup(G); } }).catch(e => { console.error('afwerking', e); for (const s of Object.values(G.spelers)) s.leest = false; if (G.krant) G.krant.laadt = false; stuurAlle(G); }); }
}
function kijkKlaar(G) { const mee = Object.values(G.spelers).filter(s => s.land && s.online); if (G.fase === 'bezig' && mee.length && mee.every(s => s.klaar)) draai(G); }
setInterval(() => { for (const [c, G] of spellen) { if (G.fase === 'bezig' && G.deadline && Date.now() > G.deadline && Object.values(G.spelers).some(s => s.online)) draai(G); if (!Object.values(G.spelers).some(s => s.online) && Date.now() - (G.gebruikt || 0) > 6 * 36e5) spellen.delete(c); } }, 2000).unref?.();

let adminMis = 0, adminSlot = 0;
// ---------- verbindingen ----------
io.on('connection', sok => {
  let G = null, pid = null, tikken = 0; const teller = setInterval(() => { tikken = 0; }, 5000);
  const ik = () => G && G.spelers[pid]; const fout = (cb, t) => typeof cb === 'function' ? cb({ fout: t }) : sok.emit('melding', { soort: 'slecht', tekst: t });
  const op = (n, f) => sok.on(n, (d, cb) => { if (typeof d === 'function') { cb = d; d = {}; } if (++tikken > 60) return; if (G && spellen.get(G.code) !== G) G = spellen.get(G.code) || G; try { const r = E.metTijd(G, () => f(d || {}, cb)); if (r?.catch) r.catch(e => { console.error(n, e); fout(cb, 'Er ging iets mis.'); }); } catch (e) { console.error(n, e); fout(cb, 'Er ging iets mis.'); } });
  // Acties die enkel mogen als de maand loopt en je een land hebt
  const spel = (n, f) => op(n, (d, cb) => { if (!ik()?.land) return fout(cb, 'Kies eerst een land.'); if (G.fase !== 'bezig') return fout(cb, 'De maand wordt net afgerond, wacht even.'); return f(d, cb, ik(), G.landen[ik().land]); });
  const verbind = (g, p, cb) => { G = g; pid = p; sok.join(G.code); sok.join(kamer(G, pid)); G.spelers[pid].online = true; G.gebruikt = Date.now(); cb({ code: G.code, pid, token: G.spelers[pid].token }); stuurAlle(G); };
  const toegang = d => !process.env.TOEGANGSCODE || d.toegang === process.env.TOEGANGSCODE;

  op('hallo', (d, cb) => { if (d.instellingen && !ingesteld) try { AI.invoer(uitpak(String(d.instellingen))); ingesteld = true; } catch {} cb({ toegang: !!process.env.TOEGANGSCODE, ai: AI.actief() }); });
  op('maak', (d, cb) => { if (G) return; if (!toegang(d)) return fout(cb, 'De toegangscode klopt niet.'); if (spellen.size >= MAX_SPELLEN) return fout(cb, 'Er lopen al te veel spellen op deze server.'); const g = E.nieuwSpel(nieuweCode()); const p = E.id(); g.host = p; g.spelers[p] = { naam: schoon(d.naam, 20) || 'Speler', token: crypto.randomUUID(), land: null, bevelen: [], verslag: [] }; spellen.set(g.code, g); verbind(g, p, cb); });
  op('mee', (d, cb) => {
    if (G) return; const g = spellen.get(String(d.code || '').toUpperCase().trim()); if (!g) return cb({ fout: 'Dit spel bestaat niet (meer).', weg: true });
    const oud = Object.entries(g.spelers).find(([, s]) => d.token && s.token === d.token); if (oud) return verbind(g, oud[0], cb);
    if (d.stil) return cb({ fout: 'Je zat niet in dit spel.' }); if (!toegang(d)) return fout(cb, 'De toegangscode klopt niet.'); if (Object.keys(g.spelers).length >= 12) return fout(cb, 'Dit spel zit vol.');
    const p = E.id(); g.spelers[p] = { naam: schoon(d.naam, 20) || 'Speler', token: crypto.randomUUID(), land: null, bevelen: [], verslag: [] }; verbind(g, p, cb); io.to(g.code).emit('melding', { soort: 'info', tekst: `${g.spelers[p].naam} komt erbij.` });
  });
  op('herstel', (d, cb) => { if (G) return; let g; try { g = uitpak(String(d.data)); } catch { return fout(cb, 'Deze back-up werkt niet op deze server.'); } const nu = spellen.get(g.code); if (nu && nu.fase !== 'lobby' && nu.maand >= g.maand) return cb({ ok: 1 }); if (!nu && spellen.size >= MAX_SPELLEN) return fout(cb, 'De server zit vol.'); if (nu && Object.values(nu.spelers).some(s => s.online)) return cb({ ok: 1 }); laadIn(g); g.gebruikt = Date.now(); zetKlok(g); cb({ ok: 1 }); });
  sok.on('disconnect', () => { clearInterval(teller); if (!G || !ik()) return; const n = io.sockets.adapter.rooms.get(kamer(G, pid)); if (n && n.size) return; ik().online = false; stuurAlle(G); kijkKlaar(G); });

  op('regels', d => { if (!G || (G.host !== pid && !admin) || G.fase === 'verwerken') return; if (TIJD[d.tijdperk] && G.fase === 'lobby' && d.tijdperk !== G.tijdperk) { E.zetTijdperk(G, d.tijdperk); for (const s of Object.values(G.spelers)) s.land = null; } if ('duur' in d && G.fase === 'lobby') G.regels.duur = [24, 48, 96, 0].includes(+d.duur) ? +d.duur : 48; if ('klok' in d) { G.regels.klok = [0, 2, 3, 5, 10].includes(+d.klok) ? +d.klok : 0; zetKlok(G); } stuurAlle(G); });
  op('land', (d, cb) => { const s = ik(); if (!s || G.fase === 'verwerken' || G.fase === 'klaar') return fout(cb, 'Dat kan nu niet.'); if (s.land && G.fase !== 'lobby') return fout(cb, 'Je hebt al een land.'); const iso = d.iso; if (!LANDEN[iso] || !E.bestaat(G, iso)) return fout(cb, 'Dit land is niet beschikbaar.'); if (E.spelerVan(G, iso)) return fout(cb, 'Dit land is al gekozen.');
    if (s.land) { delete G.landen[s.land].ministers; delete G.landen[s.land].bank; } E.neemLand(G, s, iso); stuurAlle(G); cb?.({ ok: 1 }); });
  op('start', (d, cb) => { if (!G || G.host !== pid || G.fase !== 'lobby') return; if (!ik().land) return fout(cb, 'Kies eerst zelf een land.'); G.fase = 'bezig'; for (const s of Object.values(G.spelers)) if (s.land) s.start.invloed = E.invloed(G, s.land); E.meld(G, 'Een nieuw tijdperk begint', 'Nieuwe leiders nemen hun intrek in hun kantoren. De wereld kijkt toe.', 'politiek', Object.values(G.spelers).map(s => s.land).filter(Boolean), 1.2); zetKlok(G); stuurAlle(G); stuurBackup(G); });

  spel('bevel', (d, cb, s) => { if (s.klaar) return fout(cb, 'Je hebt de maand al afgesloten.'); const kr = d.t === 'vrij' && d.kar && KR.zoek(G, s, d.kar); if (kr) { if (s.bevelen.some(b => b.kar === kr.id)) return fout(cb, `${kr.naam} heeft al een opdracht deze maand.`); if (s.bevelen.filter(b => b.kar).length >= 4) return fout(cb, 'Vier karakters per maand is het maximum.'); } else if (s.bevelen.filter(b => !b.kar).length >= (G.regels.bevelen || E.MAX_BEVELEN)) return fout(cb, `Je kan maar ${G.regels.bevelen || E.MAX_BEVELEN} bevelen per maand geven.`); const a = E.valideer(G, s.land, d); if (a.fout) return fout(cb, a.fout); if (a.tekst) a.tekst = schoon(a.tekst, 800); if (a.plek) a.plek = schoon(a.plek, 90); if (s.bevelen.some(b => b.t === a.t && b.t !== 'vrij' && b.doel === a.doel && b.soort === a.soort)) return fout(cb, 'Dat bevel hangt al op het bord.'); if (a.t === 'mobiliseer') { const bezet = s.bevelen.filter(b => b.t === 'mobiliseer').reduce((t, b) => t + b.n, 0); const vrij = G.landen[s.land].leger - Object.entries(G.troepen[s.land] || {}).reduce((t, [k, n]) => t + (k === a.doel ? 0 : n), 0) - bezet; if (a.n > vrij + 0.01) return fout(cb, 'Zoveel troepen heb je niet meer vrij.'); }
    a.id = E.id(); s.bevelen.push(a); if (a.t === 'vrij' && d.dossier && s.dossier && !s.dossier.wissel) { a.plek = `eigen oplossing voor dit dossier: ${s.dossier.titel}. ${s.dossier.tekst}`; s.dossier = null; } if (d.van && G.landen[s.land].ministers[d.van]) { const m = G.landen[s.land].ministers[d.van]; m.trouw = E.klem(m.trouw + 4, 0, 100); m.herinner.push('de leider volgde mijn advies'); if (s.advies[d.van]) s.advies[d.van].voorstel = null; } stuur(G, pid); cb?.({ ok: 1, tekst: E.beschrijf(a) }); });
  spel('bevelweg', (d, cb, s) => { if (s.klaar) return; s.bevelen = s.bevelen.filter(b => b.id !== d.id); stuur(G, pid); });
  spel('klaar', (d, cb, s) => { s.klaar = d.klaar !== false; stuurAlle(G); kijkKlaar(G); });
  spel('antwoord', (d, cb, s) => { const v = G.voorstellen.find(v => v.id === d.id); if (!v || v.naar !== s.land) return; E.beantwoord(G, v.id, !!d.ja); stuurAlle(G); });
  spel('dossier', (d, cb, s) => { const k = s.dossier?.keuzes[d.nr]; if (!k) return; const wis = s.dossier.wissel; if (wis) { if (+d.nr === 0) E.wisselIdeo(G, s.land, wis, true); else E.schuifIdeo(G, s.land, G.landen[s.land].ideo, +d.nr === 1 ? 16 : 6); } const e = E.pasEffectToe(G, s.land, k.effect); E.verslag(G, s.land, `${s.dossier.titel}: ${k.uitkomst || k.label}`, 'info'); s.dossier = null; stuur(G, pid); cb?.({ tekst: k.uitkomst, effect: e }); });
  spel('ontsla', (d, cb, s, c) => { const m = c.ministers[d.post]; if (!m) return; if (s.ontslagen === G.maand) return fout(cb, 'Eén ontslag per maand is genoeg opschudding.'); s.ontslagen = G.maand; const nieuw = V.vervang(G, s, d.post); c.stab = E.klem(c.stab - 2, 0, 100); for (const p in c.ministers) if (p !== d.post) c.ministers[p].trouw = E.klem(c.ministers[p].trouw - 3, 0, 100); E.meld(G, `Kabinetswissel in ${E.naam(s.land)}`, `${m.naam} vertrekt, ${nieuw.naam} neemt ${E.POSTEN[d.post]} over.`, 'politiek', [s.land], 1); stuur(G, pid); cb?.({ tekst: `${nieuw.naam} neemt over. ${nieuw.naam.split(' ')[0]} ${E.KARAKTERS[nieuw.karakter]}.` }); });
  spel('praat', async (d, cb, s) => { const wie = d.wie, tekst = schoon(d.tekst, 300); if (!tekst || !(E.POSTEN[wie] || wie === 'bank')) return; if (s.gesprek <= 0) return fout(cb, 'Je agenda zit vol. Volgende maand kan je weer praten.'); if (s.bezet) return fout(cb, 'Eén gesprek tegelijk.'); s.gesprek--; s.bezet = true; try { const h = (Array.isArray(d.eerder) ? d.eerder : []).slice(-6).map(x => ({ ik: !!x?.ik, tekst: schoon(x?.tekst, 300) })); const r = await Beurt.gesprek(G, s, wie, tekst, h); cb(r ? { ...r, voorstelTekst: r.voorstel ? E.beschrijf(r.voorstel) : null } : { fout: 'Geen antwoord.' }); } finally { s.bezet = false; stuur(G, pid); } });
  const stap = (n, f) => spel(n, (d, cb, s) => { const r = f(d, s) || {}; cb?.(r); stuurAlle(G); });
  stap('koers', (d, s) => V.koers(G, s, d)); stap('doorzoek', (d, s) => V.doorzoek(G, s, d.post)); stap('beschuldig', (d, s) => V.beschuldig(G, s, d.post));
  stap('geheim', (d, s) => V.geheim(G, s, { ...d, eis: schoon(d.eis, 200) })); stap('eis', (d, s) => V.eisAntwoord(G, s, d)); stap('verdrag', (d, s) => V.verdrag(G, s, { naar: d.naar, tekst: schoon(d.tekst, 400) })); stap('teken', (d, s) => V.tekenVerdrag(G, s, d)); stap('raad', (d, s) => V.raad(G, s, { ...d, tekst: schoon(d.tekst, 300) }));
  stap('karmaak', (d, s) => KR.maak(G, s, { ...d, naam: schoon(d.naam, 40), wie: schoon(d.wie, 300), alias: schoon(d.alias, 40), dekking: schoon(d.dekking, 200) })); stap('karadvies', (d, s) => KR.advies(G, s, { id: d.id, tekst: schoon(d.tekst, 320) })); stap('karhouding', (d, s) => KR.instructie(G, s, { id: d.id, tekst: schoon(d.tekst, 240) })); stap('kardraag', (d, s) => KR.voordragen(G, s, { id: d.id, toespraak: schoon(d.toespraak, 400) })); stap('karbeslis', (d, s) => KR.beslis(G, s, d)); stap('karweg', (d, s) => KR.terug(G, s, d));
  const metAI = (n, f) => spel(n, async (d, cb, s) => { if (s.bezet) return fout(cb, 'Eén gesprek tegelijk.'); s.bezet = true; try { cb(await f(d, s)); } finally { s.bezet = false; stuurAlle(G); } });
  metAI('gast', (d, s) => { const t = schoon(d.tekst, 300); return t ? Beurt.gast(G, s, t) : { fout: 'Zeg iets.' }; }); metAI('pers', (d, s) => Beurt.pers(G, s, (Array.isArray(d.antwoorden) ? d.antwoorden : []).slice(0, 3).map(a => schoon(a, 400))));
  op('boek', async (d, cb) => { if (!ik() || G.fase !== 'klaar') return fout(cb, 'Het boek wordt pas na het spel geschreven.'); const g = G; if (!g.boek) { g.boekBezig ??= Beurt.boek(g); g.boek = await g.boekBezig; delete g.boekBezig; bewaar(g); } cb(g.boek); });

  // ---------- beheer, achter een wachtwoord ----------
  let admin = false; const beheerBeeld = async () => ({ ai: AI.beheer(), modellen: await AI.ollamaModellen(), brugIk: AI.heeftBrug()?.sok === sok.id, spel: G && { code: G.code, fase: G.fase, regels: G.regels, spelers: Object.entries(G.spelers).map(([k, s]) => ({ id: k, naam: s.naam, land: s.land, online: s.online, host: G.host === k })) }, spellen: [...spellen.values()].map(g => ({ code: g.code, maand: g.maand, spelers: Object.keys(g.spelers).length })), instellingen: pak(AI.uitvoer()) });
  op('admin', async (d, cb) => { if (Date.now() < adminSlot) return fout(cb, 'Te veel pogingen. Wacht een paar minuten.'); const a = crypto.createHash('sha256').update(String(d.wachtwoord || '')).digest(), b = crypto.createHash('sha256').update(ADMIN).digest(); if (!crypto.timingSafeEqual(a, b)) { if (++adminMis >= 8) { adminSlot = Date.now() + 5 * 60000; adminMis = 0; } return fout(cb, 'Dat wachtwoord klopt niet.'); } adminMis = 0; admin = true; cb(await beheerBeeld()); });
  op('beheer', async (d, cb) => {
    if (!admin) return fout(cb, 'Log eerst in.'); let tekst = null; if (d.ai) { const f = AI.pasAan(d.ai); if (f) return fout(cb, f); bewaarInstellingen(); } if (d.proef) { const r = await AI.proef(); if (r.fout) return cb({ ...(await beheerBeeld()), melding: r.fout, mis: 1 }); tekst = r.tekst; }
    if (d.brug === false && AI.heeftBrug()?.sok === sok.id) AI.zetBrug(null);
    if (d.regels && G && G.fase !== 'verwerken') { const q = d.regels; if ('klok' in q) { G.regels.klok = E.klem(q.klok, 0, 30); zetKlok(G); } if ('duur' in q) { const n = Math.round(E.klem(q.duur, 0, 240)); G.regels.duur = n && n <= G.maand ? G.maand + 1 : n; } if ('bevelen' in q) G.regels.bevelen = Math.round(E.klem(q.bevelen, 1, 8)); if ('gesprekken' in q) G.regels.gesprekken = Math.round(E.klem(q.gesprekken, 2, 20)); if ('crisis' in q) G.regels.crisis = !!q.crisis; if ('agressie' in q) G.regels.agressie = E.klem(q.agressie, 0, 2); stuurAlle(G); }
    if (d.forceer && G?.fase === 'bezig') { draai(G); tekst = 'De maand wordt afgesloten.'; } if (d.gastheer && G?.spelers[d.gastheer]) { G.host = d.gastheer; stuurAlle(G); }
    if (d.schop && G?.spelers[d.schop] && d.schop !== pid && G.fase !== 'verwerken') { const l = G.spelers[d.schop].land; io.to(kamer(G, d.schop)).emit('eruit'); io.in(kamer(G, d.schop)).disconnectSockets(); delete G.spelers[d.schop]; if (l) { delete G.landen[l].ministers; delete G.landen[l].bank; } if (G.host === d.schop) G.host = pid; stuurAlle(G); tekst = 'Speler verwijderd. De AI neemt het land over.'; }
    cb({ ...(await beheerBeeld()), melding: tekst });
  });
  // De browser van de beheerder geeft vragen door aan Ollama op zijn eigen pc.
  op('brug', async (d, cb) => { if (!admin) return fout(cb, 'Log eerst in.'); const m = (Array.isArray(d.modellen) ? d.modellen : []).map(x => String(x).slice(0, 80)).slice(0, 60); if (!m.length) return fout(cb, 'Ollama heeft nog geen model. Download er eerst een.'); AI.zetBrug({ sok: sok.id, modellen: m, vraag: async (body, ms) => { const r = await sok.timeout(ms).emitWithAck('ollama', body); if (r?.fout) throw new Error(r.fout); return r?.tekst; } }); if (d.model) AI.pasAan({ ollamaModel: d.model }); if (AI.stand() === 'cloud') AI.pasAan({ modus: 'mix' }); bewaarInstellingen(); cb(await beheerBeeld()); });
  sok.on('disconnect', () => { if (AI.heeftBrug()?.sok === sok.id) AI.zetBrug(null); });

  op('chat', d => { const s = ik(); const tekst = schoon(d.tekst, 300); if (!s || !tekst) return; const b = { van: pid, naam: s.naam, land: s.land, tekst, naar: d.naar && G.spelers[d.naar] ? d.naar : null, t: Date.now() }; if (b.naar) { io.to(kamer(G, b.naar)).to(kamer(G, pid)).emit('chat', b); } else io.to(G.code).emit('chat', b); });
});

const POORT = process.env.PORT || 3000;
server.listen(POORT, () => { const a = AI.status(); console.log(`Wereldmacht draait op http://localhost:${POORT}  (${a.sleutels} AI-sleutel${a.sleutels === 1 ? '' : 's'})`); if (!process.env.ADMIN_WACHTWOORD) console.log(`Beheerwachtwoord voor deze keer: ${ADMIN}  (kies er zelf een met ADMIN_WACHTWOORD)`); });
module.exports = { server, spellen };
