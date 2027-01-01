// Het gebouw zelf: wat je er van buiten aan ziet, staatsbezoeken, en rondlopen in het kapitool van een ander.
const E = require('./engine'), V = require('./verhaal'), I = require('./instellingen'), P = require('./post'); const { klem, kans, kies, id, naam, het, Het, verslag, meld, bestaat, spelerVan } = E;

// ---------- gevolgen aan het gebouw ----------
// Elke regel hieronder is iets wat je echt ziet, met de reden erbij.
function aanzien(G, l) {
  const c = G.landen[l], u = [], z = (id_, tekst, n = 1) => u.push({ id: id_, n, tekst }); const recent = (k, m = 4) => c.litteken?.[k] !== undefined && G.maand - c.litteken[k] < m;
  const w = E.inOorlog(G, l), H = G.pacten.filter(p => p.a === l || p.b === l), handel = H.filter(p => p.t === 'handel').length, vr = [...new Set([...H.filter(p => p.t === 'alliantie').map(p => p.a === l ? p.b : p.a), ...(E.factieVan(G, l)?.leden || []).filter(x => x !== l)])].slice(0, 4), verlies = E.GB.verlies(G, l), sanc = G.sancties.filter(s => s.op === l).length;
  if (w.length) z('oorlog', 'Zandzakken voor de deur en zoeklichten op het dak: je land is in oorlog.');
  if (recent('bom') || verlies > .12) z('schade', verlies > .12 ? 'Granaatinslagen in de gevel: de vijand staat in je land.' : 'Een zwartgeblakerd gat in de gevel: je land werd getroffen door sabotage.', verlies > .3 ? 2 : 1);
  if (recent('atoom', 24)) z('as', 'Er valt as uit een rode lucht, sinds de bom.');
  if (c.steun < 48) z('betoging', c.steun < 34 ? 'Barricades en vuurtonnen: het volk is woedend.' : 'Betogers aan de poort: je steun is laag.', c.steun < 34 ? 2 : 1); if (c.steun > 68) z('feest', 'Vlaggetjes en bloemen aan de poort: het volk houdt van je.');
  if (c.stab < 28) z('tank', 'Een tank voor je eigen deur: het leger vertrouwt je niet meer. Er dreigt een staatsgreep.');
  if (c.kas < c.bbp * .002) z('stroom', 'Lampen vallen uit: de schatkist is leeg.'); else if (c.kas > c.bbp * .045) z('goud', 'Een verlichte koepel en een fontein: de schatkist zit vol.');
  if (c.infl > 7 || (c.bud.sociaal < c.bud0.sociaal - 2)) z('rij', c.infl > 7 ? 'Een rij voor de bakker: brood is te duur.' : 'Een rij voor de soepkeuken: je bespaarde op zorg en onderwijs.');
  if ((c.projecten || []).length) z('kraan', `Een bouwkraan achter het gebouw: ${c.projecten.map(p => p.naam).slice(0, 2).join(' en ')} ${c.projecten.length > 1 ? 'zijn' : 'is'} in uitvoering.`, Math.min(2, c.projecten.length));
  if (c.af) z('beeld', `${c.af > 1 ? 'Standbeelden' : 'Een standbeeld'} op het plein: je hebt ${c.af} ${c.af > 1 ? 'grote projecten' : 'groot project'} voltooid.`, Math.min(3, c.af)); if (c.uitvindingen?.length) z('antenne', 'Vreemde antennes op het dak: je uitvinders zijn trots.', Math.min(3, c.uitvindingen.length));
  if (handel) z('kraam', `Marktkramen in de straat: je hebt ${handel} ${handel > 1 ? 'handelsakkoorden' : 'handelsakkoord'}.`, Math.min(3, handel)); if (sanc) z('dicht', `Dichtgetimmerde etalages: ${sanc} ${sanc > 1 ? 'landen leggen' : 'land legt'} je sancties op.`);
  if (vr.length) { z('vlaggen', `Vlaggen van je bondgenoten langs de straat: ${vr.map(naam).join(', ')}.`); u[u.length - 1].wie = vr; }
  if (c.contra > 10) z('camera', 'Extra wachters met honden: je verscherpte de beveiliging.'); if (c.atoom || c.kern) z('straling', c.kern ? 'Een gele waarschuwing op de kelder: je hebt kernwapens.' : 'Gele vaten aan de achterdeur: het atoomprogramma loopt.');
  if (E.GB.veroverd(G, l).length) z('trofee', 'Buitgemaakte kanonnen aan de ingang: je veroverde gebied.'); if (recent('val', 3)) z('dozen', 'Verhuisdozen op de stoep: je kabinet is net vervangen.'); if (w.some(x => x.dood > 60) || recent('rouw', 6)) z('kaarsen', 'Kaarsen tegen de muur, voor de gesneuvelden.');
  if (G.crisis && ['griep', 'pandemie', 'pool'].includes(G.crisis.soort)) z('masker', 'Iedereen draagt een masker: er heerst een ziekte.'); return u;
}
const litteken = (G, l, k) => { if (G.landen[l]) (G.landen[l].litteken ??= {})[k] = G.maand; };

// Wat een bezoeker of een infiltrant van het gebouw ziet
const PERS = ['bui', 'def', 'fin', 'bin', 'int'];
function beeld(G, l) {
  const c = G.landen[l], s = spelerVan(G, l), min = {}; let h = 0; for (const q of l) h = h * 31 + q.charCodeAt(0);
  for (const [i, p] of PERS.entries()) { const m = c.ministers?.[p], k = !m && c.hulp?.[p] && G.karakters.find(x => x.id === c.hulp[p].id); min[p] = m ? { naam: m.naam, gezicht: m.gezicht } : k ? { naam: k.alias || k.naam, gezicht: k.gezicht } : { naam: null, gezicht: (h * (i + 3) * 7919) % 1e6 }; }
  return { land: l, ideo: c.ideo, inst: I.INST[c.ideo].naam, steun: Math.round(c.steun), oorlog: E.inOorlog(G, l).length > 0, spanning: G.spanning, kas: Math.min(1, c.kas / c.bbp / .05), min, bank: { gezicht: c.bank?.gezicht ?? h % 1e6 }, ziet: aanzien(G, l), leider: s ? s.naam : null };
}

// ---------- staatsbezoeken ----------
const B = G => G.bezoeken ??= [];
function vraag(G, s, d) {
  const l = E.zoekLand(d.land) || d.land; if (!G.landen[l] || !bestaat(G, l) || l === s.land) return { fout: 'Daar kan je niet heen.' }; if (!['kom', 'mag'].includes(d.soort)) return { fout: 'Onbekend.' }; if (E.oorlogTussen(G, s.land, l)) return { fout: 'Jullie zijn in oorlog. Sluit eerst vrede.' };
  const T = spelerVan(G, l); if (T) { if (B(G).some(b => b.van === s.land && b.naar === l && b.soort === d.soort)) return { fout: 'Die vraag ligt daar al.' }; G.bezoeken.push({ id: id(), van: s.land, naar: l, soort: d.soort, m: G.maand }); verslag(G, l, d.soort === 'kom' ? `${Het(s.land)} ${E.ww(s.land, 'nodigt', 'nodigen')} je uit in het kapitool.` : `De leider van ${het(s.land)} vraagt om op bezoek te mogen komen.`, 'voorstel'); return { tekst: 'De vraag is bezorgd. Je krijgt een bericht zodra er antwoord is.' }; }
  if (s.bezoekm === G.maand) return { fout: 'Eén bezoek met een AI-land per maand. Je agenda is vol.' }; const r = E.rel(G, s.land, l); s.bezoekm = G.maand;
  if (!kans(klem(.62 + r / 90, .05, .97))) return { tekst: `${Het(l)} ${E.ww(l, 'antwoordt', 'antwoorden')} beleefd dat het nu niet past.` };
  if (d.soort === 'kom') { if (s.gast) return { fout: 'Er zit al een bezoeker in je inkomhal. Ontvang die eerst.' }; s.gast = { id: id(), naam: `De leider van ${naam(l)}`, rol: 'regeringsleider', land: l, wil: 'weten of jouw land te vertrouwen is, en iets tastbaars mee naar huis nemen', gezicht: Math.floor(Math.random() * 1e6), gesprek: [{ tekst: 'Een mooi gebouw. Bij ons lekt het dak. Laten we het hebben over wat onze landen voor elkaar kunnen doen.' }], beurten: 0, m: G.maand + 1 }; return { tekst: `De leider van ${het(l)} staat in je inkomhal.` }; }
  vertrek(G, s, l); return { tekst: `Je bent welkom in ${het(l)}. De trein staat klaar.`, land: l };
}
function vertrek(G, s, l) { s.opbezoek = { land: l, tot: G.maand + 1, beurten: 0, log: [] }; E.relErbij(G, s.land, l, 4); if (s.bezoekn !== G.maand) { s.bezoekn = G.maand; meld(G, `Staatsbezoek aan ${naam(l)}`, `De leider van ${het(s.land)} wordt ontvangen in het kapitool.`, 'diplomatie', [s.land, l], 2.5); } }
function antwoord(G, s, d) {
  const b = B(G).find(b => b.id === d.id && b.naar === s.land); if (!b) return { fout: 'Deze uitnodiging is verlopen.' }; G.bezoeken = G.bezoeken.filter(x => x !== b); const A = spelerVan(G, b.van); if (!A) return {};
  if (!d.ja) { verslag(G, b.van, `${Het(s.land)} ${E.ww(s.land, 'houdt', 'houden')} de deur dicht. Geen bezoek.`, 'slecht'); return { tekst: 'Je bedankt vriendelijk.' }; }
  const reiziger = b.soort === 'kom' ? s : A, gastheer = b.soort === 'kom' ? A : s; vertrek(G, reiziger, gastheer.land); verslag(G, b.van, b.soort === 'kom' ? `De leider van ${het(s.land)} aanvaardt je uitnodiging en komt eraan.` : `Je bent welkom in ${het(s.land)}. Vertrek vanuit je inkomhal.`, 'goed'); return { tekst: b.soort === 'kom' ? 'De trein staat klaar.' : 'De rode loper ligt klaar.', land: b.soort === 'kom' ? gastheer.land : null };
}
const naarHuis = (G, s) => { s.opbezoek = null; return { tekst: 'Je bent weer thuis.' }; };
function tik(G) { G.bezoeken = B(G).filter(b => G.maand - b.m < 1); for (const s of Object.values(G.spelers)) if (s.opbezoek && (s.opbezoek.tot <= G.maand || !bestaat(G, s.opbezoek.land))) s.opbezoek = null; }

// ---------- luisteren en papieren controleren ----------
const mag = (G, k, l) => k && k.land === l && G.maand - k.m >= 3;
// Eén waar feit over een land, per kamer. Een dubbelspion levert een leugen die er net zo uitziet.
function feit(G, s, l, kamer, vals) {
  const c = G.landen[l], L = spelerVan(G, l), leugen = vals ? kies([.35, .5, 1.9]) : 1, f = (x, n = 1) => (+x * leugen).toLocaleString('nl-BE', { maximumFractionDigits: n }), plannen = Object.entries(c.casus).map(([q, m]) => `${het(q)} (klaar in ${E.datum(m)})`), rel = Object.keys(G.landen).filter(q => q !== l && bestaat(G, q)).sort((a, b) => E.rel(G, l, a) - E.rel(G, l, b)), bv = L ? L.bevelen.map(E.beschrijf) : [];
  if (vals && kamer === 'def') plannen.splice(0, 9, ...(plannen.length ? [] : [het(s.land) + ' (klaar in ' + E.datum(G.maand + 2) + ')'])); if (vals) { rel.reverse(); bv.length = 0; }
  return { def: `Er zijn ${f(c.leger)} duizend soldaten. ${plannen.length ? `Er ligt een aanvalsplan tegen ${plannen.join(' en ')}.` : 'Er ligt geen enkel aanvalsplan klaar.'}`, bui: `Ze vrezen ${rel.slice(0, 2).map(het).join(' en ')}, en rekenen op ${rel.slice(-2).map(het).join(' en ')}. Over ons land: ${E.rel(G, l, s.land) > 15 ? 'warme woorden' : E.rel(G, l, s.land) < -15 ? 'gevloek' : 'schouderophalen'}.`, fin: `De schatkist bevat ${E.geld(c.kas * leugen)}, de schuld is ${f(c.schuld / c.bbp * 100, 0)}% van het bbp.`, bank: `De rente staat op ${f(c.rente)}% en de prijzen stijgen met ${f(c.infl)}%.`, bin: `De echte steun is ${f(c.steun, 0)}%, de stabiliteit ${f(c.stab, 0)}%. ${c.stab < 35 ? 'Ze zijn bang voor een staatsgreep.' : ''}`,
    int: Object.keys(c.net || {}).filter(q => c.net[q].n).length ? `Ze hebben agenten in ${Object.keys(c.net).filter(q => c.net[q].n).slice(0, 4).map(het).join(', ')}.` : 'Hun dienst heeft geen netten in het buitenland.', kabinet: bv.length ? `Op het bureau ligt een bevel: “${kies(bv).slice(0, 200)}”` : `Op het bureau: ${c.geh ? c.geh.slice(-160) : 'een leeg notitieboek en een half potlood'}.`, staat: `Het vertrouwen in de leider is ${f(I.vertrouwen(I.zorg(G, l)), 0)}%.` }[kamer] || (bv.length ? `Iemand laat een zin vallen: “${kies(bv).slice(0, 160)}”` : 'Veel gepraat over het weer, en over wie er morgen ontslagen wordt.');
}
function luister(G, s, d) {
  const k = G.karakters.find(k => k.id === d.id && k.van === s.land); if (!k || k.land === s.land) return { fout: 'Dat kan enkel in een ander land.' }; if (!mag(G, k, k.land)) return { fout: `${k.naam} kent daar nog niemand. Wacht tot ${E.datum(k.m + 3)}.` }; if (k.luisterm === G.maand) return { fout: 'Eén keer per maand luisteren is al gevaarlijk genoeg.' };
  k.luisterm = G.maand; const l = k.land, c = G.landen[l], L = spelerVan(G, l), kamer = String(d.kamer || ''), eigen = k.post === kamer; k.argwaan = klem((k.argwaan || 0) + (eigen ? 1.5 : 3), 0, 60); if (!kans(klem(.42 + (k.kunde - c.intel * .5 - c.contra * .5) / 130 + (eigen || k.stand === 'minister' ? .2 : 0), .12, .92))) { noteer(k, G, 'De deur was dikker dan verwacht. Niets gehoord.'); return { tekst: 'De deur was dikker dan verwacht. Niets gehoord.' }; }
  const w = feit(G, s, l, kamer); P.archief(G, s, l, w, k.alias || k.naam);
  noteer(k, G, w); s.stats.geheim++; k.kunde = Math.min(88, k.kunde + .5); return { tekst: w };
}
const noteer = (k, G, t) => { k.notities = [...(k.notities || []), { m: G.maand, t }].slice(-8); };
function papieren(G, s, k) { if (s.papierm === G.maand) return { fout: 'Eén controle per maand. Anders durft niemand nog te komen werken.' }; s.papierm = G.maand; if (k && k.rol === 'spion' && kans(klem(.12 + (k.argwaan || 0) / 55 - k.kunde / 500, .05, .75))) { k.argwaan = klem((k.argwaan || 0) + 9, 0, 60); if (s.mol) V.lekSpoor(G, s); return { tekst: 'De stempel is een week te jong. Je dienst houdt deze persoon vanaf nu in het oog.', raak: 1 }; } if (k) k.argwaan = klem((k.argwaan || 0) + 1, 0, 60); return { tekst: 'De papieren zijn in orde. Een stempel, een foto, een zucht.' }; }
const zicht = (G, s) => ({ ziet: aanzien(G, s.land), bezoeken: B(G).filter(b => b.naar === s.land || b.van === s.land), opbezoek: s.opbezoek ? { ...s.opbezoek } : null, gasten: Object.entries(G.spelers).filter(([, x]) => x.opbezoek?.land === s.land).map(([, x]) => x.land), papier: s.papierm === G.maand });
module.exports = { feit, aanzien, litteken, beeld, vraag, antwoord, naarHuis, tik, luister, papieren, mag, zicht, noteer };
