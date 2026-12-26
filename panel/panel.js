// Giriş noktası: bölümler arası geçiş, şantiye seçimi, örnek proje.
import { $, es, V, ornek, gercek, santiyeler, ayar, yaz, yid, yazilir, baglan, bugun, ayId } from './ortak.js';
import { coz, olcek, YONTEM } from './motor.js';
import { hakHesap } from './hesap.js';
import { plan, kalemler, isciler, firmalar, hareketler, gunT, plan1, kalem2, isci2 } from './ornek.js';
import * as M from './moduller.js';
import * as Cz from './cizim.js';
const CIZ = { ...(document.getElementById('ana') ? { ana: M.genelCiz } : {}), genel: M.genelCiz, cizim: Cz.cizimCiz, metraj: M.mCiz, hakedis: M.hCiz, puantaj: M.pCiz, firma: M.fCiz, rapor: M.rCiz };
V.ciz = () => {
  const o = V.mod === 'ornek', l = santiyeler(); if (!l.some(s => s.id === V.akt)) { V.akt = l[0].id; M.hSifir(); }
  $('seritY').textContent = o ? 'Örnek proje gösteriliyor. Buradaki değişiklikler kaydedilmez.' : !V.hazir ? 'Kayıtların yükleniyor.' : V.dbYok ? 'Bu görünümde kayıt yapılamıyor, sayfayı kapatınca girdiklerin silinir.' : 'Kendi projen açık. Kayıtlar yalnız bu tarayıcıda durur, düzenli yedek al.'; $('gecis').textContent = o ? 'Kendi projemi aç' : 'Örneğe bak'; $('gecis').className = o ? 'ana' : '';
  $('sant').innerHTML = l.map(s => `<option value="${es(s.id)}" ${s.id === V.akt ? 'selected' : ''}>${es(s.ad || 'Adsız şantiye')}</option>`).join('');
  document.querySelectorAll('#menu nav button').forEach(b => b.dataset.s === V.sekme ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); for (const s in CIZ) $(s === 'cizim' ? 'cizim-b' : s).hidden = s !== V.sekme && !(s === 'genel' && V.sekme === 'ana'); if ($('ana2')) $('ana2').hidden = V.sekme !== 'ana';
  CIZ[V.sekme]();
};
V.git = s => { V.sekme = CIZ[s] ? s : 'genel'; V.ciz(); scrollTo(0, 0); };
V.gec = (m, cizimKalsin) => { V.secildi = true; V.mod = m; V.D = m === 'ornek' ? ornek : gercek; V.akt = santiyeler().some(s => s.id === V.akt) ? V.akt : santiyeler()[0].id; M.hSifir(); if (m === 'ornek') Cz.ornekAc(); else if (!cizimKalsin) Cz.bosalt(); V.ciz(); };
document.querySelector('#menu nav').onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) V.git(s); };
$('gecis').onclick = () => V.gec(V.mod === 'ornek' ? 'gercek' : 'ornek');
$('sant').onchange = e => { V.akt = e.target.value; M.hSifir(); V.ciz(); };
$('hizP').onclick = M.bugunIsle; $('hizH').onclick = M.hakAc;
let gen = innerWidth; addEventListener('resize', () => { if (innerWidth !== gen && ['genel', 'ana'].includes(V.sekme)) { gen = innerWidth; M.genelCiz(); } });
{ const c = coz(plan), O = ad => olcek(c.katman.find(l => l.ad === ad).o, .01), D = ornek, m = [{}, {}, {}], ayE = a => gunT(a, 1).slice(0, 7);
  D.ayar.set('proje', { id: 'proje', s: 0, ad: 'Başakşehir Konut Projesi', isveren: 'Örnek Yapı Kooperatifi', yuklenici: 'Örnek İnşaat', plan: Object.fromEntries(plan1.map((t, i) => [ayE(i - 2), t])) }); D.ayar.set('depo', { id: 'depo', s: 1, ad: 'İkitelli Lojistik Merkezi', isveren: 'Örnek Lojistik', yuklenici: 'Örnek İnşaat', plan: Object.fromEntries([1800000, 2600000, 4200000, 3900000].map((t, i) => [ayE(i), t])) });
  kalemler.forEach(([poz, ad, kat, y, ek, fiyat, mk, satir], i) => { const id = 'k' + i; D.kalem.set(id, { id, s: i, poz, ad, kat, dosya: kat ? 'Örnek' : '', y, br: YONTEM[y].br, o: kat ? O(kat) : {}, fiyat, satir, ...ek }); mk.forEach((q, j) => m[j][id] = q); });
  const k1 = [...D.kalem.values()]; let on = null; m.forEach((mk, i) => { const h = { id: 'h' + i, no: i + 1, bas: gunT(i - 2, 1), tarih: gunT(i - 2, i < 2 ? 31 : 25), kdv: 20, tev: 4, tem: 5, sto: 0, av: i === 2 ? 25000 : 0, ff: 0, kes: 0, m: mk }; if (i < 2) h.son = on = hakHesap(k1, h, on); D.hakedis.set(h.id, h); });
  const m2 = {}; kalem2.forEach(([poz, ad, br, q, fiyat, y, satir], i) => { const id = 'd' + i; D.kalem.set(id, { id, pr: 'depo', s: i, poz, ad, br, y: 'elle', o: {}, q, fiyat, satir }); m2[id] = y; }); D.hakedis.set('e1', { id: 'e1', pr: 'depo', no: 1, bas: gunT(0, 1), tarih: gunT(0, 25), kdv: 20, tev: 4, tem: 5, sto: 0, av: 0, ff: 0, kes: 0, m: m2 });
  firmalar.forEach(([ad, tur], i) => D.firma.set('f' + i, { id: 'f' + i, s: i, ad, tur })); hareketler.forEach(([f, tur, kat, ad, tutar, a, g], i) => D.hareket.set('r' + i, { id: 'r' + i, s: i, firma: 'f' + f, tur, kat, ad, tutar, tarih: gunT(a, g) }));
  const bg = +bugun().slice(8), doldur = (l, pr, on, aylar) => { l.forEach(([ad, go, ekip, yt, y, y2], i) => D.isci.set(on + i, { id: on + i, ...(pr && { pr }), s: i, ad, go, ekip, yt, y, y2 })); for (const a of aylar) { const ay = ayE(a), [Y, Mo] = ay.split('-').map(Number), n = a ? new Date(Y, Mo, 0).getDate() : bg, p = { id: pr ? pr + '_' + ay : ay, ...(pr && { pr }), ay, g: {}, ms: {}, av: {}, u: {}, u2: {}, ek: {} }; l.forEach(([, , , yt, y, y2], i) => { if (a === -2 && i > 8 || a === -1 && i > 9) return; const id = on + i; p.u[id] = y; if (y2) { p.u2[id] = y2; p.ek[id] = 38; } if (!a && i === 1) p.av[id] = 15000; const G = p.g[id] = {}, S = p.ms[id] = {}, z = a * 5 + 10; for (let g = 1; g <= n; g++) if (new Date(Y, Mo - 1, g).getDay()) { G[g] = yt === 'm2' ? 16 + (g * 7 + z) % 8 : yt === 'saat' ? 8 : (g + i * 3 + z) % 29 === 0 ? 'R' : (g + i * 7 + z) % 31 === 0 ? 'I' : (g * 2 + i + z) % 19 === 0 ? .5 : (g + i * 5 + z) % 27 === 0 ? 'D' : 1; if (yt === 'gunluk' && (g + i) % 7 === 0 && G[g] === 1) S[g] = 2 + g % 2; } }); D.puantaj.set(p.id, p); } };
  doldur(isciler, '', 'w', [-2, -1, 0]); doldur(isci2, 'depo', 'v', [0]); }
const basla = d => { if (d?.sekme) { V.sekme = CIZ[d.sekme] ? d.sekme : 'genel'; V.ay = d.ay || V.ay; } V.gec('ornek'); V.secildi = false; if (d?.mod === 'gercek') { V.akt = d.akt || 'proje'; V.gec('gercek'); } baglan(); };
window.claude?.hot?.snapshot?.(() => ({ sekme: V.sekme, mod: V.mod, ay: V.ay, akt: V.akt })); window.claude?.hot?.ready ? window.claude.hot.ready(basla) : basla(window.claude?.hot?.data);
