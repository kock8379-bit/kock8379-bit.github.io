// Temel, merdiven ve donatı (demir) metrajı. DOM kullanmaz.
import { boy, yuv } from './motor.js';
import { yazilar, parcalar, yuzeyler, cerceve, kalipOku, kotYaz } from './statik.js';
const icte = (t, w) => t.x >= w.x0 && t.x <= w.x1 && t.y >= w.y0 && t.y <= w.y1, sayi = s => parseFloat(String(s).replace(',', '.')), n2 = (x, b = '') => x.toFixed(2).replace('.', ',') + b;
const icinde = (x, y, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
export const kgm = d => d * d * .006165; // nervürlü çelik, 7850 kg/m³
const CAP = '[ƒøØΦφ⌀]';

/* ---- temel ---- */
export function temelOku(c, w, ust, birim) {
  const T = yazilar(c, w), P = parcalar(c, w), cm = .01 / birim, dl = T.filter(t => /^d\s*=\s*\d+$/i.test(t.s)); let en = null; const hep = [];
  for (const r of new Set(P.map(p => p.c))) { const ps = P.filter(p => p.c === r && p.u > 30 * cm); if (ps.length < 4 || ps.length > 3000) continue; for (const y of yuzeyler(ps, cm)) { const dis = { r, p: y.p, A: y.A / 1e4, ic: dl.filter(t => icinde(t.x / cm, t.y / cm, y.p)) }; if (dis.ic.length) { hep.push(dis); if (!en || dis.A > en.A) en = dis; } } }
  if (!en || en.A < 5) return null;
  const say = {}; for (const t of en.ic) say[t.s] = (say[t.s] || 0) + 1; const d = +Object.entries(say).sort((a, b) => b[1] - a[1])[0][0].match(/\d+/)[0] / 100, alt = ust - d;
  // Asansör gibi çukurlar: aynı renkte iç içe iki kapalı şekil, taban kotu kesitteki en düşük kot
  const kt = T.filter(t => /^-\d+[.,]\d+$/.test(t.s)).map(t => sayi(t.s)), dip = Math.min(alt, ...kt), ek = dip < alt - .05 && dip > alt - 4 ? alt - dip : 0, cukur = [];
  if (ek) for (const r of new Set(P.map(p => p.c))) { if (r === en.r) continue; const ps = P.filter(p => p.c === r && p.u > 100 * cm); if (ps.length < 8 || ps.length > 60) continue; const y = yuzeyler(ps, cm).filter(q => q.A > 1e4), dis = y.filter(q => y.some(z => z !== q && z.A < q.A && icinde(z.p.reduce((t, a) => t + a[0], 0) / z.p.length, z.p.reduce((t, a) => t + a[1], 0) / z.p.length, q.p))); for (const q of dis) if (icinde(q.p[0][0] + 5, q.p[0][1] + 5, en.p) || icinde(q.p[0][0] - 5, q.p[0][1] - 5, en.p)) { const ic = y.filter(z => z !== q && z.A < q.A && icinde(z.p.reduce((t, a) => t + a[0], 0) / z.p.length, z.p.reduce((t, a) => t + a[1], 0) / z.p.length, q.p)).reduce((t, z) => t + z.A, 0); cukur.push({ A: (q.A - ic) / 1e4, V: (q.A - ic) / 1e4 * ek, cev: boy(q.p, true) / 100 }); } if (cukur.length) break; }
  const cev = boy(en.p, true) / 100, kat = [], g = new Set();
  for (const t of T) { const m = t.s.match(/^(\d+)\s*CM\s+(?:\d+\s*MM\s+)?(.*?(GROBETON|KORUMA BETONU|KIRMATA[ŞS]|D[ÜU]ZELTME BETONU))/i); if (m && !/D[ÜU]ZELTME/i.test(m[3])) { const a = m[3].toLocaleUpperCase('tr'); if (!g.has(a)) { g.add(a); kat.push({ ad: a[0] + a.slice(1).toLocaleLowerCase('tr') + `, ${m[1]} cm`, h: +m[1] / 100, poz: t.s.match(/\d+\.\d+\.\d+\w?/)?.[0] || '' }); } } else if (/SU YALITIMI/i.test(t.s) && !g.has('Y')) { g.add('Y'); kat.push({ ad: 'Temel altı su yalıtımı', h: 0, poz: t.s.match(/\d+\.\d+\.\d+\w?/)?.[0] || '' }); } }
  const hr = kalipOku(c, w, /^Hat[ıi]l\s*\(\s*\d/i), hatil = hr.kiris.map((k, i) => ({ ...k, ad: 'H' + (i + 1) })), hz = hr.eksik.length;
  return { A: en.A, d, cev, cukur, ek, kat, hatil, hatilEksik: hz, yer: [en.p.map(q => [q[0] * cm, q[1] * cm])], eksik: [] };
}

/* ---- merdiven ---- */
export function merdivenOku(c, w, birim) {
  const T = yazilar(c, w), cm = .01 / birim, out = [];
  for (const t of T) {
    const m = t.s.match(/^(Y?M\d*)\s+(\d+)\s*x\s*\(\s*([\d.,]+)\s*\/\s*([\d.,]+)/i); if (!m || out.some(o => o.ad === m[1])) continue; const R = sayi(m[3]), B = sayi(m[4]), g = { x0: t.x - 900 * cm, x1: t.x + 900 * cm, y0: t.y - 700 * cm, y1: t.y + 700 * cm }, P = parcalar(c, g).filter(p => p.u > 15 * cm), dT = T.filter(q => icte(q, g) && /^d\s*=\s*\d+$/i.test(q.s)); let en = null;
    const renk = [...new Set(P.map(p => p.c))], bx = y => { const x = y.p.map(q => q[0]), z = y.p.map(q => q[1]); return [Math.max(...x) - Math.min(...x), Math.max(...z) - Math.min(...z), Math.min(...x), Math.min(...z)]; };
    // Basamak çizgilerinin ve çevre duvarının renk çiftini bul: en çok basamak veren
    for (const a of renk) for (const b of renk) { if (b < a) continue; const ps = P.filter(p => p.c === a || p.c === b); if (ps.length > 1500) continue; const Y = yuzeyler(ps, cm), bs = Y.filter(y => { const [x, z] = bx(y), k = Math.abs(x - B) <= 1.5 ? z : Math.abs(z - B) <= 1.5 ? x : 0; return k >= 80 && k <= 350 && Math.abs(y.A - x * z) < 5 * B; }); if (bs.length >= 4 && (!en || bs.length > en.bs.length)) en = { Y, bs }; }
    if (!en) { out.push({ ad: m[1], eksik: true }); continue; }
    const mx = en.bs.reduce((s, y) => s + bx(y)[2], 0) / en.bs.length, mz = en.bs.reduce((s, y) => s + bx(y)[3], 0) / en.bs.length, bs = en.bs.filter(y => Math.hypot(bx(y)[2] - mx, bx(y)[3] - mz) < 900);
    const degen = y => bs.some(b => b.ke.some(k => { const [p, q] = k.split('>'); return y.ke.includes(q + '>' + p); })), sah = en.Y.filter(y => !bs.includes(y) && y.A > 5e3 && y.A < 1.2e5 && degen(y) && dT.some(q => icinde(q.x / cm, q.y / cm, y.p))), d = +(dT.sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y))[0]?.s.match(/\d+/)[0] || 0) / 100;
    const Ab = bs.reduce((s, y) => s + y.A, 0) / 1e4, As = sah.reduce((s, y) => s + y.A, 0) / 1e4, eg = Math.hypot(R, B) / B, gen = Ab / bs.length / (B / 100);
    out.push({ ad: m[1], n: +m[2], R, B, basamak: bs.length, sahanlik: sah.length, Ab, As, d, gen, V: Ab * (d * eg + R / 200) + As * d, kalip: Ab * eg + As + (+m[2]) * R / 100 * gen, yer: [...bs, ...sah].map(y => y.p.map(q => [q[0] * cm, q[1] * cm])) });
  }
  return out;
}

/* ---- donatı ---- */
const topla = () => { const m = new Map(); return { ekle: (d, L) => m.set(d, (m.get(d) || 0) + L), liste: () => [...m].sort((a, b) => a[0] - b[0]).map(([d, L]) => ({ d, L, kg: L * kgm(d) })) }; };
/** Kiriş detay paftası: "3ƒ20 mon. l= 650" ve "13ƒ10/10 etr. l=200" yazılarının hepsi. */
export function kirisDonati(c, w) {
  const re = new RegExp(`^(\\d+)\\s*${CAP}\\s*(\\d+)(?:\\s*/\\s*\\d+)?\\s*(mon\\.|gov\\.|ila\\.|etr\\.)?\\s*[lL]\\s*=\\s*(\\d+)`), s = topla(); let n = 0; const k = new Set();
  for (const t of yazilar(c, w)) { const m = t.s.match(re); if (m) { s.ekle(+m[2], m[1] * m[4] / 100); n++; } const q = t.s.match(/^(K\d{2,4})$/); if (q) k.add(q[1]); }
  return { cap: s.liste(), n, adlar: [...k] };
}
/** Kolon ve perde: adet detaydan, boy boyuna açılımdan. Etriye: kat yüksekliği / aralık. */
export function kolonDonati(c, w, kolonlar, H) {
  const T = yazilar(c, w), B = T.filter(t => /^S[A-Z]?\d{2,4}\s*(\(|POL)/i.test(t.s) || t.s === '') , bas = c.katman.flatMap(k => k.yazi).filter(t => icte(t, w)).map(t => ({ t, m: t.s.match(/^(S[A-Z]?\d{2,4}[A-Z]?)\s*(\(\s*\d+\s*\/\s*\d+\s*\)|POL[İI]GON)\s*(KOLON|PERDE)/i) })).filter(q => q.m).map(q => ({ ad: q.m[1], x: q.t.x, y: q.t.y, pol: /POL/i.test(q.m[2]), ol: (q.m[2].match(/\d+/g) || []).map(Number).sort((a, b) => a - b), bar: [], etr: [], a: 0 }));
  // Başlığı yanlış numarayla yazılmış poligon perde: aynı numarada ayrıca dikdörtgen kolon varsa, detayı olmayan poligona ver
  const uyari = []; for (const b of bas) if (b.pol && bas.some(q => q !== b && q.ad === b.ad)) { const k = kolonlar.find(k => k.olcu === 'poligon' && !bas.some(q => q.ad === k.ad)); if (k) { uyari.push(`${b.ad} poligon perde detayı ${k.ad} sayıldı, çizimde numara iki kez kullanılmış`); b.ad = k.ad; } }
  const h = bas.length ? T.find(t => /KOLON DETAYI|POL/i.test(t.s))?.h || 15 : 15, sahip = (t, boyuna) => { let en = null; for (const b of bas) { const dx = t.x - b.x, dy = b.y - t.y, pr = b.ol[1] > 3 * b.ol[0]; if (boyuna && !b.pol && (dy > (pr ? 6.5 : 6) * h || dx > (pr ? 2 * b.ol[1] : 3 * h))) continue; if (b.pol || dx < -5 * h || dx > (boyuna ? 1e9 : 32 * h) || dy < 0 || dy > 32 * h) continue; const u = dy + Math.max(0, dx) * .6; if (!en || u < en.u) en = { b, u }; } if (en) return en.b; for (const b of bas) if (b.pol) { const u = Math.hypot(t.x - b.x, t.y - b.y); if (u < 120 * h && (!en || u < en.u)) en = { b, u }; } return en?.b; };
  const rB = new RegExp(`^(\\d+)\\s*${CAP}\\s*(\\d+)$`), rE = new RegExp(`^(?:(\\d+)\\s*x\\s*)?${CAP}\\s*(\\d+)\\s*/\\s*(\\d+)\\s*Etr\\.?\\s*l\\s*=\\s*(\\d+)`, 'i');
  for (const t of T) { let m = t.s.match(rB); if (m) sahip(t, 1)?.bar.push([+m[1], +m[2]]); else if (m = t.s.match(rE)) sahip(t)?.etr.push([+(m[1] || 1), +m[2], +m[3], +m[4]]); }
  // Boyuna açılım: her S sütununda, etiketin üstündeki "ƒ20 l=535" o kata aittir
  const hepsi = yazilar(c), rL = new RegExp(`^${CAP}\\s*(\\d+)\\s*l\\s*=\\s*(\\d+)$`, 'i'), L = hepsi.map(t => ({ t, m: t.s.match(rL) })).filter(q => q.m), S = hepsi.filter(t => /^S\d{2,4}$/.test(t.s) && Math.abs(Math.sin(t.r)) > .9), boylar = new Map(), sut = S.map(t => ({ ...t, l: [] }));
  for (const { t, m } of L) { const ay = sut.filter(s => Math.abs(s.x - t.x) < 700 / 1 && t.x > s.x - 30 && Math.abs(s.y - t.y) < 1500); if (!ay.length) continue; const sx = Math.max(...ay.map(s => s.x)), kol = ay.filter(s => sx - s.x < 40), al = kol.filter(s => s.y <= t.y).sort((a, b) => b.y - a.y)[0]; (al || kol.sort((a, b) => a.y - b.y)[0]).l.push([+m[1], +m[2], !al]); }
  for (const s of sut) if (s.l.length && !boylar.has(s.s)) boylar.set(s.s, s.l);
  const by = topla(), et = topla(), ek = []; let nb = 0, ne = 0; const det = [];
  for (const k of kolonlar) { const b = bas.find(q => q.ad === k.ad); if (k.ad[0] !== 'S') continue; if (!b || !b.bar.length) { ek.push(k.ad); continue; } const lb = boylar.get(k.ad) || []; let kb = 0;
    for (const [n, d] of b.bar) { const u = lb.filter(q => q[0] === d && !q[2]).map(q => q[1]), fil = lb.filter(q => q[0] === d && q[2]).map(q => q[1]); const l = (u.length ? Math.max(...u) : H * 100 + 50 * d / 10) + (fil.length ? Math.max(...fil) : 0); if (!u.length) b.a++; by.ekle(d, n * l / 100); kb += n * d * d * Math.PI / 400; } nb++;
    for (const [x, d, a, l] of b.etr) et.ekle(d, x * (Math.round(H * 100 / a) + 1) * l / 100); if (b.etr.length) ne++; det.push({ ad: k.ad, oran: kb / (k.A * 1e4), n: b.bar.reduce((t, q) => t + q[0], 0), et: b.etr.length, tahminBoy: b.a }); }
  const az = det.filter(q => q.oran < .007).map(q => q.ad); if (az.length) uyari.push(`${az.join(', ')} demiri eksik okunmuş görünüyor, detaydan kontrol et`);
  return { boyuna: by.liste(), etriye: et.liste(), eksik: ek, nb, ne, det, uyari };
}
/** Radye ana donatısı: iki yönde, altta ve üstte. */
export function temelDonati(c, w, A) { const T = yazilar(c, w), q = T.filter(t => /^Temel Ana Donat/i.test(t.s)), re = new RegExp(`^${CAP}\\s*(\\d+)\\s*/\\s*(\\d+)$`); for (const t of q) { const a = T.filter(z => re.test(z.s) && Math.hypot(z.x - t.x, z.y - t.y) < 6 * t.h)[0]; if (a) { const [, d, s] = a.s.match(re).map(Number); return { d, s, L: 4 * A / (s / 100), kg: 4 * A / (s / 100) * kgm(d) }; } } return null; }

export function ekOku(c, birim, plan) {
  const out = [], TT = yazilar(c), gor = new Set();
  const paf = (re, tur, f) => { for (const t of TT) { const s = t.s.replace(/%%[uUoO]/g, ''), m = s.match(re); if (!m) continue; const w = cerceve(c, t); if (!w) continue; const a = tur + m[1] + Math.round(w.x0); if (gor.has(a)) continue; gor.add(a); try { f(m, w); } catch (e) { console.error(tur, e); } } };
  const say = x => sayi(x);
  paf(/([+\-]?\d+[.,]\d+)\s*KOTU\s+TEMEL\s+APL/i, 'temel', (m, w) => { const n = yazilar(c, w).filter(t => /^S\d{2,4}$/.test(t.s)).length; if (n < 10) return; const r = temelOku(c, w, say(m[1]), birim); if (r) out.push({ p: { tur: 'temel', ust: say(m[1]), w, ad: `${m[1]} temel`, yapi: '' }, r }); });
  for (const { p, r } of plan) if (p.tur === 'kalip') { const l = merdivenOku(c, p.w, birim), iy = l.filter(q => !q.eksik); if (iy.length) out.push({ p: { tur: 'merdiven', ust: p.ust, w: p.w, ad: `${kotYaz(p.ust)} merdivenleri`, yapi: p.yapi }, r: { merdiven: iy, yer: iy.flatMap(q => q.yer), eksik: l.filter(q => q.eksik).map(q => ({ ad: q.ad, tur: 'merdiven' })) } }); }
  paf(/([+\-]?\d+[.,]\d+)\s*KOTU\s+K[İI]R[İI][ŞS]\s+DETAY/i, 'kirisD', (m, w) => { const r = kirisDonati(c, w); if (r.n < 5) return; const pl = plan.find(q => q.p.tur === 'kalip' && !q.p.yapi && Math.abs(q.p.ust - say(m[1])) < .01), ad = pl ? [...pl.r.kiris.map(k => k.ad), ...pl.r.eksik.filter(e => e.tur === 'kiris').map(e => e.ad)] : []; out.push({ p: { tur: 'kirisD', ust: say(m[1]), w, ad: `${m[1]} kiriş donatısı`, yapi: '' }, r: { ...r, eksik: ad.filter(a => !r.adlar.includes(a)).map(ad => ({ ad, tur: 'donati' })), yer: [] } }); });
  for (const { p, r } of plan) if (p.tur === 'kolon') { const q = kolonDonati(c, p.w, r.kolon, p.ust - p.alt); if (q.nb) out.push({ p: { tur: 'kolonD', ust: p.ust, alt: p.alt, w: p.w, ad: `${kotYaz(p.alt)} ~ ${kotYaz(p.ust)} kolon donatısı`, yapi: p.yapi }, r: { ...q, eksik: q.eksik.map(ad => ({ ad, tur: 'donati' })), yer: [] } }); }
  // Aynı temel iki pafta başlığından gelirse bir kez say
  for (let i = out.length - 1; i > 0; i--) if (out[i].p.tur === 'temel' && out.slice(0, i).some(q => q.p.tur === 'temel' && q.p.ust === out[i].p.ust && Math.abs(q.r.A - out[i].r.A) < .5)) out.splice(i, 1);
  // Bir merdivenin bazı katlarda basamakları kesik çizilir; aynı ölçülü merdivende en sık çıkan sayıyı kullan
  const mer = out.filter(q => q.p.tur === 'merdiven').flatMap(q => q.r.merdiven); for (const q of mer) { const es = mer.filter(z => z.ad === q.ad && z.n === q.n && z.B === q.B), s = {}; for (const z of es) s[z.basamak] = (s[z.basamak] || 0) + 1; const en = +Object.entries(s).sort((a, b) => b[1] - a[1])[0][0]; if (en !== q.basamak && s[en] > 1) q.yeni = es.find(z => z.basamak === en); } for (const q of mer) if (q.yeni) { const { Ab, basamak, gen, V, kalip, As, sahanlik } = q.yeni; Object.assign(q, { Ab, basamak, gen, V, kalip, As, sahanlik }); delete q.yeni; }
  paf(/([+\-]?\d+[.,]\d+)\s*KOTU\s+TEMEL\s+DONATI/i, 'temelD', (m, w) => { const tm = out.find(q => q.p.tur === 'temel' && Math.abs(say(m[1]) - q.p.ust) < .01); if (!tm) return; const q = temelDonati(c, w, tm.r.A); if (q && !tm.r.don) tm.r.don = q; });
  return out;
}
export function ekKalem(p, r) {
  const on = p.yapi ? p.yapi + ', ' : '', f = (tur, ad, br, q, detay) => q > 0 ? { anahtar: p.tur + p.ust + '|' + Math.round(p.w.x0) + '|' + tur, tur, ad: on + ad, br, q: yuv(q, 3), detay } : null, sm = (l, k) => l.reduce((t, x) => t + x[k], 0), dk = ad => q => ({ ad: 'Ø' + q.d, olcu: ad + n2(q.L, ' m'), q: yuv(q.kg / 1000, 3) });
  const demir = (ad, l, on2 = '') => [f('demirI', `${ad}, Ø8-Ø12 demir`, 'ton', sm(l.filter(q => q.d <= 12), 'kg') / 1000, l.filter(q => q.d <= 12).map(dk(on2))), f('demirK', `${ad}, Ø14 ve kalın demir`, 'ton', sm(l.filter(q => q.d > 12), 'kg') / 1000, l.filter(q => q.d > 12).map(dk(on2)))];
  let l = [];
  if (p.tur === 'temel') { const cv = sm(r.cukur, 'V'); l = [f('temelB', `${p.ad} betonu`, 'm³', r.A * r.d + cv, [{ ad: 'Radye', olcu: `A=${n2(r.A, ' m²')}, d=${n2(r.d, ' m')}`, q: yuv(r.A * r.d, 3) }, ...r.cukur.map((q, i) => ({ ad: `Çukur ${i + 1}`, olcu: `A=${n2(q.A, ' m²')}, h=${n2(r.ek, ' m')}`, q: yuv(q.V, 3) }))]), f('temelK', `${p.ad} yan kalıbı`, 'm²', r.cev * r.d, [{ ad: 'Radye', olcu: `çevre ${n2(r.cev, ' m')}`, q: yuv(r.cev * r.d, 3) }]), f('hatilB', `${p.ad} üstü hatıl betonu`, 'm³', sm(r.hatil, 'V'), r.hatil.map(k => ({ ad: k.ad, olcu: `${k.b}/${k.h}, L=${n2(k.L, ' m')}`, q: yuv(k.V, 3) }))), f('hatilK', `${p.ad} üstü hatıl kalıbı`, 'm²', r.hatil.reduce((t, k) => t + 2 * k.h / 100 * k.L, 0), r.hatil.map(k => ({ ad: k.ad, olcu: `2 × ${k.h} cm, L=${n2(k.L, ' m')}`, q: yuv(2 * k.h / 100 * k.L, 3) }))), ...r.kat.map(k => f('alt' + k.ad.slice(0, 6), k.ad + (k.poz ? ` (${k.poz})` : ''), k.h ? 'm³' : 'm²', r.A * (k.h || 1), [{ ad: 'Radye altı', olcu: `A=${n2(r.A, ' m²')}`, q: yuv(r.A * (k.h || 1), 3) }])), ...(r.don ? [f('demirK', `${p.ad} ana donatısı, Ø${r.don.d}/${r.don.s}, Ø14 ve kalın demir`, 'ton', r.don.kg / 1000, [{ ad: 'Ø' + r.don.d, olcu: `altta ve üstte iki yön, ${n2(r.don.L, ' m')}`, q: yuv(r.don.kg / 1000, 3) }])] : [])]; }
  if (p.tur === 'merdiven') l = [f('merB', `${p.ad} betonu`, 'm³', sm(r.merdiven, 'V'), r.merdiven.map(q => ({ ad: q.ad, olcu: `${q.basamak} basamak ${n2(q.Ab, ' m²')}, ${q.sahanlik} sahanlık ${n2(q.As, ' m²')}, d=${n2(q.d, ' m')}`, q: yuv(q.V, 3) }))), f('merK', `${p.ad} kalıbı`, 'm²', sm(r.merdiven, 'kalip'), r.merdiven.map(q => ({ ad: q.ad, olcu: `genişlik ${n2(q.gen, ' m')}`, q: yuv(q.kalip, 3) })))];
  if (p.tur === 'kirisD') l = demir(p.ad, r.cap);
  if (p.tur === 'kolonD') l = demir(p.ad, [...new Map([...r.boyuna, ...r.etriye].map(q => [q.d, 0])).keys()].sort((a, b) => a - b).map(d => { const q = [...r.boyuna, ...r.etriye].filter(z => z.d === d); return { d, L: sm(q, 'L'), kg: sm(q, 'kg') }; }));
  return l.filter(Boolean);
}
