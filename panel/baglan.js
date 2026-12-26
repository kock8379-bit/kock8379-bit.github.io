// Paneli sitenin geri kalanına bağlar: ana sayfadan gelen dosya, "Bize yaptır" ve iletişim çekmecesi.
import { $, V, sirali, ayar } from './ortak.js';
import { cekAc } from './gorunum.js';
const mesaj = () => { const n = V.mod === 'gercek' ? sirali('kalem') : [], d = [...new Set(n.map(r => r.dosya).filter(Boolean))].slice(0, 3); return `Merhaba, panelinizden yazıyorum.${V.mod === 'gercek' && ayar().ad ? `\nŞantiye: ${ayar().ad}` : ''}${d.length ? `\nProje dosyası: ${d.join(', ')}` : ''}${n.length ? `\nPanelde ${n.length} metraj kalemi çıktı.` : ''}\nBu projenin metrajı için teklif almak istiyorum. DWG dosyasını gönderiyorum.`; };
const ac = () => { $('uM').value = mesaj(); ciz(); cekAc('dU'); }, ciz = () => { $('uL').innerHTML = ULAS.liste($('uM').value); };
document.querySelectorAll('.bizeY').forEach(b => { b.hidden = !ULAS.var1; b.onclick = ac; }); $('uM').oninput = ciz; $('uF').onsubmit = e => e.preventDefault();
document.addEventListener('click', e => { if (ULAS.var1 && e.target.closest('a[href="../#teklif"]')) { e.preventDefault(); ac(); } });
const p = new URLSearchParams(location.search);
if (p.has('dosya')) { p.delete('dosya'); history.replaceState(null, '', location.pathname + (String(p) ? '?' + String(p).replace(/=$/, '') : '')); ULAS.al().then(v => { if (!v) return; V.git('cizim'); const t = new DataTransfer(); t.items.add(new File([v.f], v.ad)); $('dosya').files = t.files; $('dosya').dispatchEvent(new Event('change')); }).catch(() => V.bildir?.('Dosya aktarılamadı, buradan yeniden yükle.')); }
