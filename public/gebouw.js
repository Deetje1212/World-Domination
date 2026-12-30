// Het kapitool: een opengewerkt gebouw in pixels. Alles wordt met code getekend, er zijn geen afbeeldingen nodig.
(() => {
  const W = 900, H = 404, KX = 190, STRAAT = 300;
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
    int: { x: KX + 262, y: 306, w: 258, h: 68, n: 'Inlichtingendienst', licht: [80, 140, 255], muur: '#1a2436', vloer: '#23262f' },
  };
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
  let oud = false, eeuw = 'heden';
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
  function bouw() {
    c = s; zaad = 7;
    // lucht en skyline
    for (let y = 0; y < STRAAT; y++) R(0, y, W, 1, `rgb(${12 + y * .07 | 0},${22 + y * .13 | 0},${34 + y * .13 | 0})`);
    for (const [f, k, min, max] of [[0, '#16293a', 90, 190], [1, '#112130', 60, 150]]) { let x = -10; while (x < W) { const b = 22 + rn() * 40, h = min + rn() * (max - min); R(x, STRAAT - h, b, h, k); if (rn() > .6) R(x + b / 2, STRAAT - h - 10, 1, 10, k); for (let i = 3; i < b - 3; i += 5) for (let j = 6; j < h - 6; j += 7) if (rn() > (f ? .8 : .86)) R(x + i, STRAAT - h + j, 2, 3, rn() > .3 || oud ? '#c08a3e' : '#4f9a9e'); x += b + rn() * 6; } }
    // grond
    R(0, STRAAT, W, H - STRAAT, '#15120f'); for (let i = 0; i < 520; i++) R(rn() * W, STRAAT + 10 + rn() * (H - STRAAT), 2 + rn() * 5, 1, rn() > .5 ? '#1e1915' : '#0f0d0b');
    for (let i = 0; i < 5; i++) { R(0, STRAAT + 62 + i, KX - 8, 1, i === 0 ? '#4a4f4c' : '#2c302e'); R(KX + 528, STRAAT + 44 + i, W, 1, i === 0 ? '#5c4a35' : '#33291e'); }
    R(0, STRAAT - 4, W, 10, '#23292c'); R(0, STRAAT - 4, W, 1, '#4d5a5e'); R(0, STRAAT + 1, W, 5, '#1a2023');
    // gebouw
    const bx = KX - 8, bw = 536; R(bx, 78, bw, STRAAT - 78, '#8a8170'); R(bx, STRAAT, bw, 82, '#2f3230'); R(bx - 6, 74, bw + 12, 6, '#a69c86'); R(bx - 6, 74, bw + 12, 1, '#cfc5ab'); R(bx - 3, 80, bw + 6, 2, '#5f594d');
    for (let y = 86; y < STRAAT; y += 8) { R(bx, y, 6, 1, '#6d6658'); R(bx + bw - 6, y, 6, 1, '#6d6658'); }
    // koepel en fronton
    const m = KX + 260; for (let i = 0; i < 30; i++) { const b = Math.sqrt(1 - (i / 30) ** 2) * 46; R(m - b, 46 - i, b * 2, 1, '#3f6f68'); R(m - b, 46 - i, b * .55, 1, '#5a8f86'); R(m + b * .5, 46 - i, b * .5, 1, '#2b4f4b'); } for (const a of [-28, -14, 0, 14, 28]) for (let i = 0; i < 28; i++) R(m + a * Math.sqrt(1 - (i / 30) ** 2), 46 - i, 1, 1, '#2f5a55');
    R(m - 50, 47, 100, 4, '#a69c86'); R(m - 46, 51, 92, 18, '#7a7263'); for (let i = 0; i < 9; i++) { R(m - 43 + i * 10, 51, 5, 18, '#a69c86'); R(m - 38 + i * 10, 53, 4, 15, '#d79a48'); } R(m - 60, 69, 120, 5, '#b5ab93'); R(m - 4, 10, 8, 7, '#a69c86'); R(m, -2, 1, 13, '#d5cbb0');
    for (const a of [-190, -120, 120, 190]) { R(m + a - 9, 62, 18, 12, '#6d6658'); R(m + a - 11, 60, 22, 2, '#a69c86'); }
    for (const k in KAMERS) INR[k](kamer(k));
    // straatmeubilair
    for (const x of [60, 140, 742, 836]) { R(x, 246, 2, 52, '#20282b'); R(x - 7, 244, 16, 2, '#20282b'); R(x - 8, 246, 5, 3, '#ffd08a'); R(x + 5, 246, 5, 3, '#ffd08a'); }
    R(18, 282, 34, 9, '#28343a'); R(24, 276, 20, 7, '#1c262b'); R(26, 277, 7, 5, '#5b8790'); R(35, 277, 7, 5, '#5b8790'); R(21, 290, 6, 5, '#0c0f10'); R(42, 290, 6, 5, '#0c0f10');
    // licht per kamer
    c = lichtlaag; lichtlaag.clearRect(0, 0, W, H);
    for (const k in KAMERS) { const q = KAMERS[k], n = q.w > 200 ? 3 : 1; lichtlaag.save(); lichtlaag.beginPath(); lichtlaag.rect(q.x, q.y, q.w, q.h); lichtlaag.clip(); lichtlaag.fillStyle = 'rgba(5,10,18,.40)'; lichtlaag.fillRect(q.x, q.y, q.w, q.h); lichtlaag.restore(); }
  }

  // ---------- mensen ----------
  const HUID = ['#e8c39e', '#c99872', '#8f5f3f', '#6a4429', '#d9a883'], HAAR = ['#2a1c14', '#5a3a1e', '#8c8478', '#b98a45', '#151515', '#7a2f1f'];
  const mensen = []; const nm = (k, x, o) => { const q = KAMERS[k]; mensen.push({ k, x: q.x + (x ?? 30 + Math.random() * (q.w - 60)), d: null, w: Math.random() * 4, f: Math.random() * 9, r: 1, diep: Math.random() * 7, a: 1, ...o }); };
  const uiterlijk = z => ({ huid: HUID[z % 5], haar: HAAR[(z / 7 | 0) % 6], lang: (z / 41 | 0) % 2, hoed: (z / 97 | 0) % 5 === 0 });
  function bevolk(min) {
    mensen.length = 0; const PAK = { def: '#4c5a3c', bui: '#2d4a66', fin: '#5a4a2a', bin: '#6a3a2c', int: '#2a2f3c' };
    for (const p of ['bui', 'def', 'fin', 'bin', 'int']) nm(p, null, { ...uiterlijk(min?.[p]?.gezicht ?? p.charCodeAt(0) * 991), pak: PAK[p], min: 1 }); nm('bank', 50, { ...uiterlijk(min?.bank?.gezicht ?? 5123), pak: '#20262c', min: 1 });
    for (let i = 0; i < 9; i++) nm(['hal', 'hal', 'pers', 'kaart', 'int', 'bank', 'def', 'kaart', 'hal'][i], null, { ...uiterlijk(i * 7919 + 13), pak: ['#3f4a55', '#5a3b3b', '#39453a', '#5b5340'][i % 4], bode: 1, map: i % 3 === 0 });
    nm('hal', 286, { ...uiterlijk(77), pak: '#1f3a5a', wacht: 1, pet: 1 }); nm('hal', 312, { ...uiterlijk(311), pak: '#1f3a5a', wacht: 1, pet: 1 });
  }
  function mens(p) {
    const q = KAMERS[p.k]; const y = (q.y + q.h - 13 + p.diep) | 0, x = p.x | 0, loop = p.d !== null, st = loop ? Math.floor(p.f * 7) % 4 : 0; g.globalAlpha = p.a;
    R(x - 4, y, 9, 1, 'rgba(0,0,0,.35)'); const b = tint(p.pak, .6); R(x - 2 + (st === 1 ? -1 : 0), y - 7, 2, 7, b); R(x + 1 + (st === 3 ? 1 : 0), y - 7, 2, 7, b); const w = loop && st % 2 ? 1 : 0;
    R(x - 3, y - 16 - w, 7, 10, p.pak); R(x - 3, y - 16 - w, 1, 10, tint(p.pak, 1.35)); R(x, y - 16 - w, 1, 5, '#d9d2bd'); if (p.min) R(x, y - 15 - w, 1, 4, '#a02f2a'); R(x - 4, y - 15 - w, 1, 7, tint(p.pak, .8)); R(x + 4, y - 15 - w, 1, 7, tint(p.pak, .8)); if (p.map) R(x + (p.r > 0 ? 3 : -5), y - 11 - w, 4, 5, '#d9d2bd');
    R(x - 2, y - 22 - w, 5, 6, p.huid); R(x - 2, y - 23 - w, 5, 2, p.haar); if (p.lang) { R(x - 3, y - 22 - w, 1, 5, p.haar); R(x + 3, y - 22 - w, 1, 5, p.haar); } R(x + (p.r > 0 ? 1 : -1), y - 20 - w, 1, 1, '#1a1210'); if (p.pet) { R(x - 3, y - 24 - w, 7, 2, '#14283e'); R(x - 1, y - 24 - w, 3, 1, '#c9a24b'); } if (p.hoed && !p.pet) { R(x - 4, y - 23 - w, 9, 1, '#26211c'); R(x - 2, y - 26 - w, 5, 3, '#26211c'); } g.globalAlpha = 1;
  }
  function beweeg(p, dt) {
    const q = KAMERS[p.k]; p.f += dt; if (p.wacht) return;
    if (p.weg) { p.a -= dt * 2; if (p.a <= 0) { p.k = p.weg; p.weg = null; const n = KAMERS[p.k]; p.x = Math.random() > .5 ? n.x + 8 : n.x + n.w - 8; p.d = n.x + 28 + Math.random() * (n.w - 56); } return; } p.a = Math.min(1, p.a + dt * 2);
    if (p.d === null) { p.w -= dt; if (p.w < 0) { p.w = 2 + Math.random() * 7; if (p.bode && Math.random() < .45) { p.d = Math.random() > .5 ? q.x + 7 : q.x + q.w - 7; p.straks = Object.keys(KAMERS)[Math.random() * 10 | 0]; } else p.d = q.x + 24 + Math.random() * (q.w - 48); } return; }
    const v = Math.sign(p.d - p.x); p.r = v || 1; p.x += v * 17 * dt; if (Math.abs(p.d - p.x) < 1) { p.d = null; if (p.straks) { p.weg = p.straks; p.straks = null; } }
  }
  // ---------- levende laag ----------
  const druppels = Array.from({ length: 170 }, () => [Math.random() * W, Math.random() * STRAAT, 3 + Math.random() * 4]);
  const gloed = (x, y, r, [a, b, d], o) => { const G = g.createRadialGradient(x, y, 1, x, y, r); G.addColorStop(0, `rgba(${a},${b},${d},${o})`); G.addColorStop(.5, `rgba(${a},${b},${d},${o * .35})`); G.addColorStop(1, `rgba(${a},${b},${d},0)`); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); };
  let wereldmini = null;
  function teken(dt) {
    c = g; g.globalCompositeOperation = 'source-over'; g.drawImage(vast, 0, 0); const al = staat.oorlog || staat.spanning > 70; const K = KAMERS;
    // vlag
    const vx = KX + 261; for (let i = 0; i < 18; i++) R(vx + i, 0 + Math.sin(t * 4 + i * .5) * 1.4, 1, 9, i % 9 < 4 ? staat.kleur : tint(staat.kleur, .84));
    // kabinet: vlag
    R(K.kabinet.x + K.kabinet.w - 24, K.kabinet.y + 19, 7, 18, staat.kleur); R(K.kabinet.x + K.kabinet.w - 24, K.kabinet.y + 19, 2, 18, tint(staat.kleur, .7));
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
    for (const p of mensen) beweeg(p, dt); [...mensen].sort((a, b) => a.diep - b.diep).forEach(mens);
    // betogers bij lage steun
    const n = Math.round(Math.max(0, 48 - staat.steun) * .7); for (let i = 0; i < n; i++) { const x = (i % 2 ? KX - 20 - i * 6 : KX + 542 + i * 6), y = STRAAT - 1 + (i * 7 % 5), hop = Math.abs(Math.sin(t * 5 + i)) * 2; R(x - 2, y - 13 - hop, 5, 13, ['#4a5560', '#6a3a34', '#3c4a3c', '#5a4a34'][i % 4]); R(x - 1, y - 17 - hop, 4, 4, HUID[i % 5]); if (i % 3 === 0) { R(x + 4, y - 26 - hop, 1, 16, '#8a6a42'); R(x - 2, y - 31 - hop, 12, 7, '#d9d2bd'); R(x, y - 29 - hop, 8, 1, '#a02f2a'); R(x, y - 27 - hop, 6, 1, '#a02f2a'); } }
    // licht
    g.drawImage(boven, 0, 0); g.globalCompositeOperation = 'lighter';
    for (const k in K) { const q = K[k]; let o = .5; if (k === 'def' && al) o = .4 + .4 * Math.abs(Math.sin(t * 3)); if (k === 'kaart') o = .46 + Math.sin(t * 7) * .02; if (k === 'bin' && Math.sin(t * 1.3) > .97) o = .15; if (actief === k) o += .18; g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); const m = q.w > 200 ? [.2, .5, .8] : [.5]; for (const f of m) gloed(q.x + q.w * f, q.y + 16, q.w > 200 ? 74 : 84, q.licht, o); g.restore(); }
    if (Math.random() < dt * (al ? 2 : .5)) flits = 1; if (flits > 0) { gloed(K.pers.x + 70 + Math.sin(t * 50) * 30, K.pers.y + 48, 50, [255, 255, 255], flits); flits -= dt * 9; }
    for (const x of [60, 140, 742, 836]) { gloed(x, 250, 46, [255, 170, 80], .5); g.fillStyle = 'rgba(255,170,80,.10)'; g.fillRect(x - 14, STRAAT, 30, 5); }
    gloed(KX + 260, 58, 60, [255, 170, 80], .28); if (al) { const a = Math.sin(t * 4); gloed(KX + 40, 62, 42, [255, 40, 30], .5 * Math.max(0, a)); gloed(KX + 480, 62, 42, [255, 40, 30], .5 * Math.max(0, -a)); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(170,205,215,.28)';
    for (const d of druppels) { if (!traag) { d[1] += d[2] * 62 * dt; d[0] -= d[2] * 9 * dt; if (d[1] > STRAAT - 3) { d[1] = -8; d[0] = Math.random() * (W + 60); } } if (d[0] > KX - 14 && d[0] < KX + 534 && d[1] > 70) continue; g.fillRect(d[0] | 0, d[1] | 0, 1, d[2]); }
    if (ZWEEM[eeuw]) { g.globalCompositeOperation = ZWEEM[eeuw][1]; g.fillStyle = ZWEEM[eeuw][0]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (actief) { const q = K[actief]; g.strokeStyle = 'rgba(255,214,140,.8)'; g.strokeRect(q.x + .5, q.y + .5, q.w - 1, q.h - 1); }
  }
  // kleurzweem per tijdperk
  const ZWEEM = { ww1: ['rgba(120,84,40,.20)', 'multiply'], ww2: ['rgba(96,92,78,.22)', 'multiply'], koud: ['rgba(30,80,90,.16)', 'multiply'] };
  let flits = 0;
  // ---------- camera ----------
  const cam = { x: W / 2, y: H / 2, z: 1 }, doel = { x: W / 2, y: H / 2, z: 1 }; let B = 0, D = 0, dpr = 1, vrij = { l: 0, r: 0, t: 0, b: 0 }, schuif = 0;
  const labels = document.getElementById('labels'), knop = {};
  function mik(direct) {
    const bw = B - vrij.l - vrij.r, bh = D - vrij.t - vrij.b; let q;
    if (actief) { q = KAMERS[actief]; doel.z = Math.min(bw / (q.w + 24), bh / (q.h + 30), 9); doel.x = q.x + q.w / 2; doel.y = q.y + q.h / 2; }
    else { const smal = bw < bh * 1.15; doel.z = smal ? Math.max(bw / 548, bh / 640) : Math.min(bw / 560, bh / 384); doel.x = KX + 260; doel.y = 190; if (smal && doel.z > bw / 548) { const m = (548 - bw / doel.z) / 2; schuif = Math.max(-m, Math.min(m, schuif)); doel.x += schuif; } else schuif = 0; }
    doel.x -= (vrij.l - vrij.r) / 2 / doel.z; doel.y -= (vrij.t - vrij.b) / 2 / doel.z; if (direct || traag) Object.assign(cam, doel);
  }
  function maat() { dpr = Math.min(devicePixelRatio || 1, 2); B = innerWidth; D = innerHeight; cv.width = B * dpr; cv.height = D * dpr; mik(true); }
  const naarScherm = (x, y) => [(x - cam.x) * cam.z + B / 2, (y - cam.y) * cam.z + D / 2];
  for (const k in KAMERS) { const b = document.createElement('button'); b.className = 'kamerlabel'; b.innerHTML = `<span>${KAMERS[k].n}</span><i hidden></i>`; b.onclick = () => api.opKamer?.(k); labels.append(b); knop[k] = b; }
  let vorig = 0, laatst = 0, stil = false;
  function lus(n) {
    requestAnimationFrame(lus); if (document.hidden || stil) { vorig = n; return; } if (n - laatst < 30) return; laatst = n; const dt = Math.min(.1, (n - vorig) / 1000); vorig = n; if (!traag) t += dt;
    const f = 1 - Math.pow(.0012, dt); for (const k of ['x', 'y', 'z']) cam[k] += (doel[k] - cam[k]) * f;
    teken(traag ? 0 : dt); sc.imageSmoothingEnabled = false; sc.fillStyle = '#0c1622'; sc.fillRect(0, 0, cv.width, cv.height); const [x, y] = naarScherm(0, 0); const oy = (y + H * cam.z) * dpr; sc.fillStyle = '#100e0c'; sc.fillRect(0, oy - 2, cv.width, cv.height); const hh = H * cam.z * dpr, rechts = (x + W * cam.z) * dpr; if (x > 0) sc.drawImage(vast, 0, 0, 1, H, 0, y * dpr, x * dpr + 2, hh); if (rechts < cv.width) sc.drawImage(vast, W - 1, 0, 1, H, rechts - 2, y * dpr, cv.width - rechts + 2, hh); sc.drawImage(buf, x * dpr, y * dpr, W * cam.z * dpr, hh);
    for (const k in KAMERS) { const q = KAMERS[k], [a, b] = naarScherm(q.x + q.w / 2, q.y + 1); knop[k].style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,0)`; knop[k].style.maxWidth = q.w * cam.z - 4 + 'px'; }
  }
  const raak = (x, y) => { const wx = (x - B / 2) / cam.z + cam.x, wy = (y - D / 2) / cam.z + cam.y; return Object.keys(KAMERS).find(k => { const q = KAMERS[k]; return wx >= q.x && wx <= q.x + q.w && wy >= q.y && wy <= q.y + q.h; }); };
  let sleep = null; cv.onpointerdown = e => { sleep = { x: e.clientX, s: schuif, m: 0 }; }; cv.onpointermove = e => { cv.style.cursor = raak(e.clientX, e.clientY) ? 'pointer' : ''; if (sleep) { const d = e.clientX - sleep.x; if (Math.abs(d) > 6) sleep.m = 1; if (sleep.m && !actief) { schuif = sleep.s - d / cam.z; mik(); cam.x = doel.x; } } };
  cv.onpointerup = e => { if (sleep && !sleep.m) { const k = raak(e.clientX, e.clientY); k ? api.opKamer?.(k) : api.opBuiten?.(); } sleep = null; }; cv.onpointercancel = () => sleep = null;
  addEventListener('resize', maat);
  const api = window.Gebouw = {
    KAMERS, opKamer: null, opBuiten: null, start() { bouw(); bevolk(); maat(); requestAnimationFrame(lus); },
    zet(o) { Object.assign(staat, o); }, bevolk, tijd(e) { if (e === eeuw) return; eeuw = e; oud = e === 'ww1' || e === 'ww2'; s.clearRect(0, 0, W, H); bouw(); },
    gast(z) { const i = mensen.findIndex(p => p.gast); if (i >= 0) mensen.splice(i, 1); if (z) nm('hal', 262, { ...uiterlijk(z), pak: '#6b2f4a', hoed: true, wacht: 1, gast: 1, diep: 6, r: -1 }); }, focus(k, v, direct) { actief = k; if (v) vrij = v; mik(direct); labels.classList.toggle('dicht', !!k); }, pauze(x) { stil = x; },
    teller(k, n) { const i = knop[k].querySelector('i'); i.hidden = !n; i.textContent = n || ''; }, mini(cvs) { wereldmini = cvs; },
  };
})();
