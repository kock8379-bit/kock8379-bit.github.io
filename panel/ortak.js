// Ortak yardımcılar ve kayıt katmanı. Örnek proje bellekte, gerçek kayıtlar db'de durur.
export const $ = i => document.getElementById(i), es = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const F = (x, n = 2) => (+x || 0).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n }), Q = x => (+x || 0).toLocaleString('tr-TR', { maximumFractionDigits: 3 });
export const PB = { '₺': 'Türk lirası', '$': 'ABD doları', '€': 'Euro', '₼': 'Azerbaycan manatı', '₸': 'Kazakistan tengesi', '£': 'Sterlin' };
export const pb = () => ayar().pb || '₺', TL = x => F(x) + ' ' + pb(), eksi = x => (x > 0 ? '−' : '') + TL(Math.abs(x) * (x < 0 ? -1 : 1));
// "1.250,50" ve "1250.5" ikisi de okunur. para: "1.250" bin iki yüz ellidir; ölçüde ondalıktır.
export const say = (s, para) => { s = String(s).trim().replace(/[₺$€₼₸£%\s]/g, ''); const ek = /^[-−]/.test(s) ? -1 : 1; s = s.replace(/^[-−]/, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (para && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = parseFloat(s); return isFinite(n) ? n * (ek < 0 ? 0 : 1) : 0; };
export const yid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), iki = n => String(n).padStart(2, '0');
export const gunYaz = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`, bugun = () => gunYaz(new Date()), trT = s => (s || '').split('-').reverse().join('.');
export const GR = ['kalem', 'hakedis', 'isci', 'puantaj', 'ayar', 'firma', 'hareket'], bosDepo = () => Object.fromEntries(GR.map(g => [g, new Map()]));
export const ornek = bosDepo(), gercek = bosDepo();
/** Sayfanın ortak durumu */
export const V = { D: ornek, mod: 'ornek', sekme: 'genel', ay: bugun().slice(0, 7), akt: 'proje', hazir: false, dbYok: false, secildi: false };
let db = null;
export const yazilir = () => V.mod === 'ornek' || V.hazir;
export const santiyeler = () => { const l = [...V.D.ayar.values()].sort((a, b) => (a.s ?? 0) - (b.s ?? 0)); return l.length ? l : [{ id: 'proje', ad: '' }]; };
export const ayar = () => V.D.ayar.get(V.akt) || { id: V.akt, ad: '' };
export const sirali = g => [...V.D[g].values()].filter(o => (o.pr || 'proje') === V.akt).sort((a, b) => (a.no ?? a.s ?? 0) - (b.no ?? b.s ?? 0));
export const ayId = ay => V.akt === 'proje' ? ay : V.akt + '_' + ay, ayDoc = (ay = V.ay) => V.D.puantaj.get(ayId(ay)) || { id: ayId(ay), ay, g: {}, av: {}, u: {} };
const kuyruk = new Map();
export function yaz(g, o) { if (g !== 'ayar' && !o.pr) o = { ...o, pr: V.akt }; V.D[g].set(o.id, o); if (V.D === gercek && db) gonder(g, o.id, o); return o; }
export function sil(g, id) { V.D[g].delete(id); if (V.D === gercek && db) gonder(g, id, null); }
async function gonder(g, id, o) {
  const y = g + '/' + id, b = kuyruk.get(y); if (b) { b.o = o; b.v = 1; return; }
  const k = { o, v: 1 }; kuyruk.set(y, k); $('durum').textContent = 'Kaydediliyor';
  try { while (k.v) { k.v = 0; if (k.o) await db.doc(y).set(JSON.parse(JSON.stringify(k.o))); else await db.doc(y).delete(); } kuyruk.delete(y); if (!kuyruk.size) $('durum').textContent = 'Kaydedildi'; }
  catch (e) { kuyruk.delete(y); $('durum').textContent = 'Kaydedilemedi. Tarayıcının kayıt alanı dolmuş olabilir, yedek al.'; }
}
let bekle = false;
export const yazarken = () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'file';
document.addEventListener('focusout', () => setTimeout(() => { if (bekle && !yazarken()) { bekle = false; V.ciz(); } }));
export async function baglan() {
  try { db = await window.claude?.use?.('db') ?? null; } catch { db = null; }
  if (!db) { V.dbYok = true; V.hazir = true; V.ciz(); return; }
  const gelen = new Set(), z = setTimeout(() => { if (!V.hazir) $('durum').textContent = 'Kayıtlara ulaşılamadı. Sayfayı yenile.'; }, 10000);
  for (const g of GR) db.collection(g).onSnapshot(s => {
    const m = new Map(s.docs.map(d => [d.id, { ...structuredClone(d.data()), id: d.id }]));
    for (const [y, k] of kuyruk) if (y.startsWith(g + '/')) { const id = y.slice(g.length + 1); k.o ? m.set(id, k.o) : m.delete(id); }
    gercek[g] = m; if (!s.metadata?.fromCache) gelen.add(g);
    if (!V.hazir && gelen.size === GR.length) { V.hazir = true; clearTimeout(z); $('durum').textContent = ''; if (!V.secildi && GR.some(x => gercek[x].size)) { V.gec('gercek'); return; } V.ciz(); }
    else if (V.hazir && V.mod === 'gercek') yazarken() ? bekle = true : V.ciz();
  }, () => { clearTimeout(z); $('durum').textContent = 'Kayıtlara ulaşılamadı. Sayfayı yenile.'; });
}
/** İki dokunuşla onay: ilk dokunuşta düğme yazısı değişir. */
export function onayla(b, yazi) { if (b.dataset.on && Date.now() - b.dataset.on < 4000) { delete b.dataset.on; return true; } const e = b.textContent; b.dataset.on = Date.now(); b.textContent = yazi; setTimeout(() => { if (b.isConnected && b.dataset.on) { delete b.dataset.on; b.textContent = e; } }, 4000); return false; }
export async function indir(ad, blob) { const i = await window.claude?.use?.('downloads'); if (!i) { $('durum').textContent = 'Bu görünümde dosya indirilemiyor. Sayfayı claude.ai’de aç.'; return false; } try { await i.save({ filename: ad, data: blob }); $('durum').textContent = ''; V.bildir?.(ad + ' indirildi'); return true; } catch { $('durum').textContent = 'İndirme tamamlanmadı.'; return false; } }
export const betik = src => new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => { s.remove(); j(Error(src)); }; document.head.append(s); });
