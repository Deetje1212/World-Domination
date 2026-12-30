// Achtergrondmuziek via de officiële YouTube-speler. YouTube vraagt dat de speler zichtbaar blijft zolang hij speelt.
(() => {
  const VIDEO = 'NMl7eRYXPyc'; // andere muziek? Zet hier het stuk na "watch?v=" uit de YouTube-link.
  const lees = () => { try { return JSON.parse(localStorage.getItem('wm_muziek')) || {}; } catch { return {}; } }; let K = { aan: innerWidth > 760, volume: 30, ...lees() }, speler = null, klaar = false, bezig = false, fout = '';
  const bewaar = () => { try { localStorage.setItem('wm_muziek', JSON.stringify(K)); } catch {} };
  const d = document.createElement('div'); d.id = 'muziek'; d.innerHTML = '<div class="scherm" hidden><div id="ytspeler"></div></div><p role="status" hidden></p><div class="rij"><button type="button" class="knop klein"></button><label hidden><input aria-label="Volume van de muziek" type="range" min="0" max="100" step="1"></label></div>'; document.body.append(d);
  const scherm = d.querySelector('.scherm'), tekst = d.querySelector('p'), knop = d.querySelector('button'), vol = d.querySelector('input');
  function toon() { knop.textContent = bezig ? 'Muziek uit' : 'Muziek aan'; knop.setAttribute('aria-pressed', bezig); scherm.hidden = !bezig || !!fout; vol.parentElement.hidden = !bezig || !!fout; vol.value = K.volume; tekst.hidden = !fout; tekst.textContent = fout; document.body.classList.toggle('muziekaan', bezig && !fout); }
  const api = () => new Promise((ja, nee) => { if (window.YT?.Player) return ja(); window.onYouTubeIframeAPIReady = ja; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); nee(); }; document.head.append(s); });
  function stop(m = '') { if (speler) { try { speler.destroy(); } catch {} speler = null; } klaar = false; scherm.innerHTML = '<div id="ytspeler"></div>'; fout = m; bezig = false; toon(); }
  async function start() {
    if (bezig) return; bezig = true; fout = ''; toon(); try { await api(); } catch { return stop('YouTube is niet bereikbaar. Een adblocker kan de muziek tegenhouden.'); } if (!bezig || speler) return;
    speler = new YT.Player('ytspeler', { width: '100%', height: '100%', videoId: VIDEO, playerVars: { autoplay: 1, loop: 1, playlist: VIDEO, playsinline: 1, rel: 0, origin: location.origin }, events: {
      onReady: e => { klaar = true; e.target.setVolume(K.volume); e.target.playVideo(); },
      onStateChange: e => { if (e.data === 0) { e.target.seekTo(0); e.target.playVideo(); } },
      onError: e => stop([101, 150].includes(e.data) ? 'De maker laat niet toe dat deze video op andere sites speelt.' : e.data === 100 ? 'Deze video bestaat niet meer of is privé.' : `YouTube kan deze video hier niet afspelen (fout ${e.data}).`) } });
  }
  knop.onclick = e => { e.stopPropagation(); if (bezig) { K.aan = false; stop(); } else { K.aan = true; start(); } bewaar(); };
  vol.oninput = () => { K.volume = +vol.value; if (klaar) { speler.unMute?.(); speler.setVolume(K.volume); } bewaar(); };
  // Browsers laten geluid pas toe na een klik, dus we wachten op de eerste. Op een gsm staat de muziek standaard uit, omdat de speler daar veel plaats inneemt.
  if (K.aan) addEventListener('click', e => { if (!d.contains(e.target)) start(); }, { once: true });
  toon();
})();
