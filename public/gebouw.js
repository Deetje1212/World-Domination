// De straat van de macht: het raadsgebouw, het kapitool en de eigen staatsinstelling, opengewerkt in pixels. Alles wordt met code getekend, er zijn geen afbeeldingen nodig.
(() => {
  const W = 1660, H = 404, KX = 560, STRAAT = 300;
  const KAMERS = {
    bui: { x: KX, y: 84, w: 168, h: 66, n: 'Buitenlandse Zaken', licht: [120, 200, 120], muur: '#24413a', vloer: '#4a3524' },
    kabinet: { x: KX + 174, y: 84, w: 172, h: 66, n: 'Jouw kabinet', licht: [255, 176, 84], muur: '#5a2f2b', vloer: '#5b3a22' },
    def: { x: KX + 352, y: 84, w: 168, h: 66, n: 'Defensie', licht: [255, 84, 60], muur: '#2f3538', vloer: '#3a3f3f' },
    fin: { x: KX, y: 156, w: 168, h: 66, n: 'Financiën', licht: [240, 200, 110], muur: '#4b4327', vloer: '#4d3a25' },
    kaart: { x: KX + 174, y: 156, w: 172, h: 66, n: 'Kaartenkamer', licht: [90, 200, 214], muur: '#1d3a45', vloer: '#2c3438' },
    pers: { x: KX + 352, y: 156, w: 168, h: 66, n: 'Perszaal', licht: [236, 120, 170], muur: '#46293f', vloer: '#3d2c30' },
    bin: { x: KX, y: 228, w: 168, h: 66, n: 'Binnenlandse Zaken', licht: [255, 160, 70], muur: '#54402a', vloer: '#403024' },
    hal: { x: KX + 174, y: 228, w: 346, h: 66, n: 'Inkomhal', licht: [255, 206, 140], muur: '#6a5a45', vloer: '#8a7d68' },
    bank: { x: KX, y: 306, w: 256, h: 68, n: 'Centrale Bank', licht: [255, 214, 100], muur: '#3a4147', vloer: '#4c5357' },
    raad: { x: 84, y: 186, w: 272, h: 108, n: 'Raadsgebouw', licht: [120, 190, 230], muur: '#2b4150', vloer: '#4a4238' },
    staat: { x: 1296, y: 186, w: 272, h: 108, n: 'Parlement', licht: [255, 190, 120], muur: '#4a3a2e', vloer: '#5a4632' },
    int: { x: KX + 262, y: 306, w: 258, h: 68, n: 'Inlichtingendienst', licht: [80, 140, 255], muur: '#1a2436', vloer: '#23262f' },
  };
  const GR = [374, 294, 222, 150], LX = [KX - 25, KX + 545], TOR = [KX - 42, KX + 528]; // onderkant van elke verdieping, liften en torens
  const verd = k => { const b = KAMERS[k].y + KAMERS[k].h; return GR.indexOf(b); };
  const cv = document.getElementById('gebouw'), sc = cv.getContext('2d'); const buf = document.createElement('canvas'); buf.width = W; buf.height = H; const g = buf.getContext('2d');
  const vast = document.createElement('canvas'); vast.width = W; vast.height = H; const s = vast.getContext('2d');
  const boven = document.createElement('canvas'); boven.width = W; boven.height = H; const lichtlaag = boven.getContext('2d');
  let c = s; const R = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x | 0, y | 0, Math.ceil(w), Math.ceil(h)); };
  let zaad = 7; const rn = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16); const q = v => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; };
  let staat = { kleur: '#c9a24b', steun: 60, oorlog: false, spanning: 25, kas: .3, land: null }, actief = null, t = 0, traag = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- vaste tekening ----------
  function kamer(k) {
    const { x, y, w, h, muur, vloer } = KAMERS[k]; const d = 13, vy = y + h - 17;
    R(x, y, w, h, tint(muur, .5));
    // achterwand met lambrisering
    R(x + d, y + 5, w - 2 * d, vy - y - 5, muur); for (let i = x + d + 4; i < x + w - d - 2; i += 9) R(i, y + 6, 1, vy - y - 20, tint(muur, 1.14));
    R(x + d, vy - 14, w - 2 * d, 14, tint(muur, .74)); R(x + d, vy - 15, w - 2 * d, 1, tint(muur, 1.4)); for (let i = x + d + 6; i < x + w - d - 8; i += 17) R(i, vy - 11, 12, 8, tint(muur, .64));
    // zijwanden in perspectief
    for (let i = 0; i < d; i++) { const top = Math.round(i * 5 / d), bod = Math.round((d - i) * 17 / d); R(x + i, y + top, 1, h - top - (17 - bod), tint(muur, .4 + i * .018)); R(x + w - 1 - i, y + top, 1, h - top - (17 - bod), tint(muur, .46 + i * .018)); }
    // vloer van bovenaf gezien
    for (let j = 0; j < 17; j++) { const in_ = Math.round(d * (1 - j / 17)); R(x + in_, vy + j, w - 2 * in_, 1, tint(vloer, .82 + j * .022)); }
    for (let i = -6; i <= 6; i++) for (let j = 0; j < 17; j++) { const m = x + w / 2 + i * (w - 2 * d) / 13 * (1 + j / 17 * d * 2 / (w - 2 * d)); R(m, vy + j, 1, 1, tint(vloer, .66)); }
    R(x, y, w, 2, '#0c1013'); return { x, y, w, h, vy, l: x + d, r: x + w - d };
  }
  const bureau = (x, y, w, k = '#6b4226') => { R(x, y, w, 3, tint(k, 1.35)); R(x, y + 3, w, 2, tint(k, .8)); R(x + 1, y + 5, w * .3, 9, k); R(x + w - w * .3 - 1, y + 5, w * .3, 9, k); R(x + 3, y + 8, w * .3 - 5, 1, tint(k, 1.5)); R(x + w - w * .3 + 1, y + 8, w * .3 - 5, 1, tint(k, 1.5)); R(x + w * .3 + 1, y + 5, w * .4 - 2, 5, tint(k, .55)); };
  const lampje = (x, y, k) => { R(x, y, 7, 3, k); R(x + 3, y + 3, 1, 4, '#b08d4a'); R(x + 1, y + 7, 5, 1, '#b08d4a'); };
  const kast = (x, y, w, h, k = '#4c3220') => { R(x, y, w, h, tint(k, .6)); for (let j = 0; j < h - 6; j += 9) { let i = x + 2; while (i < x + w - 3) { const b = 1 + (rn() * 3 | 0), hh = 4 + (rn() * 3 | 0); R(i, y + j + 8 - hh, b, hh, ['#8c3b2e', '#c0a060', '#2f5a5c', '#7a6a4a', '#3b3f66', '#a86a3a'][rn() * 6 | 0]); i += b + (rn() > .85 ? 2 : 0); } R(x, y + j + 8, w, 1, tint(k, 1.3)); } R(x, y, 1, h, k); R(x + w - 1, y, 1, h, k); R(x, y, w, 1, tint(k, 1.5)); };
  const raam = (x, y, w, h) => { R(x - 1, y - 1, w + 2, h + 2, '#1a1512'); R(x, y, w, h, '#17323f'); for (let i = 0; i < 5; i++) R(x + rn() * (w - 3), y + h * .4 + rn() * h * .5, 1, 1, rn() > .5 ? '#f0b35a' : '#8fd0d0'); for (let j = 1; j < h; j += 3) R(x, y + j, w, 1, '#0f1f27'); R(x + w / 2, y, 1, h, '#1a1512'); };
  let oud = false, eeuw = 'heden', ideo = 'democratie';
  const crt = (x, y, k = '#6fe08a') => { if (oud) { R(x + 1, y - 1, 9, 5, '#ded6c0'); R(x, y + 4, 12, 5, '#1d2022'); R(x + 1, y + 5, 10, 1, '#8b8570'); R(x + 1, y + 7, 10, 1, '#6d6a5c'); R(x - 1, y + 9, 14, 2, '#101214'); return; } R(x, y, 12, 10, '#8b8570'); R(x + 1, y + 1, 10, 7, '#0c1a14'); R(x + 2, y + 3, 5, 1, k); R(x + 2, y + 5, 7, 1, k); R(x + 3, y + 10, 6, 1, '#5e5a4c'); };
  const stoel = (x, y, k = '#6e2d26') => { R(x, y, 9, 10, tint(k, .8)); R(x + 1, y + 1, 7, 7, k); R(x - 1, y + 9, 11, 4, tint(k, 1.15)); R(x + 4, y + 13, 1, 3, '#222'); };
  const plant = (x, y) => { R(x, y, 6, 6, '#7a4a2c'); for (const [a, b] of [[-3, -5], [0, -9], [4, -7], [7, -4], [2, -6], [-1, -3], [5, -2]]) R(x + a, y + b, 3, 4, rn() > .5 ? '#2f6a45' : '#234f39'); };
  const lijst = (x, y, w, h, k) => { R(x, y, w, h, '#a98443'); R(x + 1, y + 1, w - 2, h - 2, k); R(x + w * .35, y + h * .3, w * .3, h * .3, '#c79a78'); R(x + w * .25, y + h * .6, w * .5, h * .3, '#1f2328'); };
  const INR = {
    kabinet(q) { raam(q.l + 48, q.y + 11, 16, 22); raam(q.l + 82, q.y + 11, 16, 22); for (const a of [42, 66, 76, 100]) R(q.l + a, q.y + 9, 4, 30, '#7c2a26'); R(q.l + 40, q.y + 8, 66, 2, '#a98443'); kast(q.l + 4, q.y + 10, 26, 38); lijst(q.r - 28, q.y + 12, 14, 18, '#3c2a24'); R(q.x + 40, q.y + q.h - 9, 92, 7, '#7c2a26'); R(q.x + 43, q.y + q.h - 8, 86, 5, '#93382f'); R(q.x + 48, q.y + q.h - 6, 76, 1, '#d0a45a'); stoel(q.x + 82, q.vy - 13, '#3a2420'); bureau(q.x + 62, q.vy - 5, 50); lampje(q.x + 65, q.vy - 13, '#2f7a55'); R(q.x + 92, q.vy - 7, 10, 2, '#d9d2bd'); R(q.x + 79, q.vy - 8, 7, 3, '#a02f2a'); R(q.x + 80, q.vy - 9, 5, 1, '#1c1512'); R(q.r - 12, q.vy - 32, 1, 34, '#c9a24b'); },
    bui(q) { kast(q.l + 2, q.y + 9, 30, 40, '#33402e'); for (let i = 0; i < 4; i++) { const x = q.l + 44 + i * 16; R(x, q.y + 12, 9, 9, '#cbbf9c'); R(x + 1, q.y + 13, 7, 7, '#13201c'); R(x + 4, q.y + 14 + (i % 2), 1, 3, '#d9d2bd'); R(x + 4, q.y + 16, 2 + (i % 2), 1, '#d9d2bd'); R(x + 1, q.y + 23, 7, 1, '#cbbf9c'); } bureau(q.l + 48, q.vy - 5, 46, '#4b3a28'); lampje(q.l + 51, q.vy - 13, '#3aa06c'); R(q.l + 72, q.vy - 8, 4, 3, '#1b1b1b'); R(q.l + 80, q.vy - 8, 4, 3, '#b0362c'); stoel(q.l + 66, q.vy - 13, '#2b4a3a'); R(q.r - 24, q.vy - 14, 14, 14, '#2f6d78'); R(q.r - 21, q.vy - 12, 5, 5, '#5a8c4c'); R(q.r - 15, q.vy - 7, 4, 4, '#5a8c4c'); R(q.r - 26, q.vy - 16, 1, 18, '#a98443'); R(q.r - 20, q.vy, 6, 5, '#5a3a22'); },
    def(q) { if (oud) { R(q.l + 6, q.y + 9, 64, 30, '#8a6a42'); R(q.l + 8, q.y + 11, 60, 26, '#cbbf9c'); for (let i = 0; i < 7; i++) R(q.l + 12 + i * 8, q.y + 14 + (i * 5 % 14), 6, 5, '#a89a72'); } else { R(q.l + 6, q.y + 9, 64, 30, '#0c1512'); R(q.l + 7, q.y + 10, 62, 28, '#12231d'); } if (!oud) { for (let i = 0; i < 6; i++) R(q.l + 7 + i * 11, q.y + 10, 1, 28, '#1b3a2e'); for (let i = 0; i < 3; i++) R(q.l + 7, q.y + 17 + i * 8, 62, 1, '#1b3a2e'); } R(q.l + 80, q.y + 10, 26, 18, '#1a1d1e'); R(q.l + 113, q.y + 12, 18, 22, '#39423a'); for (let i = 0; i < 4; i++) { R(q.l + 115 + i * 4, q.y + 15, 1, 16, '#15181a'); R(q.l + 114 + i * 4, q.y + 24, 3, 1, '#5b4326'); } R(q.l + 28, q.vy - 3, 78, 5, '#58625a'); R(q.l + 28, q.vy + 2, 78, 2, '#2c332e'); R(q.l + 34, q.vy + 4, 3, 8, '#2c332e'); R(q.l + 96, q.vy + 4, 3, 8, '#2c332e'); for (let i = 0; i < 9; i++) R(q.l + 34 + rn() * 64, q.vy - 5, 2, 3, i % 3 ? '#4d86a8' : '#c04434'); },
    fin(q) { R(q.l + 6, q.y + 9, 52, 26, '#14201a'); kast(q.r - 34, q.y + 9, 30, 40, '#56492c'); bureau(q.l + 34, q.vy - 5, 60, '#6a5230'); crt(q.l + 38, q.vy - 15); crt(q.l + 54, q.vy - 15, '#f0b35a'); R(q.l + 74, q.vy - 9, 9, 4, '#d9d2bd'); R(q.l + 75, q.vy - 11, 8, 2, '#c4bca4'); stoel(q.l + 62, q.vy - 13, '#5a4a28'); lampje(q.l + 85, q.vy - 13, '#d9a13e'); R(q.l + 66, q.y + 12, 22, 16, '#cbbf9c'); R(q.l + 68, q.y + 24, 3, 3, '#2f6a45'); R(q.l + 73, q.y + 20, 3, 7, '#2f6a45'); R(q.l + 78, q.y + 22, 3, 5, '#a02f2a'); R(q.l + 83, q.y + 16, 3, 11, '#2f6a45'); },
    kaart(q) { R(q.l + 10, q.y + 7, q.w - 46, 33, '#0b1c22'); R(q.l + 9, q.y + 6, q.w - 44, 1, '#5b7a80'); R(q.l + 22, q.vy - 2, 102, 5, '#3f6a72'); R(q.l + 18, q.vy + 3, 110, 3, '#23434a'); R(q.l + 28, q.vy + 6, 4, 8, '#16292e'); R(q.l + 114, q.vy + 6, 4, 8, '#16292e'); },
    pers(q) { R(q.l + 10, q.y + 8, 60, 34, '#2c2438'); for (let i = 0; i < 6; i++) R(q.l + 10 + i * 10, q.y + 8, 5, 34, '#352b46'); R(q.l + 32, q.vy - 12, 16, 15, '#6b4226'); R(q.l + 30, q.vy - 13, 20, 2, '#8a5a36'); R(q.l + 37, q.vy - 8, 6, 5, '#c9a24b'); R(q.l + 36, q.vy - 17, 1, 4, '#111'); R(q.l + 43, q.vy - 17, 1, 4, '#111'); R(q.l + 84, q.y + 10, 46, 30, '#17141c'); for (let i = 0; i < 3; i++) stoel(q.l + 78 + i * 18, q.vy - 6, '#3b3346'); },
    bin(q) { R(q.l + 6, q.y + 9, 46, 30, '#8a6a42'); for (let i = 0; i < 9; i++) R(q.l + 9 + (i % 5) * 8.5, q.y + 12 + (i / 5 | 0) * 13, 6, 8, ['#d9d2bd', '#cbbf9c', '#b9ad8d'][i % 3]); for (let i = 0; i < 26; i++) R(q.l + 12 + i * 1.4, q.y + 14 + Math.sin(i * .9) * 5 + i * .4, 1, 1, '#b0362c'); for (let i = 0; i < 3; i++) { R(q.r - 48 + i * 14, q.vy - 26, 13, 28, '#5f6a62'); for (let j = 0; j < 4; j++) { R(q.r - 47 + i * 14, q.vy - 25 + j * 7, 11, 5, '#76827a'); R(q.r - 43 + i * 14, q.vy - 23 + j * 7, 3, 1, '#2c332e'); } } bureau(q.l + 46, q.vy - 4, 40, '#5c4228'); lampje(q.l + 49, q.vy - 12, '#d07a2e'); R(q.l + 66, q.vy - 7, 10, 3, '#d9d2bd'); stoel(q.l + 60, q.vy - 12, '#4a3a26'); },
    hal(q) { for (let i = 0; i < 6; i++) { const x = q.l + 16 + i * 57; R(x, q.y + 5, 10, q.vy - q.y - 5, '#a39679'); R(x + 2, q.y + 5, 2, q.vy - q.y - 5, '#c2b596'); R(x + 8, q.y + 5, 2, q.vy - q.y - 5, '#776b54'); R(x - 2, q.y + 5, 14, 4, '#b8ab8c'); R(x - 2, q.vy - 4, 14, 5, '#b8ab8c'); } for (let i = 0; i < 12; i++) R(q.l + 118 + i * 3, q.vy + 12 - i * 3, 80 - i * 6, 3, i % 2 ? '#8f8266' : '#a4977a'); for (let i = 0; i < 12; i++) R(q.l + 146 + i * 1.5, q.vy + 12 - i * 3, 24 - i * 3 > 4 ? 24 - i * 1.6 : 4, 2, '#8c2f2a'); lijst(q.l + 46, q.y + 14, 16, 20, '#2a3a34'); lijst(q.l + 218, q.y + 14, 16, 20, '#3a2a34'); plant(q.l + 36, q.vy + 2); plant(q.l + 268, q.vy + 2); R(q.r - 26, q.y + 14, 22, q.vy - q.y - 14, '#3c2618'); R(q.r - 24, q.y + 16, 9, q.vy - q.y - 16, '#573822'); R(q.r - 14, q.y + 16, 9, q.vy - q.y - 16, '#573822'); },
    bank(q) { for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { R(q.r - 104 + i * 9, q.y + 8 + j * 10, 8, 9, '#525c63'); R(q.r - 101 + i * 9, q.y + 12 + j * 10, 2, 1, '#c9a24b'); } const m = q.l + 100, v = q.y + 27; for (let a = 21; a > 0; a--) { c.fillStyle = a > 18 ? '#23282c' : a > 14 ? '#8c979d' : a > 12 ? '#5a656b' : a > 4 ? '#76828a' : '#c9a24b'; c.beginPath(); c.arc(m, v, a, 0, 7); c.fill(); } for (let i = 0; i < 8; i++) R(m + Math.cos(i * .785) * 16 - 1, v + Math.sin(i * .785) * 16 - 1, 2, 2, '#30383d'); bureau(q.l + 14, q.vy - 4, 42, '#5c4a30'); lampje(q.l + 17, q.vy - 12, '#3aa06c'); R(q.l + 36, q.vy - 7, 9, 3, '#d9d2bd'); stoel(q.l + 30, q.vy - 12, '#30383d'); },
    int(q) { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) R(q.l + 12 + i * 25, q.y + 8 + j * 17, 23, 15, '#0a0d14'); R(q.r - 100, q.y + 9, 92, 34, '#6e5434'); for (let i = 0; i < 10; i++) { R(q.r - 96 + (i * 37 % 82), q.y + 12 + (i * 23 % 24), 7, 6, ['#d9d2bd', '#b9ad8d', '#8fa6a8'][i % 3]); } bureau(q.l + 20, q.vy - 3, 88, '#30384a'); crt(q.l + 26, q.vy - 13, '#7fb4ff'); crt(q.l + 48, q.vy - 13, '#7fb4ff'); crt(q.l + 84, q.vy - 13, '#6fe08a'); stoel(q.l + 40, q.vy - 11, '#20283a'); stoel(q.l + 76, q.vy - 11, '#20283a'); R(q.r - 60, q.vy - 10, 30, 12, '#39424f'); R(q.r - 56, q.vy - 12, 8, 2, '#8f99a6'); R(q.r - 44, q.vy - 12, 8, 2, '#8f99a6'); },
  };
  // De zaal van de eigen staatsvorm ziet er telkens anders uit
  const banken = (q, k) => { for (const j of [0, 1]) { const y = q.vy - 14 + j * 13, m = 16 - j * 8; R(q.l + 6 + m, y, 88 - m, 5, tint(k, 1.3)); R(q.l + 6 + m, y + 5, 88 - m, 5, k); R(q.r - 94, y, 88 - m, 5, tint(k, 1.3)); R(q.r - 94, y + 5, 88 - m, 5, k); } };
  const doek = (x, y, w, h, k) => { R(x, y, w, h, k); R(x, y, 2, h, tint(k, 1.25)); R(x + w - 2, y, 2, h, tint(k, .7)); R(x - 1, y, w + 2, 2, '#a98443'); };
  INR.raad = q => { const m = q.x + q.w / 2; for (let i = 0; i < 6; i++) R(q.l + 6 + i * 45, q.y + 8, 5, 60, '#3b5566'); c.fillStyle = '#14303e'; c.beginPath(); c.arc(m, q.y + 34, 25, 0, 7); c.fill(); c.strokeStyle = '#8fc0d8'; c.lineWidth = 1; for (const a of [25, 16, 7]) { c.beginPath(); c.ellipse(m, q.y + 34, a, 25, 0, 0, 7); c.stroke(); } R(m - 25, q.y + 34, 50, 1, '#8fc0d8'); R(m - 21, q.y + 22, 42, 1, '#8fc0d8'); R(m - 21, q.y + 46, 42, 1, '#8fc0d8'); banken(q, '#5b4630'); R(m - 24, q.vy - 6, 48, 4, '#8a6a42'); R(m - 22, q.vy - 2, 44, 10, '#6b4f30'); };
  INR.staat = q => { const m = q.x + q.w / 2, K = { democratie: '#6b4a2c', communisme: '#5a2a24', fascisme: '#3a3a3c', monarchie: '#5a3040', junta: '#46503e' }[ideo]; 
    if (ideo === 'democratie') { for (let i = 0; i < 7; i++) { R(q.l + 6 + i * 38, q.y + 8, 7, 58, '#a39679'); R(q.l + 6 + i * 38, q.y + 8, 2, 58, '#c2b596'); } R(m - 30, q.y + 10, 60, 50, '#7c2a26'); lijst(m - 12, q.y + 16, 24, 30, '#2a3a34'); }
    if (ideo === 'communisme') { for (let i = 0; i < 5; i++) doek(q.l + 8 + i * 50, q.y + 7, 22, 52, '#a02a22'); R(m - 34, q.y + 8, 68, 46, '#8a221c'); const S = [[0, -14], [4, -4], [14, -4], [6, 3], [9, 13], [0, 7], [-9, 13], [-6, 3], [-14, -4], [-4, -4]]; c.fillStyle = '#e8b64a'; c.beginPath(); S.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](m + a, q.y + 30 + b)); c.fill(); }
    if (ideo === 'fascisme') { for (let i = 0; i < 8; i++) R(q.l + 4 + i * 34, q.y + 6, 12, 62, '#5c5c5e'); doek(m - 44, q.y + 7, 20, 56, '#1f1f22'); doek(m + 24, q.y + 7, 20, 56, '#1f1f22'); R(m - 3, q.y + 26, 6, 34, '#8c8c90'); R(m - 8, q.y + 22, 16, 5, '#b0a070'); for (const a of [-5, 0, 5]) R(m + a - 1, q.y + 14 + Math.abs(a) / 2, 3, 8, '#e08a3a'); }
    if (ideo === 'monarchie') { for (let i = 0; i < 4; i++) { doek(q.l + 8 + i * 28, q.y + 7, 14, 56, '#4a2a5a'); doek(q.r - 22 - i * 28, q.y + 7, 14, 56, '#4a2a5a'); } R(m - 16, q.y + 20, 32, 52, '#8c2f3a'); R(m - 18, q.y + 16, 36, 5, '#d9a63a'); R(m - 18, q.y + 20, 4, 52, '#d9a63a'); R(m + 14, q.y + 20, 4, 52, '#d9a63a'); for (const a of [-14, 0, 14]) { R(m + a - 1, q.y + 9, 3, 7, '#ffe08a'); } R(m - 12, q.y + 52, 24, 14, '#a83a48'); }
    if (ideo === 'junta') { R(m - 60, q.y + 8, 120, 48, '#8a7a52'); R(m - 57, q.y + 11, 114, 42, '#cbbf9c'); for (let i = 0; i < 14; i++) R(m - 52 + (i * 37 % 104), q.y + 14 + (i * 23 % 34), 9, 6, '#a89a72'); for (let i = 0; i < 6; i++) R(m - 44 + i * 16, q.y + 20 + (i * 11 % 22), 2, 5, i % 2 ? '#a02f2a' : '#2d4a66'); R(q.l + 6, q.y + 10, 30, 40, '#39423a'); for (let i = 0; i < 5; i++) R(q.l + 10 + i * 5, q.y + 15, 2, 30, '#15181a'); R(q.r - 36, q.y + 12, 26, 26, '#2c332e'); R(q.r - 32, q.y + 16, 18, 3, '#7be0a0'); }
    banken(q, K); R(m - 20, q.vy - 7, 40, 4, tint(K, 1.6)); R(m - 18, q.vy - 3, 36, 11, tint(K, 1.2)); };
  function buurpanden() {
    // raadsgebouw
    R(76, 176, 288, STRAAT - 176, '#6f7a80'); R(70, 170, 300, 7, '#9aa7ad'); R(70, 170, 300, 1, '#c6d2d6'); for (let i = 0; i < 9; i++) R(82 + i * 34, 160, 3, 10, '#7d898e'); for (let i = 26; i > 0; i--) { c.fillStyle = i > 24 ? '#c6d2d6' : i > 12 ? '#2f5f74' : '#3c7288'; c.beginPath(); c.arc(220, 142, i, 0, 7); c.fill(); } R(196, 142, 48, 1, '#c6d2d6'); R(219, 117, 1, 50, '#c6d2d6'); R(206, 164, 28, 6, '#9aa7ad');
    // staatsinstelling, in de stijl van het regime
    const D = { democratie: '#8a8170', communisme: '#7d5a4c', fascisme: '#85858a', monarchie: '#8d7f8c', junta: '#5f6654' }[ideo], x = 1288, m = 1432; R(x, 176, 288, STRAAT - 176, D); R(x - 6, 170, 300, 7, tint(D, 1.25)); R(x - 6, 170, 300, 1, tint(D, 1.6));
    if (ideo === 'democratie') { for (let i = 0; i < 26; i++) R(m - 80 + i * 3, 169 - i, 160 - i * 6, 1, tint(D, 1.1)); for (let i = 0; i < 16; i++) { const b = Math.sqrt(1 - (i / 16) ** 2) * 20; R(m - b, 144 - i, b * 2, 1, '#3f6f68'); } R(m, 120, 1, 10, '#d5cbb0'); }
    if (ideo === 'communisme') { R(m - 60, 150, 120, 20, D); R(m - 36, 128, 72, 24, tint(D, 1.1)); R(m - 14, 104, 28, 26, tint(D, 1.2)); R(m - 2, 88, 4, 16, '#c9a24b'); R(m - 5, 90, 10, 3, '#d2352a'); R(m - 3, 87, 6, 9, '#d2352a'); }
    if (ideo === 'fascisme') { R(m - 100, 138, 200, 32, D); for (let i = 0; i < 12; i++) R(m - 94 + i * 16, 142, 9, 28, tint(D, .55)); R(m - 104, 132, 208, 7, tint(D, 1.25)); for (const a of [-90, 86]) { R(m + a, 122, 5, 10, '#6a6a6c'); R(m + a, 116, 5, 6, '#f0933a'); } }
    if (ideo === 'monarchie') for (const a of [-120, -40, 40, 120]) { R(m + a - 10, 134, 20, 36, tint(D, 1.1)); for (let i = 0; i < 18; i++) R(m + a - 11 + i * .6, 134 - i, 22 - i * 1.2, 1, '#4a5a7a'); R(m + a, 108, 1, 9, '#d9a63a'); R(m + a - 2, 146, 4, 9, '#d79a48'); }
    if (ideo === 'junta') { R(m - 90, 152, 180, 18, tint(D, .9)); for (let i = 0; i < 12; i++) R(m - 88 + i * 15, 158, 9, 3, '#12140f'); for (let i = 0; i < 46; i++) R(x + i * 6.2, 166 + (i % 2) * 2, 4, 1, '#9aa39a'); R(m + 60, 128, 2, 24, '#3a3f38'); R(m + 50, 124, 22, 5, '#7a8478'); }
    // winkel op de hoek
    R(372, 262, 40, 34, '#54402f'); R(370, 258, 44, 6, '#8c3b2e'); for (let i = 0; i < 6; i++) R(371 + i * 8, 262, 4, 4, '#d9d2bd'); R(376, 270, 18, 16, '#d79a48'); R(398, 270, 10, 26, '#2f2318');
    // lifttorens
    for (const a of TOR) { R(a, 66, 34, STRAAT - 66, '#7d7565'); R(a, STRAAT, 34, 82, '#2a2d2b'); R(a - 3, 62, 40, 5, '#a69c86'); R(a - 3, 62, 40, 1, '#cfc5ab'); R(a + 3, 78, 28, 296, '#262b2e'); R(a + 8, 78, 18, 296, '#0c0f12'); R(a + 12, 78, 1, 296, '#2f363a'); R(a + 21, 78, 1, 296, '#2f363a'); for (let y = 84; y < 372; y += 6) R(a + 8, y, 18, 1, '#11161a'); }
  }
  const LANTAARN = [40, 430, 510, 1130, 1212, 1622];
  function bouw() {
    s.clearRect(0, 0, W, H); c = s; zaad = 7;
    // lucht en skyline
    for (let y = 0; y < STRAAT; y++) R(0, y, W, 1, `rgb(${12 + y * .07 | 0},${22 + y * .13 | 0},${34 + y * .13 | 0})`);
    for (const [f, k, min, max] of [[0, '#16293a', 90, 190], [1, '#112130', 60, 150]]) { let x = -10; while (x < W) { const b = 22 + rn() * 40, h = min + rn() * (max - min); R(x, STRAAT - h, b, h, k); if (rn() > .6) R(x + b / 2, STRAAT - h - 10, 1, 10, k); for (let i = 3; i < b - 3; i += 5) for (let j = 6; j < h - 6; j += 7) if (rn() > (f ? .8 : .86)) R(x + i, STRAAT - h + j, 2, 3, rn() > .3 || oud ? '#c08a3e' : '#4f9a9e'); x += b + rn() * 6; } }
    // grond
    R(0, STRAAT, W, H - STRAAT, '#15120f'); for (let i = 0; i < 950; i++) R(rn() * W, STRAAT + 10 + rn() * (H - STRAAT), 2 + rn() * 5, 1, rn() > .5 ? '#1e1915' : '#0f0d0b');
    for (let i = 0; i < 5; i++) { R(0, STRAAT + 62 + i, KX - 8, 1, i === 0 ? '#4a4f4c' : '#2c302e'); R(KX + 528, STRAAT + 44 + i, W, 1, i === 0 ? '#5c4a35' : '#33291e'); }
    R(0, STRAAT - 4, W, 10, '#23292c'); R(0, STRAAT - 4, W, 1, '#4d5a5e'); R(0, STRAAT + 1, W, 5, '#1a2023');
    // gebouw
    const bx = KX - 8, bw = 536; R(bx, 78, bw, STRAAT - 78, '#8a8170'); R(bx, STRAAT, bw, 82, '#2f3230'); R(bx - 6, 74, bw + 12, 6, '#a69c86'); R(bx - 6, 74, bw + 12, 1, '#cfc5ab'); R(bx - 3, 80, bw + 6, 2, '#5f594d');
    for (let y = 86; y < STRAAT; y += 8) { R(bx, y, 6, 1, '#6d6658'); R(bx + bw - 6, y, 6, 1, '#6d6658'); }
    // koepel en fronton
    const m = KX + 260; for (let i = 0; i < 30; i++) { const b = Math.sqrt(1 - (i / 30) ** 2) * 46; R(m - b, 46 - i, b * 2, 1, '#3f6f68'); R(m - b, 46 - i, b * .55, 1, '#5a8f86'); R(m + b * .5, 46 - i, b * .5, 1, '#2b4f4b'); } for (const a of [-28, -14, 0, 14, 28]) for (let i = 0; i < 28; i++) R(m + a * Math.sqrt(1 - (i / 30) ** 2), 46 - i, 1, 1, '#2f5a55');
    R(m - 50, 47, 100, 4, '#a69c86'); R(m - 46, 51, 92, 18, '#7a7263'); for (let i = 0; i < 9; i++) { R(m - 43 + i * 10, 51, 5, 18, '#a69c86'); R(m - 38 + i * 10, 53, 4, 15, '#d79a48'); } R(m - 60, 69, 120, 5, '#b5ab93'); R(m - 4, 10, 8, 7, '#a69c86'); R(m, -2, 1, 13, '#d5cbb0');
    for (const a of [-190, -120, 120, 190]) { R(m + a - 9, 62, 18, 12, '#6d6658'); R(m + a - 11, 60, 22, 2, '#a69c86'); }
    buurpanden(); for (const k in KAMERS) INR[k](kamer(k));
    // straatmeubilair
    for (const x of LANTAARN) { R(x, 246, 2, 52, '#20282b'); R(x - 7, 244, 16, 2, '#20282b'); R(x - 8, 246, 5, 3, '#ffd08a'); R(x + 5, 246, 5, 3, '#ffd08a'); }
    for (const a of [2, 1590]) { R(a + 18, 282, 34, 9, '#28343a'); R(a + 24, 276, 20, 7, '#1c262b'); R(a + 26, 277, 7, 5, '#5b8790'); R(a + 35, 277, 7, 5, '#5b8790'); R(a + 21, 290, 6, 5, '#0c0f10'); R(a + 42, 290, 6, 5, '#0c0f10'); }
    // licht per kamer
    c = lichtlaag; lichtlaag.clearRect(0, 0, W, H);
    for (const k in KAMERS) { const q = KAMERS[k], n = q.w > 200 ? 3 : 1; lichtlaag.save(); lichtlaag.beginPath(); lichtlaag.rect(q.x, q.y, q.w, q.h); lichtlaag.clip(); lichtlaag.fillStyle = 'rgba(5,10,18,.40)'; lichtlaag.fillRect(q.x, q.y, q.w, q.h); lichtlaag.restore(); }
  }

  // ---------- mensen ----------
  const HUID = ['#e8c39e', '#c99872', '#8f5f3f', '#6a4429', '#d9a883'], HAAR = ['#2a1c14', '#5a3a1e', '#8c8478', '#b98a45', '#151515', '#7a2f1f'];
  const mensen = [], anderen = new Map(), zaal = { raad: [], staat: [] }; let ik = null, Z = {};
  const uiterlijk = z => ({ huid: HUID[z % 5], haar: HAAR[(z / 7 | 0) % 6], lang: (z / 41 | 0) % 2, hoed: (z / 97 | 0) % 5 === 0 });
  const nm = (k, x, o) => { const q = KAMERS[k]; const p = { v: verd(k), k, x: q.x + (x ?? 30 + Math.random() * (q.w - 60)), doel: null, st: null, w: Math.random() * 4, f: Math.random() * 9, r: 1, diep: Math.random() * 7, snel: 20 + Math.random() * 18, ...o }; mensen.push(p); return p; };
  const BODES = ['hal', 'hal', 'pers', 'kaart', 'int', 'bank', 'def', 'kaart', 'hal', 'fin', 'bin', 'bui'];
  const PAKKEN = ['#3f4a55', '#5a3b3b', '#39453a', '#5b5340'];
  function bevolk(min) {
    const gast = mensen.find(p => p.gast); mensen.length = 0; for (const L of liften) if (L.wie !== ik) L.wie = null; const PAK = { def: '#4c5a3c', bui: '#2d4a66', fin: '#5a4a2a', bin: '#6a3a2c', int: '#2a2f3c' };
    for (const p of ['bui', 'def', 'fin', 'bin', 'int']) nm(p, null, { ...uiterlijk(min?.[p]?.gezicht ?? p.charCodeAt(0) * 991), pak: PAK[p], min: 1, kt: p }); nm('bank', 50, { ...uiterlijk(min?.bank?.gezicht ?? 5123), pak: '#20262c', min: 1, kt: 'bank' });
    // vaste medewerkers die je bevelen opschrijven
    nm('kabinet', 122, { ...uiterlijk(min?.gastheer ?? 2741), pak: min?.gastheer ? '#23232b' : '#3b4a5c', wacht: 1, kt: 'kabinet', map: !min?.gastheer, sjerp: min?.gastheer ? staat.kleur : null, diep: 5, r: -1 }); nm('kaart', 26, { ...uiterlijk(918), pak: '#4c5a3c', wacht: 1, kt: 'kaart', pet: 1, diep: 5 }); nm('pers', 66, { ...uiterlijk(4410), pak: '#6b2f4a', wacht: 1, kt: 'pers', map: 1, diep: 5 }); nm('hal', 262, { ...uiterlijk(1312), pak: '#5a2f2b', wacht: 1, kt: 'hal', pet: 1, diep: 3 });
    nm('raad', 136, { ...uiterlijk(6613), pak: '#2f5f74', wacht: 1, kt: 'raad', map: 1, diep: 3 }); nm('staat', 136, { ...uiterlijk(7177), pak: '#20262c', wacht: 1, kt: 'staat', diep: 3, r: -1 });
    BODES.forEach((k, i) => nm(k, null, { ...uiterlijk(i * 7919 + 13), pak: PAKKEN[i % 4], bode: 1, map: i % 3 === 0 }));
    nm('hal', 300, { ...uiterlijk(77), pak: '#1f3a5a', wacht: 1, pet: 1, diep: 1 }); nm('hal', 324, { ...uiterlijk(311), pak: '#1f3a5a', wacht: 1, pet: 1, diep: 1 });
    for (let i = 0; i < 4; i++) nm('hal', null, { ...uiterlijk(i * 3571 + 5), pak: PAKKEN[(i + 1) % 4], v: 1, x: [390, 470, 1160, 1260][i], bode: 1, straat: 1, hoed: true }); if (gast) mensen.push(gast);
  }
  // Buiten ligt de stoep lager dan de vloer binnen.
  function voetY(p) { if (p.l || ['in', 'rit', 'uit'].includes(p.st)) return p.y; const b = GR[p.v] - 13 + p.diep; if (p.v !== 1) return b; const x = p.x, bin = (a, z) => x >= a && x <= z ? 0 : Math.min(Math.abs(x - a), Math.abs(x - z)); const d = Math.min(bin(KX - 42, KX + 562), bin(76, 364), bin(1288, 1576)); return b + Math.min(14, d * 1.1); }
  function mens(p, y0) {
    const y = y0 | 0, x = p.x | 0, loop = p.loopt, st = loop ? Math.floor(p.f * (p.snel > 60 ? 11 : 7)) % 4 : 0;
    R(x - 4, y, 9, 1, 'rgba(0,0,0,.35)'); const b = tint(p.pak, .6); R(x - 2 + (st === 1 ? -1 : 0), y - 7, 2, 7, b); R(x + 1 + (st === 3 ? 1 : 0), y - 7, 2, 7, b); const w = loop && st % 2 ? 1 : 0;
    R(x - 3, y - 16 - w, 7, 10, p.pak); R(x - 3, y - 16 - w, 1, 10, tint(p.pak, 1.35)); R(x, y - 16 - w, 1, 5, '#d9d2bd'); if (p.min) R(x, y - 15 - w, 1, 4, '#a02f2a'); if (p.sjerp) for (let i = 0; i < 7; i++) R(x - 3 + i, y - 16 - w + i, 1, 2, p.sjerp); R(x - 4, y - 15 - w, 1, 7, tint(p.pak, .8)); R(x + 4, y - 15 - w, 1, 7, tint(p.pak, .8)); if (p.map) R(x + (p.r > 0 ? 3 : -5), y - 11 - w, 4, 5, '#d9d2bd');
    R(x - 2, y - 22 - w, 5, 6, p.huid); R(x - 2, y - 23 - w, 5, 2, p.haar); if (p.lang) { R(x - 3, y - 22 - w, 1, 5, p.haar); R(x + 3, y - 22 - w, 1, 5, p.haar); } R(x + (p.r > 0 ? 1 : -1), y - 20 - w, 1, 1, '#1a1210'); if (Z.masker) R(x - 2, y - 19 - w, 5, 3, '#e6ece8'); if (p.pet) { R(x - 3, y - 24 - w, 7, 2, '#14283e'); R(x - 1, y - 24 - w, 3, 1, '#c9a24b'); } if (p.hoed && !p.pet) { R(x - 4, y - 23 - w, 9, 1, '#26211c'); R(x - 2, y - 26 - w, 5, 3, '#26211c'); }
    if (p === ik) { const h = y - 33 - w + Math.round(Math.sin(t * 4)); R(x - 2, h, 5, 1, '#ffd98a'); R(x - 1, h + 1, 3, 1, '#ffd98a'); R(x, h + 2, 1, 1, '#ffd98a'); }
  }
  // ---------- liften ----------
  const liften = LX.map(x => ({ x, y: GR[1], naar: 1, o: 0, wie: null }));
  function beweegLift(L, dt) { const d = GR[L.naar] - L.y; if (Math.abs(d) > .6) { if (L.o > 0) L.o = Math.max(0, L.o - dt * 5); else L.y += Math.sign(d) * Math.min(Math.abs(d), 175 * dt); } else { L.y = GR[L.naar]; L.o = L.wie && L.wie.st ? Math.min(1, L.o + dt * 5) : Math.max(0, L.o - dt * 3); } }
  function tekenLiften() {
    for (const L of liften) {
      const x = L.x - 9, y = L.y - 17; R(L.x, 78, 1, Math.max(0, y - 105), '#59646a'); R(x, y - 28, 18, 28, '#5a4a34'); R(x + 1, y - 27, 16, 26, '#a5814e'); R(x + 1, y - 27, 16, 3, '#ffe2a0'); R(x + 1, y - 13, 16, 1, '#7a5c34'); R(x, y, 18, 2, '#2c2418');
      for (const p of [...mensen, ...(ik ? [ik] : [])]) if (p.st && p.st !== 'wacht' && liften[p.lf] === L) mens(p, p.y); for (const p of anderen.values()) if (p.l && Math.abs(p.x - L.x) < 60) { if (Math.abs(p.y - (L.y - 16)) > 3) { R(x + 1, p.y - 27, 16, 27, '#a5814e'); R(x + 1, p.y - 27, 16, 3, '#ffe2a0'); } mens({ ...p, x: L.x, loopt: false }, p.y); }
      for (let v = 0; v < 4; v++) { const b = GR[v], hier = Math.abs(L.y - b) < 1 ? L.o : 0; R(x - 5, b - 17, 28, 17, '#3d3a34'); R(x - 5, b - 17, 28, 1, '#6a6356'); R(x - 5, b - 3, 28, 3, '#23211d'); R(x - 2, b - 47, 2, 30, '#8a7a56'); R(x + 18, b - 47, 2, 30, '#8a7a56'); R(x - 2, b - 48, 22, 2, '#b8a26a'); const n = Math.round(9 * (1 - hier)); for (let i = 0; i < n; i += 2) { R(x + i, b - 46, 1, 29, '#8f8260'); R(x + 17 - i, b - 46, 1, 29, '#8f8260'); } if (n) for (const j of [38, 28]) { R(x, b - j, n, 1, '#8f8260'); R(x + 18 - n, b - j, n, 1, '#8f8260'); } R(x + 7, b - 53, 4, 3, hier > 0 || Math.abs(L.y - b) < 20 ? '#ffd27a' : '#4a3a22'); }
    }
  }
  // ---------- deuren ----------
  const DEUREN = [[3, KX - 4], [3, KX + 171], [3, KX + 349], [3, KX + 524], [2, KX - 4], [2, KX + 171], [2, KX + 349], [2, KX + 524], [1, KX - 4], [1, KX + 171], [1, KX + 524], [0, KX - 4], [0, KX + 259], [0, KX + 524], [1, KX - 42, 1], [1, KX + 562, 1], [1, 360, 1], [1, 1292, 1]].map(([v, x, groot]) => ({ v, x, groot, o: 0 }));
  const ieder = () => [...mensen, ...anderen.values(), ...(ik ? [ik] : [])];
  let nuIeder = []; function beweegDeur(d, dt) { if (d === DEUREN[0]) nuIeder = ieder(); const open_ = nuIeder.some(p => p.v === d.v && !p.l && Math.abs(p.x - d.x) < 17 && (p.loopt || Math.abs(p.x - d.x) < 9)); d.o = Math.max(0, Math.min(1, d.o + (open_ ? 6 : -4) * dt)); }
  function tekenDeur(d) { const b = GR[d.v], h = d.groot ? 44 : 38, y = b - 8 - h, x = d.x - 9, k = d.groot ? '#3f5a56' : '#6b4226', n = Math.round(8 * (1 - d.o)); R(x - 1, y - 2, 20, h + 3, '#2a1d14'); R(x, y - 1, 18, 1, '#a98443'); R(x + 1, y, 16, h, d.o > .05 ? '#7a5a34' : '#120c08'); if (d.o > .05) R(x + 1, y + h - 6, 16, 6, '#8a6a42'); if (n) { R(x + 1, y, n, h, k); R(x + 17 - n, y, n, h, k); R(x + 1, y, 1, h, tint(k, 1.5)); R(x + 16, y, 1, h, tint(k, .6)); if (n > 5) { R(x + 3, y + 4, n - 4, 11, tint(k, .75)); R(x + 3, y + 19, n - 4, h - 24, tint(k, .75)); R(x + 19 - n, y + 4, n - 4, 11, tint(k, .75)); R(x + 19 - n, y + 19, n - 4, h - 24, tint(k, .75)); R(x + n - 1, y + 20, 1, 3, '#e0b65a'); R(x + 18 - n, y + 20, 1, 3, '#e0b65a'); } } }
  // ---------- lopen ----------
  // Eén manier van bewegen voor iedereen: naar de lift, instappen, uitstappen, doorlopen.
  function stap(p, dt) {
    p.f += dt; p.loopt = false;
    if (p.st) {
      const L = liften[p.lf]; if (p.st === 'wacht') { if (!L.wie || (p === ik && L.wie !== p && L.wie.st === 'wacht')) L.wie = p; if (L.wie !== p) return; L.naar = p.v; if (Math.abs(L.y - GR[p.v]) < .6 && L.o > .9) { p.y = voetY(p); p.st = 'in'; p.t = 0; } return; }
      if (p.st === 'in') { p.t += dt * 6; p.y += (L.y - 18 - p.y) * Math.min(1, p.t); if (p.t >= 1) { p.st = 'rit'; L.naar = p.doel ? p.doel.v : p.v; } return; }
      if (p.st === 'rit') { p.y = L.y - 18; if (Math.abs(L.y - GR[L.naar]) < .6 && L.naar === (p.doel ? p.doel.v : L.naar) && L.o > .9) { p.v = L.naar; p.st = 'uit'; p.t = 0; } return; }
      p.t += dt * 6; p.y += (GR[p.v] - 13 + p.diep - p.y) * Math.min(1, p.t); if (p.t >= 1) { p.st = null; p.lf = undefined; if (L.wie === p) L.wie = null; if (p.doel && p.doel.v === p.v && Math.abs(p.doel.x - p.x) < 1) klaarMet(p); } return;
    }
    let tx = null; if (p.ctl) { tx = p.x + p.ctl * 40; } else if (p.doel) { if (p.doel.v === p.v) tx = p.doel.x; else { p.lf ??= LX.map((x, i) => [Math.abs(p.x - x) + Math.abs(p.doel.x - x), i]).sort((a, b) => a[0] - b[0])[0][1]; tx = LX[p.lf]; } } if (tx === null) return;
    const d = tx - p.x, ver = p === ik && !p.ctl && Math.abs(d) > 150 ? 1.7 : 1, s_ = Math.min(Math.abs(d), (p === ik ? (p.staf ? 48 : 122) * ver : p.snel) * dt); if (Math.abs(d) > .4) { p.r = Math.sign(d); p.loopt = true; const [lo, hi] = p.v === 1 ? [100, 1552] : [LX[0], LX[1]]; p.x = Math.max(lo, Math.min(hi, p.x + p.r * s_)); if (p.ctl) return; }
    if (Math.abs(tx - p.x) <= .6) { p.x = tx; if (p.doel.v === p.v) klaarMet(p); else { p.st = 'wacht'; p.loopt = false; } }
  }
  function klaarMet(p) { const na = p.na; p.doel = null; p.na = null; p.loopt = false; na?.(); }
  function beweeg(p, dt) {
    if (p.wacht) { p.f += dt; if (ik && p.kt && p.v === ik.v && Math.abs(p.x - ik.x) < 60) p.r = Math.sign(ik.x - p.x) || 1; return; }
    if (p.kt && ik && ik.v === p.v && (Math.abs(ik.x - p.x) < 46 || (ik.doel?.v === p.v && Math.abs(ik.doel.x - p.x) < 40))) { p.doel = null; p.loopt = false; p.r = Math.sign(ik.x - p.x) || 1; return; } // je minister blijft staan als jij eraan komt
    if (!p.doel && !p.st) { p.loopt = false; p.w -= dt; if (p.w > 0) return; p.w = 2 + Math.random() * 7; if (p.straat) p.doel = { v: 1, x: Math.random() > .5 ? 380 + Math.random() * 120 : 1130 + Math.random() * 150 }; else if (p.bode) { const k = BODES[Math.random() * BODES.length | 0], q = KAMERS[k]; p.doel = { v: verd(k), x: q.x + 24 + Math.random() * (q.w - 48) }; } else { const q = KAMERS[p.k]; p.doel = { v: p.v, x: q.x + 26 + Math.random() * (q.w - 52) }; } if (p.straat && p.doel && (p.x < KX) !== (p.doel.x < KX)) p.w = 1; }
    stap(p, dt);
  }
  const zitNeer = p => p.ai && p.zit && Math.abs(p.tx - p.x) < 1.5;
  function volg(p, dt) { p.f += dt; if (p.ai) { const d = p.tx - p.x; p.loopt = Math.abs(d) > 1; if (p.loopt) { p.r = Math.sign(d); p.x += p.r * Math.min(Math.abs(d), 26 * dt); } else if (ik && ik.v === 1 && Math.abs(ik.x - p.x) < 30) p.r = Math.sign(ik.x - p.x) || 1; return; } const d = p.nx - p.x; p.loopt = !p.l && Math.abs(d) > 1.2; p.y = p.ny; if (Math.abs(d) > 160) p.x = p.nx; else p.x += d * Math.min(1, dt * 7); if (Math.abs(d) > 1) p.r = Math.sign(d); }
  const kamerBij = p => Object.keys(KAMERS).find(k => verd(k) === p.v && p.x >= KAMERS[k].x - 3 && p.x <= KAMERS[k].x + KAMERS[k].w + 3) || null;
  let bijWie = null; const kontakt = k => k.startsWith('p:') ? anderen.get(k.slice(2)) : mensen.find(p => p.kt === k);
  function nabijheid() { let n = null, best = 26; if (!ik.st) for (const p of mensen) if (p.kt && p.v === ik.v && Math.abs(p.x - ik.x) < best) { best = Math.abs(p.x - ik.x); n = p.kt; } if (!ik.st) for (const p of anderen.values()) if (!p.staf_ && !p.l && p.v === ik.v && !ik.staf && Math.abs(voetY(p) - voetY(ik)) < 20 && Math.abs(p.x - ik.x) < Math.min(20, best)) { best = Math.abs(p.x - ik.x); n = 'p:' + p.id; } if (n !== bijWie) { bijWie = n; api.opNabij?.(n); } }
  // ---------- de zalen met mensen op de banken ----------
  function zalen() {
    for (const k of ['raad', 'staat']) { const q = KAMERS[k], vy = q.y + q.h - 17; zaal[k].slice(0, 12).forEach((z, i) => { const rij = i % 6 < 3 ? 0 : 1, li = i < 6, n = i % 3, x = (li ? q.x + 13 + 30 - rij * 8 + n * 27 : q.x + q.w - 13 - 84 + n * 27) | 0, y = vy - 14 + rij * 13, u = uiterlijk(z.g || 1), op = z.st === 'voor' || z.st === 'trouw';
      const a_ = z.land && anderen.get('ai:' + z.land); if (z.leeg || (a_ && !zitNeer(a_))) { R(x - 3, y - 8, 7, 8, '#3a2c20'); return; } const pk = z.kleur || PAKKEN[(z.g || 1) % 4]; R(x - 4, y - 9, 9, 9, pk); R(x - 4, y - 9, 1, 9, tint(pk, 1.4)); R(x, y - 9, 1, 5, '#d9d2bd'); R(x - 2, y - 15, 5, 6, u.huid); R(x - 2, y - 16, 5, 2, u.haar); if (u.lang) { R(x - 3, y - 15, 1, 5, u.haar); R(x + 3, y - 15, 1, 5, u.haar); } R(x + (li ? 1 : -1), y - 13, 1, 1, '#1a1210'); if (op && Math.sin(t * .7 + i * 2) > .75) { R(x + 5, y - 17, 2, 8, pk); R(x + 5, y - 19, 2, 2, u.huid); }
      R(x - 5, y - 1, 11, 4, '#1b1511'); R(x - 4, y, 9, 2, z.st === 'voor' || z.st === 'trouw' ? '#74b894' : z.st === 'tegen' || z.st === 'tegen je' ? '#d2553d' : '#a98443'); }); }
  }
  // ---------- wat er aan het gebouw te zien is ----------
  const figuur = (x, y, pak, i, hop = 0) => { R(x - 2, y - 13 - hop, 5, 13, pak); R(x - 1, y - 17 - hop, 4, 4, HUID[i % 5]); };
  function achter() { // op het dak en achter het gebouw
    if (Z.kraan) for (let n = 0; n < Z.kraan.n; n++) { const x = KX + 70 + n * 330; R(x, 6, 3, 60, '#c98a2e'); for (let i = 8; i < 64; i += 6) R(x - 1, i, 5, 1, '#8f5f1e'); const a = Math.sin(t * .25 + n) * 8; R(x - 18, 8, 78, 2, '#c98a2e'); R(x - 18, 6, 9, 7, '#4a4f4c'); R(x + 34 + a, 10, 1, 24, '#8a8f8c'); R(x + 29 + a, 34, 11, 6, '#7a6a52'); }
    if (Z.antenne) for (let n = 0; n < Z.antenne.n; n++) { const x = KX + 24 + n * 26; R(x, 40, 1, 34, '#9aa7ad'); for (let i = 0; i < 4; i++) R(x - 5 + i, 44 + i * 6, 11 - i * 2, 1, '#9aa7ad'); if (Math.sin(t * 3 + n * 2) > .4) R(x, 38, 1, 2, '#ff5a42'); }
    if (Z.oorlog) for (const [x, f] of [[KX + 30, .5], [KX + 494, -.4]]) { R(x - 5, 66, 10, 8, '#2f3538'); g.save(); g.globalCompositeOperation = 'lighter'; const a = -Math.PI / 2 + Math.sin(t * .5 + f * 9) * .7; const G = g.createLinearGradient(x, 66, x + Math.cos(a) * 170, 66 + Math.sin(a) * 170); G.addColorStop(0, 'rgba(210,230,255,.38)'); G.addColorStop(1, 'rgba(210,230,255,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(x, 66); g.lineTo(x + Math.cos(a - .09) * 170, 66 + Math.sin(a - .09) * 170); g.lineTo(x + Math.cos(a + .09) * 170, 66 + Math.sin(a + .09) * 170); g.fill(); g.restore(); }
    if (Z.goud) for (let i = 0; i < 30; i++) { const b = Math.sqrt(1 - (i / 30) ** 2) * 46; R(KX + 260 - b, 46 - i, b * 2, 1, '#b8872c'); R(KX + 260 - b, 46 - i, b * .55, 1, '#dcae4a'); R(KX + 260 + b * .5, 46 - i, b * .5, 1, '#8a6220'); }
    if (Z.vlaggen) (Z.vlaggen.wie || []).forEach((w, i) => { const x = KX + 134 + i * 26 + (i > 1 ? 172 : 0), k = api.landkleur?.(w) || '#5b8fb8'; R(x, 48, 1, 26, '#c9b98a'); for (let j = 0; j < 14; j++) R(x + 1 + j, 49 + Math.sin(t * 4 + j * .5 + i) * 1.2, 1, 8, j % 7 < 4 ? k : tint(k, .82)); });
    if (Z.schade) for (let n = 0; n < Z.schade.n; n++) { const x = KX + 424 - n * 330; for (let i = 0; i < 16; i++) R(x - 22 + i * 2.6 + (i * 7 % 5), 60 + (i * 11 % 9), 7, 16 - (i * 5 % 9), i % 3 ? '#17130f' : '#2b231c'); for (let i = 0; i < 9; i++) { const y = (t * 13 + i * 9) % 78; g.fillStyle = `rgba(60,58,56,${.5 - y / 170})`; g.fillRect(x + Math.sin(i * 3 + t) * 5 + y * .22 - 4, 60 - y, 8 + y * .15, 7 + y * .1); } if (Math.sin(t * 11) > -.3) R(x - 3, 70, 7, 4, '#f0843a'); }
  }
  function straatleven() {
    const S_ = STRAAT - 1;
    if (Z.dicht) { for (let i = 0; i < 4; i++) R(374, 269 + i * 5, 22, 3, i % 2 ? '#8a6a42' : '#6f5434'); R(396, 268, 13, 28, '#6f5434'); R(394, 276, 17, 3, '#8a6a42'); }
    if (Z.kraam) for (let i = 0; i < Z.kraam.n; i++) { const x = 420 + i * 26 + (Z.rij ? 0 : 0); R(x, 280, 20, 3, '#8a6a42'); R(x + 1, 283, 1, 14, '#5a4228'); R(x + 18, 283, 1, 14, '#5a4228'); for (let j = 0; j < 5; j++) R(x - 1 + j * 4.4, 268, 5, 6, j % 2 ? '#ded6c0' : ['#a02f2a', '#2f6a78', '#3f8f68'][i]); for (let j = 0; j < 5; j++) R(x + 2 + j * 3, 277, 3, 3, ['#d9a63a', '#a02f2a', '#5a8c4c'][(i + j) % 3]); }
    if (Z.rij) for (let i = 0; i < 9; i++) figuur(416 + i * 9, S_ + (i % 3), ['#4a4238', '#5a4a44', '#3c4446'][i % 3], i * 3 + 1, Math.sin(t * 1.5 + i) > .9 ? 1 : 0);
    if (Z.goud) { const x = 1168; R(x - 16, 292, 32, 6, '#a69c86'); R(x - 13, 290, 26, 3, '#4f9ab0'); R(x - 2, 276, 4, 15, '#a69c86'); for (let i = 0; i < 14; i++) { const q = (t * 1.6 + i / 14) % 1; R(x + (i % 2 ? 1 : -1) * q * 12, 275 - Math.sin(q * 3.1) * 9 + q * 15, 1, 2, '#bfe6f0'); } }
    if (Z.beeld) for (let i = 0; i < Z.beeld.n; i++) { const x = 1274 - i * 22; R(x - 7, 288, 14, 10, '#8a8170'); R(x - 6, 286, 12, 2, '#b5ab93'); R(x - 3, 268, 6, 18, '#6f8a78'); R(x - 2, 263, 4, 5, '#7f9a88'); R(x + 3, 262, 2, 10, '#6f8a78'); }
    if (Z.tank) { const x = 1186; R(x - 18, 288, 38, 8, '#4a5238'); R(x - 20, 292, 42, 6, '#23271c'); for (let i = 0; i < 6; i++) R(x - 17 + i * 7, 293, 4, 4, '#5a6248'); R(x - 9, 281, 20, 7, '#58624a'); R(x - 30, 283, 22, 2, '#3a4230'); figuur(x + 2, 283, '#4c5a3c', 2); }
    if (Z.oorlog) for (const x of [KX - 58, KX + 566]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j > 1 ? 1 : 0); i++) { R(x + i * 6 + (j % 2) * 3, 293 - j * 4, 6, 4, '#a08a5e'); R(x + i * 6 + (j % 2) * 3, 296 - j * 4, 6, 1, '#6d5c3a'); }
    if (Z.trofee) for (const [x, f] of [[KX - 76, -1], [KX + 592, 1]]) { R(x - 7, 291, 15, 3, '#5a4228'); R(x - 5 + (f > 0 ? 3 : -5), 287, 18, 3, '#5b666b'); for (const a of [-4, 5]) { g.fillStyle = '#3c2c1c'; g.beginPath(); g.arc(x + a, 295, 4, 0, 7); g.fill(); } }
    if (Z.dozen) for (let i = 0; i < 6; i++) { const x = 1140 + (i % 4) * 10, y = 290 - (i / 4 | 0) * 8; R(x, y, 9, 8, '#a5814e'); R(x, y + 3, 9, 1, '#d9c08a'); }
    if (Z.camera) { const p = 1130 + (Math.sin(t * .22) + 1) * 66, f = Math.cos(t * .22) > 0 ? 1 : -1; figuur(p, S_ + 2, '#1f3a5a', 1); R(p - 3, S_ - 17, 7, 2, '#14283e'); R(p + f * 11 - 4, S_ - 5, 9, 4, '#3a2a1c'); R(p + f * 16 - 1, S_ - 8, 4, 4, '#3a2a1c'); R(p + f * 11 - 4, S_ - 1, 1, 3, '#3a2a1c'); R(p + f * 11 + 3, S_ - 1, 1, 3, '#3a2a1c'); for (const x of [KX - 42, KX + 556]) { R(x, 236, 6, 3, '#20282b'); if (Math.sin(t * 5) > 0) R(x + 1, 237, 1, 1, '#ff4a3a'); } }
    if (Z.straling) { for (let i = 0; i < 3; i++) { R(KAMERS.int.x + 232 - i * 9, 352, 8, 11, '#c9a92e'); R(KAMERS.int.x + 232 - i * 9, 356, 8, 2, '#1c1a10'); } }
    if (Z.kaarsen) for (let i = 0; i < 10; i++) { R(KX - 66 - i * 5, 294 - (i % 3), 2, 4 + (i % 3), '#d9d2bd'); if (Math.sin(t * 9 + i * 3) > -.7) R(KX - 66 - i * 5, 292 - (i % 3), 1, 2, '#ffc45a'); }
    if (Z.feest) { for (const [a, b] of [[430, 510], [1130, 1212]]) for (let i = 0; i < 13; i++) { const x = a + (b - a) * i / 12; R(x, 250 + Math.sin(i / 12 * 3.14) * 9, 4, 5, [staat.kleur, '#ded6c0', '#d2553d'][i % 3]); } for (let i = 0; i < 10; i++) { const x = i % 2 ? 490 - i * 6 : 1134 + i * 7, h = Math.abs(Math.sin(t * 4 + i)) * 2; figuur(x, S_ + i % 4, ['#4a5560', '#6a3a34', '#3f6a54'][i % 3], i, h); R(x + 4, S_ - 24 - h, 1, 12, '#8a6a42'); R(x + 5, S_ - 24 - h, 7, 5, staat.kleur); } }
    if (Z.betoging) { const n = Math.min(22, Math.round(Math.max(4, 48 - staat.steun) * .8)); for (let i = 0; i < n; i++) { const x = i % 2 ? KX - 56 - i * 5 : KX + 572 + i * 5, y = S_ + (i * 7 % 5), hop = Math.abs(Math.sin(t * 5 + i)) * 2; figuur(x, y, ['#4a5560', '#6a3a34', '#3c4a3c', '#5a4a34'][i % 4], i, hop); if (i % 3 === 0) { R(x + 4, y - 26 - hop, 1, 16, '#8a6a42'); R(x - 2, y - 31 - hop, 12, 7, '#d9d2bd'); R(x, y - 29 - hop, 8, 1, '#a02f2a'); R(x, y - 27 - hop, 6, 1, '#a02f2a'); } }
      if (Z.betoging.n > 1) for (const x of [KX - 104, KX + 626]) { R(x - 5, 287, 10, 12, '#4a3a2e'); for (let i = 0; i < 6; i++) R(x - 4 + i * 1.5, 286 - Math.abs(Math.sin(t * 9 + i * 2)) * 9, 2, 9, i % 2 ? '#ffb03a' : '#f0622a'); for (let i = 0; i < 4; i++) R(x - 28 + i * 5, 288 + i % 2 * 4, 13, 3, '#6b4f30'); } }
  }
  function voor_licht() { if (Z.betoging?.n > 1) for (const x of [KX - 104, KX + 626]) gloed(x, 282, 38, [255, 120, 40], .5 + Math.sin(t * 12) * .1); if (Z.kaarsen) gloed(KX - 88, 292, 34, [255, 190, 90], .35); if (Z.goud) { gloed(KX + 260, 30, 70, [255, 210, 110], .4); gloed(1168, 284, 34, [130, 220, 240], .35); } }
  // ---------- naambordjes, tekstballonnen en de knop om iemand aan te spreken ----------
  const bordjes = new Map(), ballon = {}; const bordje = (id, kl) => { let e = bordjes.get(id); if (!e) { e = document.createElement('div'); e.className = kl; labels.append(e); bordjes.set(id, e); } return e; };
  const zetBij = (e, p, dy) => { const [a, b] = naarScherm(p.x, voetY(p) - dy); e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-100%)`; };
  function borden() {
    const gezien = new Set(), staan = []; for (const p of [...anderen.values(), ...(ik ? [ik] : [])]) { if (p !== ik && !p.staf_ && p.naam && !zitNeer(p)) { const e = bordje('n' + p.id, 'naamlabel'); if (e.textContent !== p.naam) e.textContent = p.naam; const br = p.naam.length * 4.2 + 8, [sx] = naarScherm(p.x, 0); let rij = 0; while (staan.some(q => q.rij === rij && Math.abs(q.x - sx) < q.br + br)) rij++; staan.push({ x: sx, br, rij }); zetBij(e, p, 27 + rij * 23 / cam.z); gezien.add('n' + p.id); } const b = ballon[p.id]; if (b && b.t > Date.now()) { const e = bordje('b' + p.id, 'ballon'); if (e.textContent !== b.tekst) e.textContent = b.tekst; zetBij(e, p, p === ik ? 38 : 34); gezien.add('b' + p.id); } }
    for (const [k, b] of Object.entries(ballon)) if (k.startsWith('k:') && b.t > Date.now()) { const p = kontakt(k.slice(2)); if (p) { const e = bordje('b' + k, 'ballon'); if (e.textContent !== b.tekst) e.textContent = b.tekst; zetBij(e, p, 30); gezien.add('b' + k); } }
    for (const [id, e] of bordjes) if (!gezien.has(id)) { e.remove(); bordjes.delete(id); }
    if (bijWie && !actief && ik) { const p = kontakt(bijWie); spreek.hidden = !p; if (p) zetBij(spreek, p, 30); } else spreek.hidden = true;
  }
  const spreek = document.createElement('button'); spreek.id = 'spreek'; spreek.hidden = true; const spreekAan = () => { if (!bijWie) return; if (bijWie.startsWith('p:')) { const p = kontakt(bijWie); if (p) api.opMens?.({ id: p.id, naam: p.naam, p, leider: true, land: p.land || null }); } else api.opKamer?.(bijWie); }; spreek.onclick = spreekAan;
  const loopApi = {
    // de leider (of een infiltrant) verschijnt in het gebouw
    kom(o) { if (!spreek.isConnected) labels.append(spreek); for (const q in ballon) delete ballon[q]; if (!o) { ik = null; return; } const k = o.kamer || 'kabinet', q = KAMERS[k]; if (ik?.lf !== undefined && liften[ik.lf].wie === ik) liften[ik.lf].wie = null; ik = { id: 'ik', v: verd(k), x: q.x + (o.x ?? 60), st: null, doel: null, f: 0, r: 1, diep: 4, snel: 92, ...uiterlijk(o.gezicht || 0), hoed: false, pak: o.staf ? PAKKEN[o.gezicht % 4] : '#23232b', sjerp: o.staf ? null : o.kleur, staf: o.staf }; bijWie = null; if (!actief) mik(true); },
    // loop naar iemand toe en doe dan iets
    naar(k, na) { if (!ik) return na?.(); const p = kontakt(k), q = KAMERS[k], px = p ? p.x : q.x + q.w / 2; let x = px + (ik.v === verd(k) ? Math.sign(ik.x - px) || -1 : LX[0] - px > -300 && Math.abs(ik.x - LX[0]) < Math.abs(ik.x - LX[1]) ? -1 : 1) * 16; x = Math.max(q.x + 16, Math.min(q.x + q.w - 16, x)); if (Math.abs(x - px) < 8) x = px + (px > q.x + q.w / 2 ? -16 : 16); ik.ctl = 0; if (traag) { ik.v = verd(k); ik.x = x; ik.st = null; ik.doel = null; return na?.(); } if (p) { p.doel = null; p.w = 12; } if (ik.v === verd(k) && Math.abs(px - ik.x) < 24 && !ik.st) { ik.doel = null; return na?.(); } if (ik.st && ik.st !== 'wacht') { ik.doel = { v: ik.st === 'rit' && Math.abs(liften[ik.lf].y - GR[liften[ik.lf].naar]) > 1 ? verd(k) : verd(k), x }; if (ik.st === 'rit') liften[ik.lf].naar = verd(k); } else { ik.doel = { v: verd(k), x }; ik.st = null; if (ik.lf !== undefined && liften[ik.lf].wie === ik) liften[ik.lf].wie = null; ik.lf = undefined; } ik.na = na; },
    stop() { if (ik && !ik.st) { ik.doel = null; ik.na = null; ik.ctl = 0; } }, waar: () => ik && { kamer: ik.st ? null : kamerBij(ik), v: ik.v, x: ik.x, y: voetY(ik), r: ik.r, l: ik.st && ik.st !== 'wacht' ? 1 : 0, loopt: !!(ik.doel || ik.st || ik.ctl) }, nabij: () => bijWie,
    zegt(id, tekst) { if (!tekst) return delete ballon[id]; ballon[id] = { tekst, t: Date.now() + 3500 + tekst.length * 45 }; }, spreekTekst(x) { spreek.textContent = x; },
    ander(o) { const p = anderen.get(o.id) || { id: o.id, x: o.x || KAMERS.hal.x + 300, f: 0, diep: 2 + Math.random() * 4, st: null, r: 1, snel: 90 }; if (o.staf !== undefined) Object.assign(p, uiterlijk(o.staf), { pak: PAKKEN[o.staf % 4], staf_: true, snel: 40, map: o.staf % 3 === 0, naam: o.naam }); else if (o.naam) Object.assign(p, { land: o.land }, uiterlijk([...o.naam].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 1e6), { hoed: false, pak: '#23232b', sjerp: o.kleur, naam: o.naam }); p.nx = o.x || p.x; p.ny = o.y || GR[1] - 9; p.v = o.v ?? 1; p.l = o.l; anderen.set(o.id, p); }, weg(id) { anderen.delete(id); delete ballon[id]; }, leeg() { anderen.clear(); }, alleen: () => ![...anderen.values()].some(p => !p.staf_ && !p.ai),
    // AI-leiders in de raadzaal: de server zegt waar ze heen gaan
    leiders(l) { const er = new Set(l.map(o => 'ai:' + o.land)); for (const k of [...anderen.keys()]) if (k.startsWith('ai:') && !er.has(k)) anderen.delete(k); for (const o of l) { const k = 'ai:' + o.land, p = anderen.get(k) || { id: k, ai: true, land: o.land, naam: o.naam, x: o.x, f: Math.random() * 9, diep: 1 + Math.random() * 5, v: 1, r: -1, snel: 26, st: null, ...uiterlijk(o.g), hoed: false, pak: o.kleur, sjerp: '#e0b65a' }; if (Math.abs(p.x - o.x) > 30) p.x = o.x; p.tx = o.naar; p.zit = o.zit; anderen.set(k, p); } },
    // naar een andere leider stappen
    naamVan: id => anderen.get(id)?.naam || 'deze persoon',
    naarMens(id, na) { const p = anderen.get(id); if (!ik || !p) return; const kl = x => Math.max(ik.v === 1 ? 102 : LX[0], Math.min(ik.v === 1 ? 1550 : LX[1], x)), ga = n => { const q = anderen.get(id); if (!q || !ik) return; if (ik.v === q.v && Math.abs(q.x - ik.x) < 20 && !ik.st) { ik.doel = null; ik.r = Math.sign(q.x - ik.x) || 1; return na?.(); } if (n > 6) return na?.(); if (traag) { ik.v = q.v; ik.x = kl(q.x - 15); return na?.(); } if (ik.st && ik.st !== 'wacht') return; ik.ctl = 0; ik.doel = { v: q.v, x: kl(q.x + (ik.x < q.x ? -14 : 14)) }; ik.na = () => ga(n + 1); }; ga(0); },
  };
  const typt = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]');
  const TOETS = { ArrowLeft: -1, a: -1, q: -1, ArrowRight: 1, d: 1 }; addEventListener('keydown', e => { if (!ik || stil || typt() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k in TOETS) { e.preventDefault(); if (ik.st && ik.st !== 'wacht') return; if (ik.st) { if (liften[ik.lf].wie === ik) liften[ik.lf].wie = null; ik.st = null; ik.lf = undefined; } ik.doel = null; ik.na = null; ik.ctl = TOETS[k]; if (traag) ik.x = Math.max(LX[0], Math.min(LX[1], ik.x + ik.ctl * 12)); api.opLoop?.(); }
    const op = k === 'ArrowUp' || k === 'w' || k === 'z' ? 1 : k === 'ArrowDown' || k === 's' ? -1 : 0; if (op && !ik.st) { const i = LX.findIndex(x => Math.abs(x - ik.x) < 20), v = ik.v + op; if (i >= 0 && v >= 0 && v < 4) { e.preventDefault(); ik.ctl = 0; ik.lf = i; ik.x = LX[i]; ik.doel = { v, x: LX[i] }; ik.na = null; ik.st = 'wacht'; api.opLoop?.(); } }
    if ((k === 'e' || k === 'Enter') && bijWie && !actief) { e.preventDefault(); spreekAan(); } });
  addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (ik && k in TOETS && ik.ctl === TOETS[k]) { ik.ctl = 0; ik.loopt = false; } }); addEventListener('blur', () => { if (ik) ik.ctl = 0; });
  const wereldPunt = (x, y) => [(x - B / 2) / cam.z + cam.x, (y - D / 2) / cam.z + cam.y];
  function raakMens(x, y) { if (!ik) return null; const [wx, wy] = wereldPunt(x, y); return [...mensen.filter(p => p.bode && !p.straat), ...[...anderen.values()].filter(p => !ik.staf)].map(p => ({ p, d: Math.abs(p.x - wx) })).filter(({ p, d }) => { const f = voetY(p); return d < 6 && wy > f - 26 - (p.staf_ || p.bode ? 0 : 8) && wy < f + 3; }).sort((a, b) => a.d - b.d).map(({ p }) => ({ id: p.id || null, naam: p.naam || null, p, leider: !p.bode && !p.staf_, land: p.land || null }))[0] || null; }
  function straatklik(x, y) { if (!ik || actief) return false; const [wx, wy] = wereldPunt(x, y), v = GR.findIndex((b, i) => wy < b + 14 && wy > b - 62 && (i !== 1 ? wx > KX - 42 && wx < KX + 562 : wx > 100 && wx < 1552)); if (v < 0) return false; if (ik.st && ik.st !== 'wacht') return true; api.opLoop?.(); if (ik.st) { if (liften[ik.lf].wie === ik) liften[ik.lf].wie = null; ik.st = null; ik.lf = undefined; } ik.na = null; ik.doel = { v, x: v === 1 ? wx : Math.max(LX[0], Math.min(LX[1], wx)) }; return true; }
  // ---------- levende laag ----------
  const druppels = Array.from({ length: 300 }, () => [Math.random() * W, Math.random() * STRAAT, 3 + Math.random() * 4]);
  const gloed = (x, y, r, [a, b, d], o) => { const G = g.createRadialGradient(x, y, 1, x, y, r); G.addColorStop(0, `rgba(${a},${b},${d},${o})`); G.addColorStop(.5, `rgba(${a},${b},${d},${o * .35})`); G.addColorStop(1, `rgba(${a},${b},${d},0)`); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); };
  let wereldmini = null, post_ = 0;
  function teken(dt) {
    c = g; g.globalCompositeOperation = 'source-over'; g.drawImage(vast, 0, 0); const al = staat.oorlog || staat.spanning > 70; const K = KAMERS; achter();
    // vlag
    const vx = KX + 261; for (let i = 0; i < 18; i++) R(vx + i, 0 + Math.sin(t * 4 + i * .5) * 1.4, 1, 9, i % 9 < 4 ? staat.kleur : tint(staat.kleur, .84));
    // kabinet: vlag
    R(K.kabinet.x + K.kabinet.w - 24, K.kabinet.y + 19, 7, 18, staat.kleur); R(K.kabinet.x + K.kabinet.w - 24, K.kabinet.y + 19, 2, 18, tint(staat.kleur, .7));
    // kabinet: de computer op het bureau, of een telegraaf
    { const x = K.kabinet.x + 99, y = K.kabinet.y + K.kabinet.h - 22, knip = post_ && Math.sin(t * 5) > 0; if (oud) { R(x, y - 4, 11, 4, '#6b4a2a'); R(x + 1, y - 6, 4, 2, '#c9a24b'); R(x + 6, y - 7, 4, 3, '#a98443'); R(x + 10, y - 3, 7, 2, '#ded6c0'); if (knip) R(x + 2, y - 8, 2, 2, '#ffd98a'); } else { const k = eeuw === 'heden'; R(x, y - 12, 13, 10, k ? '#c9c4b2' : '#8c8674'); R(x + 1, y - 11, 11, 7, knip ? '#ffd98a' : k ? '#3f93b0' : '#1f6b3f'); R(x + 2, y - 10, 6, 1, k ? '#cfeaf2' : '#9df0b4'); R(x + 2, y - 8, 8, 1, k ? '#8fc6d6' : '#62b17c'); R(x + 2, y - 6, 4, 1, k ? '#8fc6d6' : '#62b17c'); R(x + 4, y - 2, 5, 2, '#77725f'); } }
    // defensie: radar
    { const x = K.def.x + 19, y = K.def.y + 10; if (oud) for (let i = 0; i < 6; i++) { const px = x + 6 + i * 10, py = y + 4 + (i * 7 % 17); R(px, py, 1, 6, '#3a2a1c'); R(px + 1, py, 4, 3, i % 2 ? '#a02f2a' : '#2d4a66'); } else R(x + 1 + (t * 9 % 62), y, 1, 28, '#3f8f68'); if (!oud) for (let i = 0; i < 5; i++) if ((t * 9 % 62) > (i * 13 + 5)) R(x + 6 + i * 12, y + 5 + (i * 11 % 20), 2, 2, al && i % 2 ? '#ff5a42' : '#7be0a0'); const p = al && Math.floor(t * 2) % 2; R(K.def.x + 95, K.def.y + 12, 22, 14, p ? '#7a1d16' : '#1d2a26'); R(K.def.x + 98, K.def.y + 17, 16 * staat.spanning / 100, 4, p ? '#ffb09a' : '#d2693a'); }
    // financiën: beursbord
    { const x = K.fin.x + 20, y = K.fin.y + 11, G1 = oud ? '#ded6c0' : '#6fe08a', G2 = oud ? '#c98a5a' : '#e0604a'; let o = 12; for (let i = 0; i < 48; i += 2) { const n = 12 + Math.sin(i * .35 + t * .6) * 5 + Math.sin(i * 1.3 + t * .23) * 3; R(x + i, y + n, 2, 1 + Math.abs(n - o), n < o ? G1 : G2); o = n; } }
    // kaartenkamer: projectie
    if (wereldmini) { g.globalAlpha = .82 + Math.sin(t * 9) * .04; g.drawImage(wereldmini, K.kaart.x + 24, K.kaart.y + 8, K.kaart.w - 48, 31); g.globalAlpha = .7; g.drawImage(wereldmini, K.kaart.x + 38, K.kaart.y + K.kaart.h - 19, 98, 5); g.globalAlpha = 1; }
    // perszaal: scherm of krantenmuur
    if (oud) { const x = K.pers.x + 98, y = K.pers.y + 12; for (let i = 0; i < 6; i++) { const a = x + (i % 3) * 14 + 1, b = y + (i / 3 | 0) * 13 + 1; R(a, b, 12, 11, '#cfc4a4'); R(a + 1, b + 1, 10, 2, '#2a2420'); for (let j = 0; j < 3; j++) R(a + 1, b + 5 + j * 2, 10, 1, '#8f866c'); } } else { const x = K.pers.x + 98, y = K.pers.y + 12; R(x, y, 42, 26, '#5a2442'); R(x + 3, y + 4, 24, 3, '#ffd0e2'); R(x + 3, y + 10, 34, 1, '#d98ab0'); R(x + 3, y + 13, 30, 1, '#d98ab0'); R(x + 3, y + 16, 34, 1, '#d98ab0'); R(x, y + 21, 42, 4, '#a8305c'); R(x + 40 - (t * 12 % 40), y + 22, 6, 2, '#fff0f6'); }
    // inlichtingen: schermen
    if (oud) for (let i = 0; i < 8; i++) { const x = K.int.x + 26 + (i % 4) * 25, y = K.int.y + 9 + (i / 4 | 0) * 17; R(x, y, 21, 13, '#4a3a26'); R(x + 2, y + 2, 7, 9, '#b9ad8d'); R(x + 11, y + 3, 8, 1, '#cfc4a4'); R(x + 11, y + 6, 6, 1, '#cfc4a4'); if (Math.sin(t * 2 + i * 2) > .6) R(x + 17, y + 9, 2, 2, '#f0b35a'); } else for (let i = 0; i < 8; i++) { const x = K.int.x + 26 + (i % 4) * 25, y = K.int.y + 9 + (i / 4 | 0) * 17, m = Math.floor(t * .4 + i * 1.7) % 4; R(x, y, 21, 13, ['#14284a', '#0f2f3a', '#1c1f45', '#0d2030'][m]); if (m === 0) for (let j = 0; j < 4; j++) R(x + 2, y + 2 + j * 3, 5 + (i * 7 + j * 5) % 12, 1, '#7fb4ff'); if (m === 1) { R(x + 6, y + 4, 4, 5, '#5a9aa8'); R(x + 5, y + 9, 6, 4, '#3a6a78'); } if (m === 2) for (let j = 0; j < 9; j++) R(x + 2 + j * 2, y + 6 + Math.sin(t * 6 + j + i) * 4, 1, 1, '#c89aff'); if (m === 3 && Math.sin(t * 30 + i) > 0) R(x, y + (t * 14 + i * 3) % 13, 21, 1, '#3a5a80'); }
    { const pts = [[0, 0], [22, 14], [45, 3], [63, 20], [80, 8]]; g.strokeStyle = '#c0392b'; g.lineWidth = 1; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](K.int.x + K.int.w - 108 + a + .5, K.int.y + 15 + b + .5)); g.stroke(); }
    // bank: goudstapel volgens schatkist
    { const n = Math.round(4 + staat.kas * 30), x0 = K.bank.x + 152, y0 = K.bank.y + K.bank.h - 6; for (let i = 0; i < n; i++) { const r = i / 11 | 0; R(x0 + (i % 11) * 8 + (r % 2) * 3, y0 - r * 4, 7, 3, '#d9a63a'); R(x0 + (i % 11) * 8 + (r % 2) * 3, y0 - r * 4, 7, 1, '#ffe08a'); } }
    straatleven(); for (const L of liften) beweegLift(L, dt); for (const d of DEUREN) beweegDeur(d, dt); DEUREN.forEach(tekenDeur); zalen();
    for (const p of mensen) beweeg(p, dt); if (ik) { stap(ik, dt); nabijheid(); } for (const p of anderen.values()) volg(p, dt); tekenLiften();
    const allen = [...mensen, ...anderen.values(), ...(ik ? [ik] : [])].filter(p => !p.st || p.st === 'wacht').filter(p => !p.l && !zitNeer(p)); allen.sort((a, b) => a.diep - b.diep).forEach(p => mens(p, voetY(p)));
    // licht
    g.drawImage(boven, 0, 0); g.globalCompositeOperation = 'lighter';
    for (const k in K) { const q = K[k]; let o = .5; if (k === 'def' && al) o = .4 + .4 * Math.abs(Math.sin(t * 3)); if (k === 'kaart') o = .46 + Math.sin(t * 7) * .02; if (k === 'bin' && Math.sin(t * 1.3) > .97) o = .15; if (actief === k) o += .18; if (Z.stroom) o *= Math.sin(t * 9 + q.x) > .82 ? .06 : .4; g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); const m = q.w > 200 ? [.2, .5, .8] : [.5]; for (const f of m) gloed(q.x + q.w * f, q.y + 16, q.w > 200 ? 74 : 84, q.licht, o); g.restore(); }
    if (Math.random() < dt * (al ? 2 : .5)) flits = 1; if (flits > 0) { gloed(K.pers.x + 70 + Math.sin(t * 50) * 30, K.pers.y + 48, 50, [255, 255, 255], flits); flits -= dt * 9; }
    for (const x of LANTAARN) { gloed(x, 250, 46, [255, 170, 80], .5); g.fillStyle = 'rgba(255,170,80,.10)'; g.fillRect(x - 14, STRAAT, 30, 5); }
    gloed(KX + 260, 58, 60, [255, 170, 80], .28); voor_licht(); for (const a of LX) for (const b of GR) gloed(a, b - 40, 24, [255, 206, 140], Z.stroom ? .1 : .4); if (al) { const a = Math.sin(t * 4); gloed(KX + 40, 62, 42, [255, 40, 30], .5 * Math.max(0, a)); gloed(KX + 480, 62, 42, [255, 40, 30], .5 * Math.max(0, -a)); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(170,205,215,.28)';
    for (const d of druppels) { if (!traag) { d[1] += d[2] * 62 * dt; d[0] -= d[2] * 9 * dt; if (d[1] > STRAAT - 3) { d[1] = -8; d[0] = Math.random() * (W + 60); } } if ((d[0] > KX - 45 && d[0] < KX + 565 && d[1] > 62) || (d[1] > 170 && ((d[0] > 74 && d[0] < 366) || (d[0] > 1286 && d[0] < 1578)))) continue; g.fillRect(d[0] | 0, d[1] | 0, 1, d[2]); }
    if (ZWEEM[eeuw]) { g.globalCompositeOperation = ZWEEM[eeuw][1]; g.fillStyle = ZWEEM[eeuw][0]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (Z.as) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(190,70,40,.5)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(210,205,200,.6)'; for (let i = 0; i < 90; i++) g.fillRect((i * 97 + Math.sin(t + i) * 9) % W, (i * 53 + t * (9 + i % 7)) % STRAAT, 1 + i % 2, 1); }
    if (actief) { const q = K[actief]; g.strokeStyle = 'rgba(255,214,140,.8)'; g.strokeRect(q.x + .5, q.y + .5, q.w - 1, q.h - 1); }
  }
  // kleurzweem per tijdperk
  const ZWEEM = { ww1: ['rgba(120,84,40,.20)', 'multiply'], ww2: ['rgba(96,92,78,.22)', 'multiply'], koud: ['rgba(30,80,90,.16)', 'multiply'] };
  let flits = 0;
  // ---------- camera ----------
  const cam = { x: W / 2, y: H / 2, z: 1 }, doel = { x: W / 2, y: H / 2, z: 1 }; let B = 0, D = 0, dpr = 1, vrij = { l: 0, r: 0, t: 0, b: 0 }, schuif = 0;
  const labels = document.getElementById('labels'), knop = {};
  let wiel = 1, laatstGelopen = -99;
  function mik(direct) {
    const bw = B - vrij.l - vrij.r, bh = D - vrij.t - vrij.b; let q;
    if (actief) { q = KAMERS[actief]; doel.z = Math.min(bw / (q.w + 24), bh / (q.h + 30), 9); doel.x = q.x + q.w / 2; doel.y = q.y + q.h / 2; }
    else {
      const smal = bw < bh * 1.15, basis = smal ? Math.max(bw / 548, bh / 640) : Math.min(bw / 630, bh / 384); doel.z = basis * wiel; doel.x = KX + 260; doel.y = 190;
      if (ik) { const buiten = ik.x < KX - 40 || ik.x > KX + 560, loopt = n_ - laatstGelopen < 1.6; if (loopt && !traag) doel.z = Math.max(basis * 1.35 * wiel, basis); const hx = bw / doel.z / 2, hy = bh / doel.z / 2; if (smal || buiten || loopt || wiel > 1.05) { doel.x = Math.max(hx, Math.min(W - hx, ik.x)); if (!buiten && !smal && !loopt && wiel <= 1.05) doel.x = KX + 260; } if (loopt || wiel > 1.05) doel.y = Math.max(Math.min(hy, 190), Math.min(Math.max(H - hy, 190), voetY(ik) - 14)); }
      doel.x += schuif;
    }
    doel.x -= (vrij.l - vrij.r) / 2 / doel.z; doel.y -= (vrij.t - vrij.b) / 2 / doel.z; if (direct || traag) Object.assign(cam, doel);
  }
  let n_ = 0;
  function maat() { dpr = Math.min(devicePixelRatio || 1, 2); B = innerWidth; D = innerHeight; cv.width = B * dpr; cv.height = D * dpr; mik(true); }
  const naarScherm = (x, y) => [(x - cam.x) * cam.z + B / 2, (y - cam.y) * cam.z + D / 2];
  for (const k in KAMERS) { const b = document.createElement('button'); b.className = 'kamerlabel'; b.innerHTML = `<span>${KAMERS[k].n}</span><i hidden></i>`; b.onclick = () => api.opKamer?.(k); labels.append(b); knop[k] = b; }
  let vorig = 0, laatst = 0, stil = false;
  function lus(n) {
    requestAnimationFrame(lus); if (document.hidden || stil) { vorig = n; return; } if (n - laatst < 30) return; laatst = n; const dt = Math.min(.1, (n - vorig) / 1000); vorig = n; if (!traag) t += dt;
    n_ += dt; if (ik && (ik.doel || ik.st || ik.ctl)) { laatstGelopen = n_; schuif = 0; } if (!actief) mik(); const f = 1 - Math.pow(ik ? .02 : .0012, dt); for (const k of ['x', 'y', 'z']) cam[k] += (doel[k] - cam[k]) * f;
    teken(traag ? 0 : dt); sc.imageSmoothingEnabled = false; sc.fillStyle = '#0c1622'; sc.fillRect(0, 0, cv.width, cv.height); const [x, y] = naarScherm(0, 0); const oy = (y + H * cam.z) * dpr; sc.fillStyle = '#100e0c'; sc.fillRect(0, oy - 2, cv.width, cv.height); const hh = H * cam.z * dpr, rechts = (x + W * cam.z) * dpr; if (x > 0) sc.drawImage(vast, 0, 0, 1, H, 0, y * dpr, x * dpr + 2, hh); if (rechts < cv.width) sc.drawImage(vast, W - 1, 0, 1, H, rechts - 2, y * dpr, cv.width - rechts + 2, hh); sc.drawImage(buf, x * dpr, y * dpr, W * cam.z * dpr, hh);
    borden(); for (const k in KAMERS) { const q = KAMERS[k], [a, b] = naarScherm(q.x + q.w / 2, q.y + 1); knop[k].style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,0)`; knop[k].style.maxWidth = q.w * cam.z - 4 + 'px'; }
  }
  const raak = (x, y) => { const wx = (x - B / 2) / cam.z + cam.x, wy = (y - D / 2) / cam.z + cam.y; return Object.keys(KAMERS).find(k => { const q = KAMERS[k]; return wx >= q.x && wx <= q.x + q.w && wy >= q.y && wy <= q.y + q.h; }); };
  let sleep = null; cv.onpointerdown = e => { sleep = { x: e.clientX, s: schuif, m: 0 }; }; cv.onpointermove = e => { cv.style.cursor = raak(e.clientX, e.clientY) ? 'pointer' : ''; if (sleep) { const d = e.clientX - sleep.x; if (Math.abs(d) > 6) sleep.m = 1; if (sleep.m && !actief) { schuif = Math.max(-1200, Math.min(1200, sleep.s - d / cam.z)); mik(); cam.x = doel.x; } } };
  cv.onpointerup = e => { if (sleep && !sleep.m) { const m = raakMens(e.clientX, e.clientY), k = raak(e.clientX, e.clientY); m ? api.opMens?.(m) : k ? api.opKamer?.(k) : straatklik(e.clientX, e.clientY) || api.opBuiten?.(); } sleep = null; }; cv.onpointercancel = () => sleep = null;
  cv.addEventListener('wheel', e => { if (actief || !ik) return; e.preventDefault(); wiel = Math.max(.55, Math.min(3, wiel * (e.deltaY < 0 ? 1.12 : .89))); }, { passive: false });
  addEventListener('resize', maat);
  const api = window.Gebouw = {
    ...loopApi, KAMERS, opKamer: null, opBuiten: null, start() { bouw(); bevolk(); maat(); requestAnimationFrame(lus); },
    zet(o) { Object.assign(staat, o); }, post(n) { post_ = n; }, bevolk, tijd(e) { if (e === eeuw) return; eeuw = e; oud = e === 'ww1' || e === 'ww2'; bouw(); }, kabinet(n) { KAMERS.kabinet.n = n; knop.kabinet.querySelector('span').textContent = n; }, ideo(i, naam) { if (naam) { KAMERS.staat.n = naam; knop.staat.querySelector('span').textContent = naam; } if (i === ideo || !i) return; ideo = i; bouw(); }, ziet(l) { Z = Object.fromEntries((l || []).map(z => [z.id, z])); }, zaal(o) { Object.assign(zaal, o); },
    gast(z) { const i = mensen.findIndex(p => p.gast); if (i >= 0) mensen.splice(i, 1); if (z) nm('hal', 206, { ...uiterlijk(z), pak: '#6b2f4a', hoed: true, wacht: 1, gast: 1, diep: 5, r: -1 }); }, focus(k, v, direct) { actief = k; if (v) vrij = v; mik(direct); labels.classList.toggle('dicht', !!k); }, pauze(x) { stil = x; },
    teller(k, n) { const i = knop[k].querySelector('i'); i.hidden = !n; i.textContent = n || ''; }, mini(cvs) { wereldmini = cvs; },
  };
})();
