// Ana sayfa: tanıtım bölümleri panelin içinde, kendi gölge kökünde durur.
import { V } from './ortak.js';
const ac = i => { const h = document.getElementById(i), r = h.attachShadow({ mode: 'open' }); r.append(document.getElementById('anaStil').content.cloneNode(true), document.getElementById(i + 'T').content); return r; }, kokU = ac('ana'), kokA = ac('ana2');
const kay = id => { if (V.sekme !== 'ana') V.git('ana'); (kokU.getElementById(id) || kokA.getElementById(id))?.scrollIntoView(); };
for (const r of [kokU, kokA]) r.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const h = a.getAttribute('href').slice(1); h.startsWith('s-') ? V.git(h.slice(2)) : kay(h); });
document.querySelectorAll('[data-kay]').forEach(b => b.onclick = () => kay(b.dataset.kay));
{
const { EPOSTA } = SITE, TEL = ULAS.W;

[...kokU.querySelectorAll('[data-marka]'), ...kokA.querySelectorAll('[data-marka]')].forEach(e => e.textContent = SITE.MARKA);
const $ = i => kokU.getElementById(i) || kokA.getElementById(i), n2 = x => x.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Örnek plan, santimetre: [x, y, genişlik, yükseklik]
const kolon = [0, 420, 800, 1170].flatMap(x => [0, 390, 740].map(y => [x, y, 30, 60]));
const ic = [[430, 20, 10, 760], [20, 410, 410, 10], [440, 300, 740, 10], [810, 310, 10, 470], [820, 540, 360, 10]];
const oda = [[20, 20, 410, 390, 'Yatak odası'], [20, 420, 410, 360, 'Çocuk odası'], [440, 20, 740, 280, 'Salon'], [440, 310, 370, 470, 'Mutfak'], [820, 310, 360, 230, 'Banyo'], [820, 550, 360, 230, 'Çalışma']];
const kapi = [[430, 200, 10, 90], [330, 410, 90, 10], [700, 300, 90, 10], [810, 330, 10, 90], [810, 570, 10, 90]], pen = [[150, 0], [700, 0], [950, 0], [150, 780], [550, 780], [930, 780]];
const A = kolon.reduce((t, k) => t + k[2] * k[3] / 1e4, 0), D = oda.reduce((t, o) => t + o[2] * o[3] / 1e4, 0), I = ic.reduce((t, d) => t + Math.max(d[2], d[3]) / 100, 0), X = (40 + 38.4) / 2;
const isler = {
  kolon: ['Kolon betonu', 'm³', A * 3, `12 kolon, ${n2(A)} m² × 3,00 m`], dis: ['Dış duvar', 'm²', X * 2.8 - 6 * 1.5 * 1.4, `${n2(X)} m × 2,80 m, 6 pencere düşüldü`], ic: ['İç duvar', 'm²', I * 2.8 - 5 * .9 * 2.1, `${n2(I)} m × 2,80 m, 5 kapı düşüldü`], doseme: ['Şap', 'm²', D, '6 mahalin net alanı'], kapi: ['İç kapı', 'adet', 5, 'Plandaki kapı sayısı'] };
let sec = 'dis';
const r = ([x, y, w, h], c, p = '') => `<rect x="${x}" y="${800 - y - h}" width="${w}" height="${h}" class="${c}" ${p}/>`, on = k => sec === k ? ' on' : '';
function ciz() {
  $('plan').innerHTML = `<svg viewBox="-20 -20 1240 840" role="img" aria-label="Örnek kat planı, ${isler[sec][0]} işaretli">`
    + `<g data-p="doseme">${oda.map(o => r(o, on('doseme') || 'z', sec === 'doseme' ? '' : 'fill="transparent"')).join('')}</g>`
    + `<g data-p="dis">${sec === 'dis' ? `<path fill="#F97316" fill-rule="evenodd" d="M0 0H1200V800H0ZM20 20V780H1180V20Z"/>` : '<path fill="transparent" stroke="transparent" stroke-width="16" fill-rule="evenodd" d="M0 0H1200V800H0ZM20 20V780H1180V20Z"/>'}<rect class="s" style="pointer-events:none" x="0" y="0" width="1200" height="800"/><rect class="s" style="pointer-events:none" x="20" y="20" width="1160" height="760"/></g>`
    + `<g data-p="ic">${ic.map(d => r(d, 's' + on('ic'), sec === 'ic' ? 'style="fill:#F97316;stroke-width:4"' : 'style="fill:var(--bg)"')).join('')}</g>`
    + pen.map(([x, y]) => r([x, y, 150, 20], 's', 'style="fill:var(--bg);stroke-width:3"')).join('')
    + `<g data-p="kapi">${kapi.map(([x, y, w, h]) => { const Y = 800 - y - h, dik = h > w, m = sec === 'kapi'; return `<rect x="${x - (dik ? 4 : 0)}" y="${Y - (dik ? 0 : 4)}" width="${w + (dik ? 8 : 0)}" height="${h + (dik ? 0 : 8)}" fill="${m ? '#F97316' : 'var(--bg)'}"/><path d="${dik ? `M${x + 10} ${Y + 90}h90A90 90 0 0 0 ${x + 10} ${Y}` : `M${x} ${Y}v-90A90 90 0 0 1 ${x + 90} ${Y}`}" stroke="var(--ink)" stroke-width="3" fill="${m ? '#F97316' : 'transparent'}"/>`; }).join('')}</g>`
    + `<g data-p="kolon">${kolon.map(k => r(k, sec === 'kolon' ? 's' : 'd', sec === 'kolon' ? 'style="fill:#F97316;stroke-width:6"' : '')).join('')}</g>`
    + oda.map(o => `<text class="t" style="pointer-events:none${sec === 'doseme' ? ';fill:#111' : ''}" x="${o[0] + o[2] / 2 + 20}" y="${800 - o[1] - o[3] / 2 + 8}">${o[4]}</text>`).join('') + '</svg>';
  $('sec').innerHTML = Object.entries(isler).map(([k, v]) => `<button type="button" data-p="${k}" aria-pressed="${k === sec}">${v[0]}</button>`).join('');
  yaz();
}
function yaz() { const [ad, br, q, f] = isler[sec], k = +$('kat').value; $('ad').textContent = `${ad}, ${k} kat`; $('q').textContent = (br === 'adet' ? q * k : n2(q * k)) + ' ' + br; $('fo').textContent = `Bir katta ${br === 'adet' ? q : n2(q)} ${br}: ${f}`; $('kn').textContent = k; }
const tik = e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; sec = p; const f = kokA.activeElement?.dataset?.p; ciz(); if (f) $('sec').querySelector(`[data-p=${p}]`).focus(); };
$('plan').onclick = tik; $('sec').onclick = tik; $('kat').oninput = yaz; ciz();

const li = l => l.map(([a, b]) => `<li><b style="font-weight:500">${a}</b><span>${b}</span></li>`).join('');
$('st').innerHTML = li([['Temel', 'Radye betonu, hatıl, grobeton ve yalıtım alanı'], ['Kolon ve perde', 'Beton, kalıp, boyuna demir ve etriye'], ['Kiriş', 'Net açıklıkla beton, kalıp ve detaydaki demirler'], ['Döşeme', 'Kiriş aralarında net alan, beton ve kalıp'], ['Merdiven', 'Plak, basamak ve sahanlık betonu, kalıp']]);
$('mi').innerHTML = li([['Duvar', 'Kalınlığına göre ayrı, kapı boşlukları düşülmüş'], ['Sıva ve boya', 'Mahal mahal, projedeki kaplama koduna göre'], ['Döşeme kaplaması', 'Seramik, parke, mermer, şap ve tesviye'], ['Tavan', 'Asma tavan, alçı ve tavan boyası'], ['Kapı ve pencere', 'Koduna ve ölçüsüne göre adet']]);
$('tb').innerHTML = [['S1 - S12', '30/60', '12 × 0,30 × 0,60 × 3,00', n2(A * 3) + ' m³']].flatMap(() => kolon.slice(0, 5).map((_, i) => `<tr><td>S${i + 1}<td>30/60 cm<td>0,30 × 0,60 × 3,00 m<td class="r">${n2(.54)} m³</tr>`)).join('') + `<tr><td>S6 - S12<td>30/60 cm<td>7 × 0,54 m³<td class="r">${n2(3.78)} m³</tr><tr class="top"><td colspan="3">Kolon betonu, bir kat<td class="r">${n2(A * 3)} m³</tr>`;

const wB = document.createElement('a'); if (TEL) { wB.id = 'waB'; wB.target = '_blank'; wB.rel = 'noopener'; wB.textContent = 'WhatsApp’tan yaz'; kokA.append(wB); }
const mesaj = () => { const v = i => $(i).value.trim(), kim = [v('fad'), v('ffirma')].filter(Boolean).join(', '); return `Merhaba, metraj için teklif almak istiyorum.${kim ? `\n${kim}` : ''}\nProje: ${v('ftur')}\nİhtiyaç: ${v('fis')}${v('fnot') ? `\n${v('fnot')}` : ''}\nDWG dosyasını ekte gönderiyorum.`; };
$('bag').innerHTML = (TEL ? '<a class="btn" id="wa" target="_blank" rel="noopener">WhatsApp’tan gönder</a>' : '') + (EPOSTA ? '<a class="btn" id="ep">E-posta yaz</a>' : '') + '<button type="button" id="kop">Mesajı kopyala</button>';
const msj = () => { const m = mesaj(); $('ulas').innerHTML = ULAS.liste(m); if (TEL) wB.href = `https://wa.me/${TEL}?text=${encodeURIComponent(m)}`; $('msj').textContent = m; if (TEL) $('wa').href = `https://wa.me/${TEL}?text=${encodeURIComponent(m)}`; if (EPOSTA) $('ep').href = `mailto:${EPOSTA}?subject=${encodeURIComponent('Metraj teklifi')}&body=${encodeURIComponent(m)}`; };
$('f').oninput = msj; $('f').onsubmit = e => e.preventDefault(); msj();
// Seçilen dosyayı panele taşır
const gonder = async f => { if (!f) return; if (!/\.(dwg|dxf)$/i.test(f.name)) { $('akt').textContent = 'Yalnız DWG veya DXF dosyası açılır.'; return; } $('akt').textContent = ''; V.git('cizim'); const t = new DataTransfer(); t.items.add(f); const d = document.getElementById('dosya'); d.files = t.files; d.dispatchEvent(new Event('change')); }, bk = $('birak');
$('sec1').onclick = () => $('dwg').click(); $('dwg').onchange = e => { gonder(e.target.files[0]); e.target.value = ''; }; bk.ondragover = e => { e.preventDefault(); bk.classList.add('uzer'); }; bk.ondragleave = () => bk.classList.remove('uzer'); bk.ondrop = e => { e.preventDefault(); bk.classList.remove('uzer'); gonder(e.dataTransfer.files[0]); };
$('kop').onclick = async () => { try { await navigator.clipboard.writeText(mesaj()); $('kop').textContent = 'Kopyalandı'; } catch { $('kop').textContent = 'Mesajı seçip kopyala'; } };
}
// Tarayıcının geri tuşu bölümler arasında çalışır
const git = V.git, yer = () => location.hash.slice(1); V.git = s => { git(s); const y = '#' + V.sekme; if (location.hash !== y) history.pushState(null, '', location.pathname + location.search + y); };
addEventListener('popstate', () => { const s = yer() || 'ana'; s === 'teklif' ? kay(s) : git(s); }); const ilk = yer(); ilk === 'teklif' ? kay(ilk) : git(ilk || 'ana');
