// Puantaj, yeşil defter, hakediş ve cari hesapları. DOM kullanmaz.
import { miktar, yuv } from './motor.js';
export { yuv, miktar };

/* ---- metraj: proje miktarı çizimden, yapılan miktar yeşil defter satırlarından ---- */
/** Benzer × En × Boy × Yükseklik. Boş boyut 1 sayılır, minha eksi yazılır. */
export const satirQ = s => { const l = [s.b, s.en, s.boy, s.yuk].filter(v => v !== '' && v != null); return l.length ? yuv(l.reduce((t, v) => t * v, 1) * (s.minha ? -1 : 1), 3) : 0; };
export const yapilan = r => yuv((r.satir || []).reduce((t, s) => t + satirQ(s), 0), 3);
export const sozQ = r => r.soz > 0 ? r.soz : miktar(r) || Math.max(0, yapilan(r));

/* ---- hakediş ---- */
/** Eski kayıtları da yeni satır biçiminde okur. */
export const sonOku = s => !s ? null : { ff: 0, tev: 0, kes: 0, ...s, satir: s.satir.map(x => x.r ? { id: x.r.id, poz: x.r.poz || '', ad: x.r.ad, br: x.r.br, fiyat: x.r.fiyat || 0, q: x.q, on: 0, m: x.m, bu: x.m, t: x.t, tb: x.t } : x) };
export function hakHesap(kalem, h, onceki) {
  const o = new Map((onceki?.satir || []).map(x => [x.id, x])), satir = kalem.map(r => {
    const q = sozQ(r), e = o.get(r.id), on = e?.m || 0, m = h.m?.[r.id] ?? (h.p?.[r.id] != null ? yuv(q * h.p[r.id] / 100, 3) : on), t = yuv(m * (r.fiyat || 0));
    return { id: r.id, poz: r.poz || '', ad: r.ad, br: r.br, fiyat: r.fiyat || 0, q, on, m, bu: yuv(m - on, 3), t, tb: yuv(t - (e?.t || 0)) };
  });
  const kum = yuv(satir.reduce((t, s) => t + s.t, 0)), on = onceki?.kum || 0, bu = yuv(kum - on), ff = h.ff || 0, mat = bu + ff, kdv = yuv(mat * (h.kdv || 0) / 100), tev = yuv(kdv * (h.tev || 0) / 10), tem = yuv(mat * (h.tem || 0) / 100), sto = yuv(mat * (h.sto || 0) / 100), av = h.av || 0, kes = h.kes || 0;
  return { satir, kum, onceki: on, bu, ff, kdv, tev, tem, sto, av, kes, net: yuv(mat + kdv - tev - tem - sto - av - kes) };
}
/** Sıralı hakediş listesini baştan sona hesaplar: [{h, s}] */
export function hakListe(liste, kalem) { let o = null; return liste.map(h => { const s = h.son ? sonOku(h.son) : hakHesap(kalem, h, o); o = s; return { h, s }; }); }

/* ---- puantaj ---- */
export const UCRET = {
  gunluk: { ad: 'Günlük ücret + mesai', y: 'Yevmiye', br: 'gün', ms: 1 },
  aylik: { ad: 'Aylık ücret + mesai', y: 'Aylık ücret', br: 'gün', ay: 1, ms: 1 },
  saat: { ad: 'Saatlik ücret + mesai', y: 'Saat ücreti', br: 'saat', sayi: 1, ms: 1 },
  aylikK: { ad: 'Aylık ücret + komisyon %', y: 'Aylık ücret', y2: 'Komisyon %', ek: 'Satış tutarı', br: 'gün', ay: 1 },
  aylikS: { ad: 'Aylık ücret + sefer', y: 'Aylık ücret', y2: 'Sefer ücreti', ek: 'Sefer sayısı', br: 'gün', ay: 1 },
  m2: { ad: 'Metrekare başına', y: 'm² ücreti', br: 'm²', sayi: 1 },
  adet: { ad: 'Adet başına', y: 'Adet ücreti', br: 'adet', sayi: 1 },
  kg: { ad: 'Kilogram başına', y: 'Kg ücreti', br: 'kg', sayi: 1 },
  sefer: { ad: 'Sefer başına', y: 'Sefer ücreti', br: 'sefer', sayi: 1 },
  komisyon: { ad: 'Satıştan komisyon %', y: 'Komisyon %', br: 'satış', sayi: 1 },
};
export const KOD = { 1: 'X', .5: 'Y', I: 'İ', R: 'R', D: 'D', 0: 'D', 1.5: 'X½' };
export const gunD = v => typeof v === 'number' ? v : 0;
/** Bir çalışanın bir aydaki toplamı. A: {carpan, saat} şantiye ayarı. */
export function ucretHesap(w, m, A = {}) {
  const T = UCRET[w.yt] || UCRET.gunluk, g = m?.g?.[w.id] || {}, ms = m?.ms?.[w.id] || {}, u = m?.u?.[w.id] ?? w.y ?? 0, u2 = m?.u2?.[w.id] ?? w.y2 ?? 0, ek = m?.ek?.[w.id] || 0, saat = A.saat || 7.5, car = A.carpan || 1.5, var1 = Object.keys(g).length > 0;
  const top = yuv(Object.values(g).reduce((t, v) => t + gunD(v), 0), 3), mes = T.ms ? Object.values(ms).reduce((t, v) => t + (v || 0), 0) : 0;
  let ana; if (T.ay) { const yok = Object.values(g).reduce((t, v) => t + (v === 'R' || v === 'D' || v === 0 ? 1 : v === .5 ? .5 : 0), 0); ana = var1 ? Math.max(0, u - u / 30 * yok) : 0; } else ana = w.yt === 'komisyon' ? top * u / 100 : top * u;
  const sU = w.yt === 'saat' ? u : T.ay ? u / 30 / saat : u / saat, mesT = mes * sU * car, ekT = w.yt === 'aylikK' ? ek * u2 / 100 : w.yt === 'aylikS' ? ek * u2 : 0, hak = yuv(yuv(ana) + yuv(mesT) + yuv(ekT)), av = m?.av?.[w.id] || 0;
  return { w, T, top, mes, u, u2, ek, ana: yuv(ana), mesT: yuv(mesT), ekT: yuv(ekT), hak, av, kal: yuv(hak - av), var1, adam: T.sayi ? (w.yt === 'saat' ? top / saat : 0) : top };
}
/** Firma bakiyesi: alış borçtur, ödeme düşer. */
export function cari(firma, har) { return firma.map(f => { const l = har.filter(h => h.firma === f.id), al = yuv(l.filter(h => h.tur === 'alis').reduce((t, h) => t + h.tutar, 0)), od = yuv(l.filter(h => h.tur === 'odeme').reduce((t, h) => t + h.tutar, 0)); return { f, al, od, borc: yuv(al - od), n: l.length }; }); }
