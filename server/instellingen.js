// Elke staatsvorm heeft een eigen instelling: een parlement, een volkscongres, een grote raad, een kroonraad of een krijgsraad.
// Er zijn twaalf zetels. Om de zes maanden wordt de helft opnieuw verdeeld, en daar kan ook een karakter van een ander land tussen zitten.
// In het beeld van de leider staat nooit wie bij wie hoort: elke zetel ziet er precies hetzelfde uit.
const E = require('./engine'); const { naamPool } = require('./data'); const { klem, kans, kies, id, naam, het, Het, verslag, meld, bestaat, spelerVan, rnd } = E;
const ZETELS = 12, TERMIJN = 6;
const INST = {
  democratie: { naam: 'Parlement', lid: 'volksvertegenwoordiger', hoe: 'De kiezer beslist. Een sterke toespraak en bekendheid wegen het zwaarst.', keuze: 'verkiezingen', pop: .75, kunde: .15, rede: 'Schrijf een toespraak voor de kiezer', vrees: 0, val: null },
  communisme: { naam: 'Volkscongres', lid: 'congreslid', hoe: 'De partijafdelingen kiezen de afgevaardigden. Vakmanschap en de juiste woorden tellen.', keuze: 'partijverkiezingen', pop: .35, kunde: .55, rede: 'Schrijf een rede voor de partijafdeling', vrees: 14, val: 'Het congres stemt met opgestoken hand tegen je lijn. Je kabinet wordt vervangen.' },
  fascisme: { naam: 'Grote Raad', lid: 'raadslid', hoe: 'De raad vult zijn eigen lege stoelen, bij handgeklap. Wie indruk maakt, blijft zitten.', keuze: 'stemming bij handgeklap', pop: .5, kunde: .4, rede: 'Schrijf een rede die de raad doet opstaan', vrees: 18, val: 'De Grote Raad keert zich om middernacht tegen je. Je kabinet overleeft de zitting niet.' },
  monarchie: { naam: 'Kroonraad', lid: 'kroonraadslid', hoe: 'De adel en de grote families kiezen wie aanschuift. Manieren en connecties tellen.', keuze: 'keuze door de adel', pop: .3, kunde: .6, rede: 'Schrijf een brief aan de grote families', vrees: 8, val: 'De Kroonraad vraagt beleefd en eensgezind om nieuwe ministers. Je kan niet weigeren.' },
  junta: { naam: 'Krijgsraad', lid: 'lid van de krijgsraad', hoe: 'De officieren stemmen onder elkaar. Kunde weegt zwaar, en iemand die Defensie kent heeft een streepje voor.', keuze: 'stemming onder officieren', pop: .2, kunde: .7, rede: 'Schrijf een korte toespraak voor de officieren', vrees: 14, val: 'Drie kolonels staan voor je bureau, met een lijst van nieuwe ministers.' },
};
const van = c => INST[c.ideo]; const vanWie = k => k.van || k.echt || null;
const lokaal = l => { const [v, a] = naamPool(l); return `${kies(v)} ${kies(a)}`; };
const fractie = c => { let t = Math.random() * 100; for (const k in c.aanhang) { t -= c.aanhang[k]; if (t <= 0) return k; } return c.ideo; };
const zetel = (G, l) => { const c = G.landen[l], f = fractie(c); return { n: lokaal(l), g: Math.floor(Math.random() * 1e6), f, tr: Math.round(klem((f === c.ideo ? 62 : 38) + (c.steun - 50) * .3 + rnd(-10, 10), 5, 95)) }; };
function zorg(G, l) { const c = G.landen[l]; if (!c.inst) c.inst = { soort: c.ideo, volgende: G.maand + 3 + Math.floor(Math.random() * 3), stem: G.maand + 24, vz: 0, zetels: Array.from({ length: ZETELS }, () => zetel(G, l)), agenda: [], uit: [] }; const vz = c.inst.zetels.findIndex(z => z.f === c.ideo); if (vz > 0) c.inst.vz = vz; return c.inst; }
const karVan = (G, z) => z.k && G.karakters.find(k => k.id === z.k) || null;
function ontzetel(G, k) { const I = G.landen[k.land]?.inst; if (I) for (let i = 0; i < I.zetels.length; i++) if (I.zetels[i].k === k.id) I.zetels[i] = zetel(G, k.land); delete k.zetel; delete k.lijst; }
const plekVan = (G, k) => G.landen[k.land].inst?.zetels.findIndex(z => z.k === k.id) ?? -1;
const isVoorzitter = (G, k) => { const I = G.landen[k.land].inst; return !!k.zetel && I && I.zetels[I.vz]?.k === k.id; };

// ---------- kandidaat voor een zetel ----------
function opLijst(G, s, d) {
  const k = G.karakters.find(k => k.id === d.id && k.van === s.land); if (!k) return { fout: 'Dit karakter is er niet meer.' }; const c = G.landen[k.land], N = van(c), t = String(d.toespraak || '').trim().slice(0, 400);
  if (k.zetel) return { fout: `${k.naam} heeft al een zetel.` }; if (k.stand === 'minister') return { fout: 'Een minister kan niet tegelijk een zetel hebben.' }; if (k.stand !== 'vrij') return { fout: 'Er loopt al een andere kandidatuur.' }; if (k.lijst) return { fout: 'Deze naam staat al op de lijst.' };
  if (k.land !== s.land && G.maand - k.m < 4) return { fout: `${k.naam} is daar nog een vreemde. Na vier maanden kan het.` }; if (t.length < 15) return { fout: N.rede + '.' };
  const I = zorg(G, k.land); k.lijst = t; return { tekst: `${k.alias || k.naam} staat op de lijst voor ${lidw(N)}. De ${N.keuze} ${/kiezingen$/.test(N.keuze) ? 'zijn' : 'is'} aan het einde van ${E.datum(Math.max(G.maand, I.volgende - 1))}.` };
}
const lidw = N => (/Raad|raad/.test(N.naam) ? 'de ' : 'het ') + N.naam;
function verkies(G, l, punten) {
  const c = G.landen[l], I = zorg(G, l), N = van(c); I.volgende = G.maand + TERMIJN; const L = spelerVan(G, l);
  const kand = G.karakters.filter(k => k.land === l && k.lijst).sort(() => Math.random() - .5);
  const los = I.zetels.map((z, i) => i).sort((a, b) => (karVan(G, I.zetels[a])?.pop ?? 45 + Math.random() * 30) - (karVan(G, I.zetels[b])?.pop ?? 45 + Math.random() * 30) + rnd(-12, 12)).slice(0, ZETELS / 2);
  const nieuw = []; for (const i of los) {
    const oud = karVan(G, I.zetels[i]); let win = null;
    const k = kand.shift(); if (k) { const p = punten?.[k.id + ':z'], rede = p?.punten ?? klem(3 + k.lijst.length / 70 + rnd(-1, 1), 1, 7.5), sc = k.pop * N.pop + k.kunde * N.kunde + rede * 4.5 + (l === k.van ? 8 : 0) + (c.ideo === 'junta' && k.post === 'def' ? 9 : 0) + rnd(-9, 9), drempel = rnd(48, 72); if (sc > drempel) win = k; else { delete k.lijst; k.pop = klem(k.pop + 6, 5, 90); if (k.van) verslag(G, k.van, `${k.naam} haalt net geen zetel${l === k.van ? '' : ` in ${het(l)}`}. De naam is nu wel bekender.${p?.reactie ? ' ' + String(p.reactie).slice(0, 160) : ''}`, 'slecht'); } }
    if (oud) { if (!win && kans(.35 + oud.pop / 130)) continue; delete oud.zetel; if (oud.van) verslag(G, oud.van, `${oud.naam} verliest de zetel${l === oud.van ? '' : ` in ${het(l)}`}.`, 'slecht'); }
    if (win) { I.zetels[i] = { n: win.alias || win.naam, g: win.gezicht, f: fractie(c), tr: Math.round(klem(55 + rnd(-14, 14), 5, 95)), k: win.id }; win.zetel = true; delete win.lijst; win.pop = klem(win.pop + 8, 5, 92); nieuw.push(I.zetels[i].n); if (win.van) verslag(G, win.van, `${win.naam} is verkozen${l === win.van ? '' : ` in ${het(l)}`} en zit vanaf nu in ${lidw(N)}.${l === win.van ? '' : ' Niemand stelde vragen.'}`, 'goed'); } else { I.zetels[i] = zetel(G, l); nieuw.push(I.zetels[i].n); }
  }
  I.vz = I.zetels.map((z, i) => [i, (karVan(G, z)?.pop ?? rnd(30, 66)) + rnd(0, 14)]).sort((a, b) => b[1] - a[1])[0][0]; const vz = karVan(G, I.zetels[I.vz]); if (vz?.van) verslag(G, vz.van, `${vz.naam} wordt voorzitter van ${lidw(N)}${l === vz.van ? '' : ` in ${het(l)}`}. Die stem telt driedubbel.`, 'goed');
  if (L) { verslag(G, l, `${N.keuze[0].toUpperCase() + N.keuze.slice(1)} voor ${lidw(N)}. Nieuwe gezichten: ${nieuw.join(', ') || 'geen'}. ${I.zetels[I.vz].n} zit voor.`, 'info'); meld(G, `${N.naam} van ${naam(l)} vernieuwd`, `${I.zetels[I.vz].n} wordt voorzitter.`, 'politiek', [l], 2.2); }
}

// ---------- stemmen ----------
// Een karakter met een zetel stemt zoals zijn echte baas wil, en trekt wie bekend is ook anderen mee.
const kantVan = (G, k, item) => k.stem?.[item.id] || (vanWie(k) === null || vanWie(k) === k.land ? null : k.rol === 'helper' ? (item.t === 'motie' ? 'tegen' : 'voor') : item.t === 'motie' ? 'voor' : 'tegen');
// Pijnlijke wetten hebben een toespraak nodig, en wie elke maand een wet indient, put de zaal uit.
const PIJN = [[/(verhoog|hogere|meer|nieuwe).{0,20}belasting|bespaar|snoei|schrap|verlaag.{0,24}(zorg|onderwijs|pensioen|loon)/i, 9], [/dienstplicht|censuur|avondklok|geheime (dienst|politie)|noodtoestand|verbied|onteigen/i, 11], [/oorlog|aanval|leger|troepen|wapen/i, 6]]; const lastig = t => PIJN.reduce((x, [q, n]) => x + (q.test(t) ? n : 0), 0);
function stemming(G, l, item) {
  const c = G.landen[l], I = zorg(G, l), N = van(c); let trek = 0; const sfeer = rnd(-13, 13); for (const z of I.zetels) { const k = karVan(G, z), w = k && kantVan(G, k, item); if (w) trek += (w === 'voor' ? 1 : -1) * (k.pop + k.kunde) / 16; }
  const st = I.zetels.map((z, i) => { const k = karVan(G, z), w = k && kantVan(G, k, item); let x = item.t === 'motie' ? 44 - z.tr - N.vrees : item.van ? rnd(-14, 14) : z.tr - 48 + N.vrees * .4 - lastig(item.tekst) - (I.moe || 0) + sfeer; x += trek + (item.schuif?.[i] || 0) + rnd(-13, 13); return { n: z.n, w: w || (x > 0 ? 'voor' : 'tegen'), g: i === I.vz ? 3 : 1 }; });
  const voor = st.filter(x => x.w === 'voor').reduce((t, x) => t + x.g, 0), tegen = st.reduce((t, x) => t + x.g, 0) - voor, goed = voor > tegen; const u = { tekst: item.tekst, t: item.t, voor, tegen, goed, m: G.maand, st: st.map(({ n, w }) => ({ n, w })) }; I.uit = [u, ...I.uit].slice(0, 4);
  for (const z of I.zetels) { const k = karVan(G, z); if (k?.van && k.land !== k.van) { const w = kantVan(G, k, item); verslag(G, k.van, `${k.naam} stemde ${w} in ${lidw(N)} van ${het(l)}: “${item.tekst.slice(0, 120)}” Uitslag: ${goed ? 'aangenomen' : 'verworpen'}, ${voor} tegen ${tegen}.`, (w === 'voor') === goed ? 'goed' : 'slecht'); k.argwaan = klem((k.argwaan || 0) + .8, 0, 60); } if (k?.stem) delete k.stem[item.id]; }
  return u;
}
// De wetten die spelers deze maand indienden, worden gestemd voor er iets anders gebeurt.
function wetten(G) {
  for (const s of Object.values(G.spelers)) { if (!s.land) continue; for (const b of [...s.bevelen]) { if (!b.wet) continue; const N = van(G.landen[s.land]), I = zorg(G, s.land), u = stemming(G, s.land, { id: b.id, t: 'wet', tekst: b.tekst, schuif: I.schuif }); I.moe = Math.min(9, (I.moe || 0) + 6); const c = G.landen[s.land]; if (u.goed) { verslag(G, s.land, `${Het_(N)} keurt je wet goed, ${u.voor} tegen ${u.tegen}.`, 'goed'); c.steun = klem(c.steun + 1.5, 0, 100); c.stab = klem(c.stab + .5, 0, 100); } else { s.bevelen = s.bevelen.filter(x => x !== b); c.steun = klem(c.steun - 1, 0, 100); verslag(G, s.land, `${Het_(N)} verwerpt je wet “${b.tekst.slice(0, 90)}” met ${u.tegen} tegen ${u.voor}.`, 'slecht'); } } }
}
const Het_ = N => { const x = lidw(N); return x[0].toUpperCase() + x.slice(1); };
function motie(G, s, d) {
  const k = G.karakters.find(k => k.id === d.id && k.van === s.land); if (!k?.zetel) return { fout: 'Dit karakter heeft geen zetel.' }; if (!E.POSTEN[d.post]) return { fout: 'Kies een dienst.' }; if ((k.motierust ?? -1) > G.maand) return { fout: `Een nieuwe motie kan vanaf ${E.datum(k.motierust)}.` };
  const I = zorg(G, k.land), m = G.landen[k.land].ministers?.[d.post]; if (I.agenda.some(a => a.t === 'motie')) return { fout: 'Er ligt al een motie op tafel.' }; k.motierust = G.maand + 5; I.agenda.push({ id: id(), t: 'motie', post: d.post, door: k.alias || k.naam, tekst: `Motie van wantrouwen tegen ${m ? m.naam + ', ' : ''}minister van ${E.POSTEN[d.post]}` }); if (spelerVan(G, k.land) && k.land !== s.land) verslag(G, k.land, `${k.alias || k.naam} dient een motie van wantrouwen in tegen je minister van ${E.POSTEN[d.post]}. Er wordt gestemd aan het einde van de maand.`, 'voorstel'); k.argwaan = klem((k.argwaan || 0) + 2, 0, 60);
  return { tekst: 'De motie ligt op tafel. Aan het einde van de maand wordt er gestemd.' };
}
function stem(G, s, d) { const k = G.karakters.find(k => k.id === d.id && k.van === s.land); if (!k?.zetel || !['voor', 'tegen'].includes(d.stem)) return { fout: 'Dat kan nu niet.' }; (k.stem ??= {})[String(d.item).slice(0, 40)] = d.stem; return { tekst: `${k.naam} zal ${d.stem} stemmen.` }; }

// ---------- elke maand ----------
// In landen van de AI ligt er geregeld iets op tafel, zodra er een karakter van een speler in de zaal zit.
function aiWet(G, l) {
  const c = G.landen[l], B = E.buren(l).filter(k => bestaat(G, k)), vijand = [...B].sort((a, b) => E.rel(G, l, a) - E.rel(G, l, b))[0], vriend = [...B].sort((a, b) => E.rel(G, l, b) - E.rel(G, l, a))[0]; const w = [];
  if (vijand && E.rel(G, l, vijand) < 10) w.push({ tekst: `Leg sancties op aan ${het(vijand)}`, a: { t: 'sanctie', doel: vijand } }, { tekst: `Stuur troepen naar de grens met ${het(vijand)}`, a: { t: 'mobiliseer', doel: vijand, n: c.leger * .25 } }); if (vriend && E.rel(G, l, vriend) > -5) w.push({ tekst: `Sluit een handelsakkoord met ${het(vriend)}`, a: { t: 'handel', doel: vriend } });
  w.push({ tekst: 'Verhoog het budget voor het leger', e: { leger: 4, kas: -.4 } }, { tekst: 'Geef de geheime dienst meer bevoegdheden', e: { intel: 3, steun: -2 } }, { tekst: 'Investeer in havens en spoorwegen', e: { groei: .5, kas: -.4 } }); return { id: id(), van: l, t: 'wet', ...kies(w) };
}
function tik(G, W, punten) {
  for (const l in G.landen) {
    const c = G.landen[l], L = spelerVan(G, l), mensen = G.karakters.filter(k => k.land === l && (k.zetel || k.lijst)); if (!bestaat(G, l)) { delete c.inst; for (const k of mensen) { delete k.zetel; delete k.lijst; } continue; } if (!L && !mensen.length) { if (c.inst) delete c.inst; continue; }
    const I = zorg(G, l), N = van(c); delete I.schuif; delete I.gesproken; I.moe = Math.max(0, (I.moe || 0) - 3);
    if (I.soort !== c.ideo) { I.soort = c.ideo; I.volgende = Math.min(I.volgende, G.maand + 3); I.stem = G.maand + 24; for (const z of I.zetels) if (z.f !== c.ideo && kans(.5)) z.f = c.ideo; if (L) verslag(G, l, `Het gebouw aan het einde van de straat krijgt een nieuwe naam: ${N.naam}. Veel gezichten blijven.`, 'info'); }
    for (const z of I.zetels) z.tr = klem(z.tr + ((z.f === c.ideo ? 60 : 38) + (c.steun - 50) * .5 - z.tr) * .12 + rnd(-3, 3), 2, 98);
    for (const a of I.agenda.splice(0)) { const u = stemming(G, l, a);
      if (a.t === 'motie') { if (u.goed) { if (L) { const oud = c.ministers[a.post]; require('./verhaal').vervang(G, L, a.post); c.stab = klem(c.stab - 2, 0, 100); verslag(G, l, `De motie van ${a.door} is aangenomen, ${u.voor} tegen ${u.tegen}. ${oud.naam} moet weg, ${c.ministers[a.post].naam} neemt over.`, 'alarm'); } else { const h = c.hulp?.[a.post]; if (h) delete c.hulp[a.post]; c.stab = klem(c.stab - 4, 0, 100); } meld(G, `Minister valt in ${naam(l)}`, `${a.tekst}: aangenomen met ${u.voor} tegen ${u.tegen}.`, 'politiek', [l], 4); } else if (L) verslag(G, l, `De motie van ${a.door} is verworpen, ${u.tegen} tegen ${u.voor}.`, 'info'); }
      else if (u.goed) { if (a.a) { const x = E.valideer(G, l, a.a); if (!x.fout) E.voerUit(G, l, x, W); } if (a.e) E.pasEffectToe(G, l, a.e); meld(G, `${N.naam} van ${naam(l)} beslist`, `${a.tekst}. ${u.voor} voor, ${u.tegen} tegen.`, 'politiek', [l], 2.5); } }
    if (G.maand + 1 >= I.volgende) verkies(G, l, punten);
    if (!L && mensen.some(k => k.zetel) && kans(.55)) I.agenda.push(aiWet(G, l));
    if (L && c.ideo !== 'democratie' && G.maand + 1 >= (I.stem ?? G.maand + 24)) { I.stem = G.maand + 25; const v = vertrouwen(I); if (v < 36) { E.valRegering(G, L, 'instelling', `${N.val} De halve schatkist ging op aan het goedmaken.`); for (const z of I.zetels) z.tr = klem(z.tr + 18, 0, 95); } else { c.stab = klem(c.stab + 5, 0, 100); verslag(G, l, `${Het_(N)} bevestigt je leiderschap, met ${Math.round(v)}% vertrouwen.`, 'goed'); } }
  }
}
const vertrouwen = I => I.zetels.reduce((t, z) => t + z.tr, 0) / I.zetels.length;
const stemmingVan = z => z.tr > 60 ? 'trouw' : z.tr > 40 ? 'twijfelt' : 'tegen je';
function zicht(G, s) {
  const c = G.landen[s.land], I = c.inst, N = van(c); if (!I) return { inst: null }; const wet = s.bevelen.find(b => b.wet);
  return { inst: { naam: N.naam, het: lidw(N), lid: N.lid, hoe: N.hoe, keuze: N.keuze, volgende: I.volgende, stem: c.ideo === 'democratie' ? null : I.stem, vertrouwen: Math.round(vertrouwen(I)), vz: I.vz, gesproken: !!I.gesproken, wet: wet ? wet.tekst : null, agenda: I.agenda.map(a => a.tekst), uit: I.uit, zetels: I.zetels.map(z => { const k = karVan(G, z); return { n: z.n, g: z.g, f: z.f, st: stemmingVan(z), eigen: !!(k && k.van === s.land) }; }) } };
}
// Wat jouw karakter in die zaal te weten komt
function kaartje(G, k) {
  const c = G.landen[k.land], N = van(c), I = c.inst, L = k.land !== k.van && spelerVan(G, k.land); const items = !k.zetel || !I ? [] : [...I.agenda.map(a => ({ id: a.id, t: a.t, tekst: a.tekst })), ...(L || k.land === k.van ? (L || spelerVan(G, k.land)).bevelen.filter(b => b.wet).map(b => ({ id: b.id, t: 'wet', tekst: b.tekst })) : [])].map(a => ({ ...a, stem: kantVan(G, k, a) }));
  return { zetel: !!k.zetel, lijst: !!k.lijst, voorzitter: isVoorzitter(G, k), inst: { naam: N.naam, het: lidw(N), lid: N.lid, hoe: N.hoe, rede: N.rede, volgende: I ? I.volgende : null }, items, motierust: k.motierust ?? 0 };
}
module.exports = { INST, zorg, opLijst, verkies, stemming, wetten, motie, stem, tik, zicht, kaartje, ontzetel, vertrouwen, lidw, karVan };
