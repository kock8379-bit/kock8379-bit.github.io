// Telefona kurma: internetsiz çalışma ve “Şimdi kur” düğmesi.
if ('serviceWorker' in navigator && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
{ let ist = null; const el = i => document.getElementById('ana2')?.shadowRoot?.getElementById(i), g = v => { const b = el('kurB'); if (b) b.hidden = !v; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ist = e; g(true); }); addEventListener('appinstalled', () => { ist = null; g(false); });
  addEventListener('load', () => { const b = el('kurB'); if (!b) return; b.hidden = !ist; b.onclick = async () => { await ist?.prompt(); ist = null; g(false); }; if (matchMedia('(display-mode:standalone)').matches || navigator.standalone || window.Capacitor) el('kur').hidden = true; }); }
