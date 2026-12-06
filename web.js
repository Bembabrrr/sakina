/* Sakina version web (iPhone) : remplace le pont Android « AN ». */
'use strict';
window.WEB = true;
(() => {
  const AUDIO = 'sakina-audio', PAGES = 'sakina-pages', ready = new Map();
  const urls = (folder, s, count) => {
    const base = 'https://everyayah.com/data/' + folder + '/', p = n => String(n).padStart(3, '0'), out = [base + '001001.mp3'];
    for (let a = 1; a <= count; a++) out.push(base + p(s) + p(a) + '.mp3');
    return out;
  };
  let cancel = false, running = false, pagesRunning = false;
  const ms = navigator.mediaSession;
  window.AN = {
    web: true,
    theme() {},
    media(title, sub, playing) {
      if (!ms) return;
      if (!title) { ms.metadata = null; return; }
      ms.metadata = new MediaMetadata({title, artist: sub, album: 'Sakina', artwork: [{src: 'icone-512.png', sizes: '512x512', type: 'image/png'}]});
      ms.playbackState = playing ? 'playing' : 'paused';
    },
    cached: url => caches.open(AUDIO).then(c => c.match(url)),
    ready: url => ready.get(url),
    preload(url) {   // verset suivant préparé à l'avance (3 gardés au plus)
      if (ready.has(url)) return;
      this.cached(url).then(r => r && r.blob()).then(b => {
        if (!b) return;
        ready.set(url, URL.createObjectURL(b));
        if (ready.size > 3) { const [k, v] = ready.entries().next().value; URL.revokeObjectURL(v); ready.delete(k); }
      }).catch(() => {});
    },
    async download(folder, s, count) {
      if (running) return;
      running = true; cancel = false;
      try {
        const c = await caches.open(AUDIO), list = urls(folder, s, count);
        for (let i = 0; i < list.length; i++) {
          if (cancel) return;
          if (!await c.match(list[i])) {
            const r = await fetch(list[i]);
            if (!r.ok) throw new Error(r.status);
            await c.put(list[i], r);
          }
          onDl(folder, s, i + 1, list.length);
        }
      } catch (e) { onDl(folder, s, -1, 0); } finally { running = false; }
    },
    cancelDl() { cancel = true; },
    async removeSurah(folder, s, count) {
      const c = await caches.open(AUDIO);
      urls(folder, s, count).slice(1).forEach(u => c.delete(u));
    },
    async allPages(imgUrl, say) {
      if (pagesRunning) return;
      pagesRunning = true;
      const c = await caches.open(PAGES);
      let next = 1, done = 0, bad = 0;
      const one = async () => {
        while (next <= 604) {
          const u = imgUrl(next++);
          try { if (!await c.match(u)) await c.put(u, await fetch(u, {mode: 'no-cors'})); } catch (e) { bad++; }
          say(++done + ' / 604 pages' + (done === 604 ? (bad ? ' · ' + bad + ' manquantes, réessaie' : ' · terminé') : ' (reste sur l’appli)'));
        }
      };
      try { await Promise.all([one(), one(), one(), one()]); } finally { pagesRunning = false; }
    }
  };
  if (ms) {
    [['play', 'play'], ['pause', 'pause'], ['nexttrack', 'next'], ['previoustrack', 'prev']].forEach(([a, c]) => {
      try { ms.setActionHandler(a, () => window.mediaCmd && mediaCmd(c)); } catch (e) {}
    });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
