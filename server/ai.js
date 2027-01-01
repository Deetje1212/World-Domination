// De AI-centrale. Ze kent twee wegen: gratis online diensten (sleutels) en Ollama (op iemands eigen pc).
// Het geheugen van het spel zit op de server en gaat bij elke vraag mee, dus wisselen verandert niets aan het verhaal.
const crypto = require('crypto');
const MAX_MS = +process.env.AI_TIMEOUT_MS || 40000, OLLAMA_MS = +process.env.OLLAMA_TIMEOUT_MS || 170000;
const GEMINI_URL = process.env.GEMINI_URL || 'https://generativelanguage.googleapis.com/v1beta', GROQ_URL = process.env.GROQ_URL || 'https://api.groq.com/openai/v1';
const splits = s => String(s || '').split(/[\s,;]+/).filter(Boolean);
const uitEnv = (...n) => { const uit = []; for (const [k, v] of Object.entries(process.env)) if (n.some(x => new RegExp(`^${x}S?(_?\\d+)?$`, 'i').test(k)) && v) uit.push(...splits(v)); return [...new Set(uit)]; };
const MODI = ['cloud', 'ollama', 'mix'], TEMPO = { snel: { golven: 1, poging: 11000, totaal: 18000 }, gewoon: { golven: 2, poging: 25000, totaal: 45000 } }; let maandtijd = 0;
let I, sporen = [], beurt = 0, statistiek, brug = null, ollamaRij = Promise.resolve(), ollamaWacht = 0, ollamaFout = '', ollamaTijd = 0;
const nieuweSleutel = (dienst, key, x = {}) => ({ id: crypto.randomBytes(4).toString('hex'), dienst, key, uit: false, ...x });
function laad() {
  statistiek = { gelukt: 0, mislukt: 0 }; ollamaWacht = 0;
  I = { tempo: TEMPO[process.env.AI_TEMPO] ? process.env.AI_TEMPO : 'snel', modus: MODI.includes(process.env.AI_MODUS) ? process.env.AI_MODUS : 'cloud', geminiModellen: splits(process.env.GEMINI_MODELS || 'gemini-3.6-flash,gemini-3.8-flash,gemini-3.5-flash-lite'), groqModellen: splits(process.env.GROQ_MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b'), ollamaModel: process.env.OLLAMA_MODEL || '', ollamaUrl: (process.env.OLLAMA_URL || '').replace(/\/$/, ''),
    sleutels: [...uitEnv('GEMINI_API_KEY', 'GEMINI_KEY', 'GOOGLE_API_KEY').map(k => nieuweSleutel('gemini', k, { env: true })), ...uitEnv('GROQ_API_KEY', 'GROQ_KEY').map(k => nieuweSleutel('groq', k, { env: true }))] }; bouw();
}
function bouw() {
  const oud = new Map(sporen.map(s => [s.soort + s.key + s.model, s])); sporen = []; const zet = (s, m, rang, nr) => { const q = { soort: s.dienst, key: s.key, url: s.url, model: m, rang, nr, wacht: 0, fout: '' }; const o = oud.get(q.soort + q.key + q.model); if (o) Object.assign(q, { wacht: o.wacht, fout: o.fout, geenDenken: o.geenDenken }); sporen.push(q); };
  const van = d => I.sleutels.filter(s => s.dienst === d && !s.uit); I.geminiModellen.forEach((m, i) => van('gemini').forEach((s, j) => zet(s, m, i, j + 1))); I.groqModellen.forEach((m, i) => van('groq').forEach((s, j) => zet(s, m, i, j + 1))); van('ander').forEach((s, j) => zet(s, s.model, 1, j + 1));
}
laad();

class ApiFout extends Error { constructor(m, o = {}) { super(m); Object.assign(this, o); } }
async function post(url, headers, body, ms = MAX_MS) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} if (r.ok && j) return j;
  const s = r.status; let wacht = 20; if (s === 429) { const m = t.match(/"retryDelay":\s*"(\d+)/); wacht = +r.headers.get('retry-after') || (m ? +m[1] : 60); if (/PerDay|per day/i.test(t)) wacht = Math.max(wacht, 3600); } else if (s === 401 || s === 403 || /API_KEY_INVALID/.test(t)) wacht = 3600; else if (s === 404) wacht = 86400;
  throw new ApiFout(`${s}`, { status: s, wacht, sleutelKapot: s === 401 || s === 403 || /API_KEY_INVALID/.test(t), geenDenken: s === 400 && /think|reasoning/i.test(t) });
}
// Denkstand van Gemini: eerst minimaal, en als een model dat niet kent een trapje hoger.
const DENK = ['minimal', 'low', null];
async function roep(sp, systeem, vraag, max, ms = MAX_MS) {
  if (sp.soort === 'gemini') { const cfg = { responseMimeType: 'application/json', temperature: 0.9, maxOutputTokens: max + 3000 }; const dk = DENK[Math.min(sp.geenDenken || 0, 2)]; if (dk) cfg.thinkingConfig = { thinkingLevel: dk }; const j = await post(`${GEMINI_URL}/models/${sp.model}:generateContent`, { 'x-goog-api-key': sp.key }, { systemInstruction: { parts: [{ text: systeem }] }, contents: [{ role: 'user', parts: [{ text: vraag }] }], generationConfig: cfg }, ms); return (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''); }
  const b = { model: sp.model, temperature: 0.9, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: systeem }, { role: 'user', content: vraag }] }; b[sp.soort === 'groq' ? 'max_completion_tokens' : 'max_tokens'] = max + 800; if (!sp.geenDenken && /gpt-oss/.test(sp.model)) b.reasoning_effort = 'low';
  const j = await post(`${sp.soort === 'ander' ? sp.url : GROQ_URL}/chat/completions`, { authorization: `Bearer ${sp.key}` }, b, ms); return j.choices?.[0]?.message?.content || '';
}
function leesJson(t) { t = String(t || '').replace(/<think>[\s\S]*?<\/think>/g, ''); try { const j = JSON.parse(t); return j && typeof j === 'object' ? j : null; } catch {} const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) try { return JSON.parse(t.slice(a, b + 1)); } catch {} return null; }

// ---------- Ollama ----------
const ollamaKlaar = () => !!(I.ollamaModel && (brug || I.ollamaUrl)); const ollamaBody = (systeem, vraag, max) => ({ model: I.ollamaModel, stream: false, format: 'json', keep_alive: '30m', messages: [{ role: 'system', content: systeem }, { role: 'user', content: vraag }], options: { num_ctx: 8192, temperature: 0.8, num_predict: max + 600 } });
async function viaOllama(systeem, vraag, max, test) {
  // Eén vraag tegelijk: een gewone pc rekent er geen vijf naast elkaar uit.
  const beurt_ = ollamaRij.then(async () => {
    for (let i = 0; i < 2; i++) { if (!ollamaKlaar() || ollamaWacht > Date.now()) return null; const t0 = Date.now(); try { const body = ollamaBody(systeem, vraag, max); const t = brug ? await brug.vraag(body, OLLAMA_MS) : (await post(`${I.ollamaUrl}/api/chat`, {}, body, OLLAMA_MS)).message?.content; ollamaTijd = Date.now() - t0; const j = leesJson(t); if (j && test(j)) { ollamaFout = ''; return j; } ollamaFout = 'onleesbaar antwoord'; } catch (e) { ollamaFout = e.name === 'TimeoutError' ? 'te traag' : String(e.message || e).slice(0, 120); ollamaWacht = Date.now() + 25000; return null; } } return null;
  }); ollamaRij = beurt_.catch(() => {}); return beurt_;
}
async function ollamaModellen() { if (brug) return brug.modellen; if (!I.ollamaUrl) return []; try { const r = await fetch(`${I.ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(2500) }); return ((await r.json()).models || []).map(m => m.name); } catch { return []; } }
async function zoekLokaal() { if (process.env.RENDER || I.ollamaUrl) return; I.ollamaUrl = 'http://127.0.0.1:11434'; const m = await ollamaModellen(); if (!m.length) I.ollamaUrl = ''; else I.ollamaModel ||= m[0]; }
function zetBrug(b) { brug = b; ollamaWacht = 0; ollamaFout = ''; if (b && !b.modellen.includes(I.ollamaModel)) I.ollamaModel = b.modellen[0] || ''; }

async function viaCloud(systeem, vraag, max, test, haast, laatste = false) {
  const start = Date.now(), T = haast ? TEMPO[I.tempo] : { poging: MAX_MS, totaal: 75000 }, rest = () => T.totaal - (Date.now() - start); beurt++; let pogingen = 0;
  const volgorde = sporen.filter(s => s.wacht < start).sort((a, b) => a.rang - b.rang || (a.soort === b.soort ? 0 : a.soort === 'gemini' ? -1 : b.soort === 'gemini' ? 1 : 0) || ((a.nr + beurt) % 7) - ((b.nr + beurt) % 7));
  for (const sp of volgorde) { if (sp.wacht > Date.now()) continue; if (pogingen++ >= 8 || rest() < 1500) break;
    for (let i = 0; i < 3; i++) { try { const j = leesJson(await roep(sp, systeem, vraag, max, Math.max(1500, Math.min(T.poging, rest())))); if (j && test(j)) { sp.fout = ''; return j; } sp.fout = 'onleesbaar antwoord'; break; } catch (e) { if (e.geenDenken && (sp.geenDenken || 0) < 2) { sp.geenDenken = (sp.geenDenken || 0) + 1; continue; } sp.fout = e.name === 'TimeoutError' ? 'te traag' : e.status ? `fout ${e.status}` : 'geen verbinding'; sp.wacht = Date.now() + (e.wacht || 20) * 1000; if (e.sleutelKapot) for (const z of sporen) if (z.key === sp.key) z.wacht = sp.wacht; break; } } }
  const rust = Math.min(...sporen.map(s => s.wacht)) - Date.now(); if (!laatste && sporen.length && rust < (haast ? Math.min(6000, rest() - 4000) : 20000) && Date.now() - start < 45000 && !(I.modus === 'mix' && ollamaKlaar())) { await new Promise(r => setTimeout(r, Math.max(1500, rust + 300))); return viaCloud(systeem, vraag, max, test, haast, true); } return null;
}
// Geeft een object terug, of null als niets lukt (dan nemen de spelregels het over).
// In de gemengde stand doet Ollama het lichte werk (gesprekken, krant, briefings) en de online AI het zware.
async function vraagJson(systeem, vraag, { max = 1800, test = () => true, licht = false, haast = false } = {}) {
  const O = () => ollamaKlaar() ? viaOllama(systeem, vraag, max, test) : null, C = () => sporen.length ? viaCloud(systeem, vraag, max, test, haast) : null; const plan = I.modus === 'ollama' ? [O] : I.modus === 'mix' ? licht ? [O, C] : [C, O] : [C];
  for (const p of plan) { const j = await p(); if (j) { statistiek.gelukt++; return j; } } if (actief()) statistiek.mislukt++; return null;
}
// Een gesprek mag nooit blijven hangen: na deze tijd antwoorden de spelregels.
const kort = async (systeem, vraag, o) => { let klok; try { return await Promise.race([vraagJson(systeem, vraag, { ...o, licht: true, haast: true }), new Promise(r => { klok = setTimeout(r, I.modus === 'cloud' ? 20000 : 60000, null); })]); } catch { return null; } finally { clearTimeout(klok); } };
const actief = () => I.modus === 'ollama' ? ollamaKlaar() : I.modus === 'mix' ? ollamaKlaar() || sporen.length > 0 : sporen.length > 0;
const status = () => ({ tempo: I.tempo, maandtijd: Math.round(maandtijd / 1000), modus: I.modus, sleutels: new Set(sporen.map(s => s.key)).size, vrij: sporen.filter(s => s.wacht < Date.now()).length, ...statistiek, ollama: { klaar: ollamaKlaar(), model: I.ollamaModel, via: brug ? 'pc van de beheerder' : I.ollamaUrl ? 'server' : null, fout: ollamaFout || undefined, seconden: Math.round(ollamaTijd / 1000) }, sporen: sporen.map(s => ({ dienst: s.soort, sleutel: s.nr, model: s.model, klaar: s.wacht < Date.now(), fout: s.fout || undefined, wacht: s.wacht > Date.now() ? Math.round((s.wacht - Date.now()) / 1000) : 0 })) });
// ---------- beheer ----------
const beheer = () => ({ ...status(), actief: actief(), geminiModellen: I.geminiModellen, groqModellen: I.groqModellen, lijst: I.sleutels.map(s => ({ id: s.id, dienst: s.dienst, eind: s.key.slice(-4), uit: s.uit, env: !!s.env, model: s.model, url: s.url, sporen: sporen.filter(q => q.key === s.key).map(q => ({ model: q.model, klaar: q.wacht < Date.now(), fout: q.fout, wacht: Math.max(0, Math.round((q.wacht - Date.now()) / 1000)) })) })) });
function pasAan(d) {
  if (TEMPO[d.tempo]) I.tempo = d.tempo; if (d.modus !== undefined) { if (!MODI.includes(d.modus)) return 'Onbekende stand.'; I.modus = d.modus; ollamaWacht = 0; } if (typeof d.ollamaModel === 'string') { I.ollamaModel = d.ollamaModel.slice(0, 80); ollamaWacht = 0; } for (const k of ['geminiModellen', 'groqModellen']) if (typeof d[k] === 'string') { const l = splits(d[k]).slice(0, 8); if (l.length) I[k] = l; }
  if (d.nieuw) { const ks = splits(d.nieuw.key).slice(0, 10), di = d.nieuw.dienst; if (!ks.length) return 'Plak eerst een sleutel.'; if (!['gemini', 'groq', 'ander'].includes(di)) return 'Onbekende dienst.'; let x = {}; if (di === 'ander') { const url = String(d.nieuw.url || '').trim().replace(/\/(chat\/completions)?\/?$/, ''); if (!/^https:\/\/[\w.-]+/.test(url) || !d.nieuw.model) return 'Geef ook het adres (https://…/v1) en het model.'; x = { url, model: String(d.nieuw.model).trim().slice(0, 100) }; } if (I.sleutels.length + ks.length > 40) return 'Dat zijn te veel sleutels.'; let n = 0; for (const k of ks) if (!I.sleutels.some(s => s.key === k && s.dienst === di && s.model === x.model)) { I.sleutels.push(nieuweSleutel(di, k, x)); n++; } if (!n) return 'Die sleutel stond er al.'; }
  if (d.weg) { const s = I.sleutels.find(s => s.id === d.weg); if (s?.env) s.uit = true; else I.sleutels = I.sleutels.filter(s => s.id !== d.weg); } if (d.schakel) { const s = I.sleutels.find(s => s.id === d.schakel); if (s) s.uit = !s.uit; } bouw(); return null;
}
async function proef() { const t0 = Date.now(); const j = await vraagJson('Antwoord enkel met geldig JSON in het Nederlands.', 'Zeg in één zin wat een goede spion nooit vergeet. JSON: {"zin":""}', { max: 120, licht: true, test: j => j.zin }); return j ? { tekst: `${String(j.zin).slice(0, 200)} (${((Date.now() - t0) / 1000).toFixed(1).replace('.', ',')} seconden)` } : { fout: 'Geen enkele AI gaf een bruikbaar antwoord. Kijk hieronder wat er misging.' }; }
const uitvoer = () => ({ tempo: I.tempo, modus: I.modus, geminiModellen: I.geminiModellen, groqModellen: I.groqModellen, ollamaModel: I.ollamaModel, sleutels: I.sleutels.filter(s => !s.env), envUit: I.sleutels.filter(s => s.env && s.uit).map(s => crypto.createHash('sha256').update(s.key).digest('hex')) });
function invoer(o) { if (!o || !Array.isArray(o.sleutels)) return; Object.assign(I, { tempo: TEMPO[o.tempo] ? o.tempo : I.tempo, modus: MODI.includes(o.modus) ? o.modus : I.modus, geminiModellen: o.geminiModellen || I.geminiModellen, groqModellen: o.groqModellen || I.groqModellen, ollamaModel: o.ollamaModel || I.ollamaModel }); I.sleutels = I.sleutels.filter(s => s.env).concat(o.sleutels); for (const s of I.sleutels) if (s.env) s.uit = (o.envUit || []).includes(crypto.createHash('sha256').update(s.key).digest('hex')); bouw(); }
module.exports = { kort, golven: () => TEMPO[I.tempo].golven, meet: ms => { maandtijd = ms; }, vraagJson, status, laad, actief, beheer, pasAan, proef, uitvoer, invoer, zetBrug, heeftBrug: () => brug, ollamaModellen, zoekLokaal, stand: () => I.modus };
