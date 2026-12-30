// İnternetsiz çalışma. Önce ağdan yenisini alır, ağ yoksa saklananı verir; büyük kütüphaneler hep saklanandan gelir.
const AD = 'panel-1', DOS = ["index.html", "iletisim.js", "ulas.js", "kur.js", "gizlilik.html", "font/inter.css", "panel/ana.js", "panel/baglan.js", "panel/baglanti.js", "panel/cizim.js", "panel/ek.js", "panel/gorunum.js", "panel/hesap.js", "panel/mimari.js", "panel/moduller.js", "panel/motor.js", "panel/okuyucu.js", "panel/ornek.js", "panel/ortak.js", "panel/panel.js", "panel/pdf.js", "panel/prota.js", "panel/statik.js", "panel/tesisat.js"], LIB = ["panel/lib/libredwg-wasm.js", "panel/lib/libredwg-web.js", "panel/lib/libredwg-web.wasm", "panel/lib/pdfmake.min.js", "panel/lib/vfs_fonts.js", "panel/lib/xlsx.full.min.js", "font/inter-latin-ext.woff2", "font/inter-latin.woff2", "gorsel/ikon-192.png"];
addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(['./', ...DOS, ...LIB])).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(a => a !== AD).map(a => caches.delete(a)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const sakla = r => { if (r.ok && r.type === 'basic') { const k = r.clone(); e.waitUntil(caches.open(AD).then(c => c.put(e.request, k))); } return r; }, eski = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(/\/(lib|font|gorsel)\//.test(u.pathname) ? eski().then(r => r || fetch(e.request).then(sakla)) : fetch(e.request, { cache: 'no-cache' }).then(sakla).catch(() => eski().then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
