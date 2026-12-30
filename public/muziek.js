// Achtergrondmuziek, zonder video. Staat er een bestand muziek.mp3 in de map public, dan speelt dat in een lus.
// Anders maakt het spel zelf muziek: traag en donker, met een andere klank per tijdperk.
(() => {
  let K = { aan: innerWidth > 760, volume: 30 }; try { Object.assign(K, JSON.parse(localStorage.getItem('wm_muziek')) || {}); } catch {} const bewaar = () => { try { localStorage.setItem('wm_muziek', JSON.stringify(K)); } catch {} };
  const d = document.createElement('div'); d.id = 'muziek'; d.innerHTML = '<div class="rij"><button type="button" class="knop klein"></button><label hidden><input aria-label="Volume van de muziek" type="range" min="0" max="100" step="1"></label></div>'; document.body.append(d); const knop = d.querySelector('button'), vol = d.querySelector('input');
  let ac = null, uit = null, bezig = false, klok = null, geluid = null, tijd = 'heden', maat = 0, volgende = 0, eigen = null, onrust = 0;
  const TIJD = { // akkoorden als halve tonen boven de grondtoon, per stijl een eigen tempo en klank
    ww1: { grond: 45, slag: 1.05, kras: .05, golf: 'triangle', ak: [[0, 3, 7, 12], [-4, 3, 8, 12], [-7, 0, 5, 8], [-5, 2, 7, 11]] }, ww2: { grond: 43, slag: .9, kras: .035, golf: 'triangle', ak: [[0, 3, 7, 10], [-2, 3, 5, 10], [-4, 0, 3, 8], [-5, -1, 2, 7]] },
    koud: { grond: 41, slag: .8, kras: .008, golf: 'sawtooth', ak: [[0, 3, 7, 14], [0, 3, 8, 14], [-2, 5, 8, 12], [-2, 2, 7, 10]] }, heden: { grond: 40, slag: .72, kras: 0, golf: 'sawtooth', ak: [[0, 7, 10, 15], [-4, 3, 7, 12], [-7, 0, 3, 10], [-2, 5, 7, 14]] } };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function noot(n, t, duur, sterk, golf, filter, aan = .02) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = golf; o.frequency.value = hz(n); o.detune.value = Math.random() * 8 - 4; f.type = 'lowpass'; f.frequency.value = filter; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sterk, t + aan); g.gain.exponentialRampToValueAtTime(.0004, t + duur); o.connect(f).connect(g).connect(uit); o.start(t); o.stop(t + duur + .05); }
  function plan() {
    while (volgende < ac.currentTime + 1.2) { const T = TIJD[tijd] || TIJD.heden, s = maat % 16, A = T.ak[(maat >> 4) % 4], t = volgende, deel = (maat >> 6) % 4;
      if (s === 0) for (const n of A) noot(T.grond + 12 + n, t, T.slag * 17, .035, T.golf, 520 + deel * 120, T.slag * 4); if (s % 8 === 0) noot(T.grond - 12 + A[0], t, T.slag * 7, .16, 'sine', 300, .05); if (onrust && s % 2 === 0) noot(T.grond - 12 + A[0], t, .22, .13, 'square', 180);
      const speelt = deel !== 0 && Math.random() < [.0, .32, .2, .42][deel] * (s % 2 ? .5 : 1); if (speelt) { const n = A[Math.floor(Math.random() * 4)] + (Math.random() < .3 ? 24 : 12); noot(T.grond + 12 + n, t, 2.6, .075, tijd === 'heden' || tijd === 'koud' ? 'sine' : 'triangle', 1900); noot(T.grond + 12 + n, t + T.slag * 1.5, 2.2, .025, 'sine', 1200); }
      if (tijd === 'heden' && s % 4 === 2) noot(94, t, .05, .012, 'square', 6000, .002); if (T.kras && Math.random() < .6) noot(80 + Math.random() * 30, t + Math.random() * T.slag, .02, T.kras, 'square', 3500, .001); volgende += T.slag; maat++; }
  }
  async function start() {
    if (bezig) return; bezig = true; toon(); if (eigen === null) try { const r = await fetch('muziek.mp3', { method: 'HEAD' }); eigen = r.ok && /audio/.test(r.headers.get('content-type') || ''); } catch { eigen = false; } if (!bezig) return;
    if (eigen) { geluid ??= Object.assign(new Audio('muziek.mp3'), { loop: true }); geluid.volume = K.volume / 100; try { await geluid.play(); } catch { stop(); } return; }
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (!uit) { uit = ac.createGain(); const v = ac.createDelay(1), f = ac.createGain(), k = ac.createDynamicsCompressor(); v.delayTime.value = .42; f.gain.value = .34; uit.connect(k); uit.connect(v); v.connect(f).connect(v); f.connect(k); k.connect(ac.destination); } uit.gain.value = K.volume / 60; await ac.resume(); volgende = ac.currentTime + .1; clearInterval(klok); klok = setInterval(plan, 300); plan();
  }
  function stop() { bezig = false; clearInterval(klok); geluid?.pause(); ac?.suspend(); toon(); }
  function toon() { knop.textContent = bezig ? 'Muziek uit' : 'Muziek aan'; knop.setAttribute('aria-pressed', bezig); vol.parentElement.hidden = !bezig; vol.value = K.volume; }
  knop.onclick = e => { e.stopPropagation(); K.aan = !bezig; bezig ? stop() : start(); bewaar(); }; vol.oninput = () => { K.volume = +vol.value; if (uit) uit.gain.value = K.volume / 60; if (geluid) geluid.volume = K.volume / 100; bewaar(); };
  document.addEventListener('visibilitychange', () => { if (!bezig || eigen) return; clearInterval(klok); if (!document.hidden) { volgende = Math.max(volgende, ac.currentTime + .1); klok = setInterval(plan, 300); } else klok = setInterval(plan, 900); });
  if (K.aan) addEventListener('click', e => { if (!d.contains(e.target)) start(); }, { once: true }); toon(); window.Muziek = { zet(e, o) { tijd = e; onrust = o; }, bezig: () => bezig };
})();
