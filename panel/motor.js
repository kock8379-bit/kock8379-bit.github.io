// Çizim motoru: CAD varlıklarını düz yollara çevirir, katman bazında ölçer. DOM kullanmaz.
const TAU = Math.PI * 2;
const bir = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const carp = (m, n) => ({ a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d, e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f });
const uyg = (m, x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
export const boy = (p, kapali) => { let t = 0; for (let i = 1; i < p.length; i++) t += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (kapali && p.length > 1) t += Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]); return t; };
export const alan = p => { let t = 0; const [ox, oy] = p[0] || [0, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; t += (a[0] - ox) * (b[1] - oy) - (b[0] - ox) * (a[1] - oy); } return Math.abs(t / 2); };
const icinde = (q, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

function yay(cx, cy, r, s, e) { let d = e - s; while (d <= 1e-9) d += TAU; if (d > TAU) d = TAU; const n = Math.max(4, Math.ceil(d / TAU * 96)), p = []; for (let i = 0; i <= n; i++) p.push([cx + r * Math.cos(s + d * i / n), cy + r * Math.sin(s + d * i / n)]); return p; }
function bulgeli(v, kapali) {
  const p = [], n = v.length;
  for (let i = 0; i < n; i++) {
    const a = v[i]; p.push([a.x, a.y]);
    if (!a.bulge || (!kapali && i === n - 1)) continue;
    const b = v[(i + 1) % n], aci = 4 * Math.atan(a.bulge), k = Math.hypot(b.x - a.x, b.y - a.y);
    if (k < 1e-12) continue;
    const h = k / 2 / Math.tan(aci / 2), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const cx = mx - (b.y - a.y) / k * h, cy = my + (b.x - a.x) / k * h, r = Math.hypot(a.x - cx, a.y - cy), s = Math.atan2(a.y - cy, a.x - cx);
    const m = Math.max(2, Math.ceil(Math.abs(aci) / TAU * 96));
    for (let j = 1; j < m; j++) p.push([cx + r * Math.cos(s + aci * j / m), cy + r * Math.sin(s + aci * j / m)]);
  }
  return p;
}
function elips(c, mx, my, oran, s, e) { let d = e - s; while (d <= 1e-9) d += TAU; if (d > TAU) d = TAU; const n = Math.max(8, Math.ceil(d / TAU * 96)), p = []; for (let i = 0; i <= n; i++) { const t = s + d * i / n, C = Math.cos(t), S = Math.sin(t); p.push([c.x + mx * C - my * oran * S, c.y + my * C + mx * oran * S]); } return p; }
function egri(c, k, g) {
  if (!c?.length || !k?.length || k.length < c.length + g + 1) return (c || []).map(q => [q.x, q.y]);
  const n = c.length - 1, a = k[g], b = k[n + 1], N = Math.min(400, c.length * 8), p = [];
  for (let i = 0; i <= N; i++) {
    const t = a + (b - a) * i / N; let s = g; while (s < n && t >= k[s + 1]) s++;
    const d = []; for (let j = 0; j <= g; j++) { const q = c[j + s - g], w = q.weight || 1; d.push([q.x * w, q.y * w, w]); }
    for (let r = 1; r <= g; r++) for (let j = g; j >= r; j--) { const u = k[j + 1 + s - r] - k[j + s - g], f = u ? (t - k[j + s - g]) / u : 0; for (let z = 0; z < 3; z++) d[j][z] = (1 - f) * d[j - 1][z] + f * d[j][z]; }
    p.push([d[g][0] / d[g][2], d[g][1] / d[g][2]]);
  }
  return p;
}
function kenar(e) {
  if (e.type === 1) return [[e.start.x, e.start.y], [e.end.x, e.end.y]];
  if (e.type === 2) { const p = e.isCCW === false || e.isCCW === 0 ? yay(e.center.x, e.center.y, e.radius, -e.endAngle, -e.startAngle).reverse() : yay(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle); return p; }
  if (e.type === 3) return elips(e.center, e.end.x, e.end.y, e.lengthOfMinorAxis, e.startAngle, e.endAngle);
  return egri(e.controlPoints, e.knots, e.degree);
}
const duzYazi = s => String(s ?? '').replace(/\\P/g, ' ').replace(/\\[ACcFfHhQTWp][^;]*;/g, '').replace(/\\[LlOoKk]/g, '').replace(/[{}]/g, '').replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').trim();

/** LibreDWG'nin convert() çıktısını katmanlara böler. */
export function coz(db) {
  const kayit = db.tables?.BLOCK_RECORD?.entries || [], bloklar = new Map(kayit.map(b => [b.name, b]));
  const model = kayit.find(b => /^\*model_space$/i.test(b.name)), kat = new Map();
  let atlanan = 0, sayi = 0, tasma = false;
  const K = ad => { ad = ad || '0'; let k = kat.get(ad); if (!k) kat.set(ad, k = { ad, yol: [], tarama: [], yazi: [], blok: {}, gizli: false }); return k; };
  for (const l of db.tables?.LAYER?.entries || []) K(l.name).gizli = !!(l.off || l.frozen);
  let renk = 7, blokAd = null;
  const ekle = (k, m, p, kapali) => { if (p.length < 2) return; if (++sayi > 3000000) { tasma = true; return; } p = p.map(q => uyg(m, q[0], q[1])); if (p.some(q => !isFinite(q[0]) || !isFinite(q[1]))) return; const a = p[0], z = p.at(-1); if (p.length > 3 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6 * (1 + boy(p))) { p.pop(); kapali = true; } K(k).yol.push({ p, k: !!kapali && p.length > 2, c: renk, ...(blokAd && { b: blokAd }) }); };
  const kr = new Map((db.tables?.LAYER?.entries || []).map(l => [l.name, l.colorIndex]));
  const gez = (list, m0, ust, d, ustRenk = 7) => {
    for (const e of list || []) {
      if (e.isVisible === false) continue;
      const L = ust && (!e.layer || e.layer === '0') ? ust : e.layer || '0', R = e.colorIndex === 0 ? ustRenk : e.colorIndex == null || e.colorIndex === 256 ? kr.get(L) ?? 7 : e.colorIndex;
      const ters = e.extrusionDirection?.z < 0, m = ters ? carp(m0, { ...bir, a: -1 }) : m0;
      renk = R;
      switch (e.type) {
        case 'LINE': ekle(L, m0, [[e.startPoint.x, e.startPoint.y], [e.endPoint.x, e.endPoint.y]]); break;
        case 'LWPOLYLINE': case 'POLYLINE2D': case 'POLYLINE3D': case 'POLYLINE': {
          const v = (e.vertices || []).filter(q => !((q.flag || 0) & 16)), kap = !!(e.flag & (e.type === 'LWPOLYLINE' ? 513 : 1)); ekle(L, e.type === 'POLYLINE3D' ? m0 : m, bulgeli(v, kap), kap); break; }
        case 'CIRCLE': ekle(L, m, yay(e.center.x, e.center.y, e.radius, 0, TAU), true); break;
        case 'ARC': ekle(L, m, yay(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle)); break;
        case 'ELLIPSE': ekle(L, m0, elips(e.center, e.majorAxisEndPoint.x, e.majorAxisEndPoint.y, (ters ? -1 : 1) * e.axisRatio, e.startAngle, e.endAngle)); break;
        case 'SPLINE': ekle(L, m0, e.controlPoints?.length ? egri(e.controlPoints, e.knots, e.degree) : (e.fitPoints || []).map(q => [q.x, q.y]), !!(e.flag & 1)); break;
        case 'HATCH': {
          const ps = (e.boundaryPaths || []).map(b => b.vertices ? bulgeli(b.vertices, true) : (b.edges || []).flatMap(kenar)).filter(p => p.length > 2).map(p => p.map(q => uyg(m, q[0], q[1])));
          if (ps.length) K(L).tarama.push({ c: R, ps, a: Math.abs(ps.reduce((t, p, i) => t + alan(p) * (ps.filter((q, j) => j !== i && icinde(p[0], q)).length % 2 ? -1 : 1), 0)) }); break; }
        case 'TEXT': case 'MTEXT': { const q = e.startPoint || e.insertionPoint, s = duzYazi(e.text); if (q && s) { const [x, y] = uyg(m0, q.x, q.y); K(L).yazi.push({ c: R, x, y, s: s.slice(0, 80), h: (e.textHeight || 1) * Math.hypot(m0.a, m0.b), r: Math.atan2(m0.b, m0.a) + (e.rotation || 0), orta: e.type === 'MTEXT' }); } break; }
        case 'INSERT': {
          const b = bloklar.get(e.name); if (!b || d > 8) { atlanan++; break; }
          const C = Math.cos(e.rotation || 0), S = Math.sin(e.rotation || 0), sx = e.xScale || 1, sy = e.yScale || 1, bp = b.basePoint || { x: 0, y: 0 };
          const nr = Math.max(1, e.rowCount || 1), nc = Math.max(1, e.columnCount || 1);
          for (let i = 0; i < nr && !tasma; i++) for (let j = 0; j < nc && !tasma; j++) {
            const ox = j * (e.columnSpacing || 0), oy = i * (e.rowSpacing || 0);
            const y = carp({ a: C, b: S, c: -S, d: C, e: e.insertionPoint.x + C * ox - S * oy, f: e.insertionPoint.y + S * ox + C * oy }, { a: sx, b: 0, c: 0, d: sy, e: -bp.x * sx, f: -bp.y * sy });
            if (!/^\*/.test(e.name) || /^\*U/i.test(e.name)) { const o = K(L).blok; o[e.name] = (o[e.name] || 0) + 1; (K(L).blokYer ||= []).push([e.name, ...uyg(m, e.insertionPoint.x, e.insertionPoint.y)]); }
            { const eski = blokAd; blokAd = /^\*(?!U)/i.test(e.name) ? eski : e.name; gez(b.entities, carp(m, y), L, d + 1, R); blokAd = eski; }
          } break; }
        case 'VIEWPORT': case 'ATTDEF': case 'POINT': break;
        default: atlanan++;
      }
    }
  };
  gez(model ? (db.entities || []).filter(e => !e.ownerBlockRecordSoftId || e.ownerBlockRecordSoftId === '0' || e.ownerBlockRecordSoftId === model.handle) : db.entities, bir, null, 0);
  // Tek katmanda birden çok renk varsa renklere ayır: çoğu statik çizim her şeyi "0" katmanına çizer.
  for (const k of [...kat.values()]) { const rs = new Set([...k.yol, ...k.tarama, ...k.yazi].map(y => y.c)); if (rs.size < 2 || k.yol.length + k.tarama.length + k.yazi.length < 50) continue; kat.delete(k.ad); for (const r of rs) kat.set(k.ad + ' / renk ' + r, { ad: k.ad + ' / renk ' + r, gizli: k.gizli, blok: {}, yol: k.yol.filter(y => y.c === r), tarama: k.tarama.filter(y => y.c === r), yazi: k.yazi.filter(y => y.c === r) }); if (Object.keys(k.blok).length) kat.set(k.ad + ' / bloklar', { ad: k.ad + ' / bloklar', gizli: k.gizli, blok: k.blok, blokYer: k.blokYer, yol: [], tarama: [], yazi: [] }); }
  const katman = [...kat.values()].filter(k => k.yol.length || k.tarama.length || k.yazi.length || Object.keys(k.blok).length);
  katman.forEach(k => { k.o = olc(k); });
  katman.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  // Blok etiketleri: mahal adı, m², kapı numarası gibi
  const et = new Map(), ins = new Map(); for (const e of db.entities || []) if (e.type === 'ATTRIB') { const o = e.ownerBlockRecordSoftId; let q = et.get(o); if (!q) et.set(o, q = {}); q[e.tag || Object.keys(q).length] = duzYazi(e.text?.text ?? e.text); } for (const e of db.entities || []) if (e.type === 'INSERT' && et.has(e.handle)) ins.set(e.handle, e);
  const etiket = [...ins].map(([h, e]) => ({ blok: e.name, x: e.insertionPoint.x, y: e.insertionPoint.y, a: et.get(h) }));
  return { katman, etiket, atlanan, tasma, insunits: db.header?.INSUNITS ?? 0, sinir: toplu(katman.filter(k => !k.gizli).length ? katman.filter(k => !k.gizli) : katman) };
}
/** Ayrı çizgilerle çizilmiş kapalı şekilleri (ör. 4 çizgilik kolon) bulur. */
function halkalar(yol) {
  const acik = yol.filter(y => !y.k); if (!acik.length || acik.length > 60000) return [];
  const boylar = acik.map(y => boy(y.p)).sort((a, b) => a - b), tol = Math.max(1e-6, boylar[boylar.length >> 1] * 1e-3), g = new Map();
  const dugum = q => { const X = Math.round(q[0] / tol), Y = Math.round(q[1] / tol); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const n = g.get((X + i) + ',' + (Y + j)); if (n) return n; } const n = { k: [] }; g.set(X + ',' + Y, n); return n; };
  const ks = acik.map(y => { const k = { y, a: dugum(y.p[0]), b: dugum(y.p.at(-1)) }; k.a.k.push(k); k.b.k.push(k); return k; }), out = [];
  for (const k of ks) {
    if (k.g || k.a === k.b) continue;
    const p = []; let s = k, n = k.a, ok = false; const iz = [];
    while (s && !s.g) { s.g = 1; iz.push(s); const ileri = s.a === n; p.push(...(ileri ? s.y.p : [...s.y.p].reverse()).slice(0, -1)); n = ileri ? s.b : s.a; if (n.k.length !== 2) break; if (n === k.a) { ok = true; break; } s = n.k[0] === s ? n.k[1] : n.k[0]; }
    if (ok && p.length > 2) out.push(p); else for (const i of iz) if (i !== k) i.g = 0;
  }
  return out;
}
/** Katmanı ölçer; w verilirse yalnız o dikdörtgenin içinde kalan nesneleri. */
export function olc(k, w) {
  if (w) { const ic = q => q[0] >= w.x0 && q[0] <= w.x1 && q[1] >= w.y0 && q[1] <= w.y1, blok = {}; for (const [ad, x, y] of k.blokYer || []) if (ic([x, y])) blok[ad] = (blok[ad] || 0) + 1; k = { yol: k.yol.filter(y => y.p.every(ic)), tarama: k.tarama.filter(t => t.ps.every(p => p.every(ic))), blok }; }
  const o = { u: 0, a: 0, c: 0, n: 0, t: 0, b: 0, bl: { ...k.blok } };
  for (const y of k.yol) { const b = boy(y.p, y.k); o.u += b; if (y.k) { o.a += alan(y.p); o.c += b; o.n++; } }
  for (const p of halkalar(k.yol)) { o.a += alan(p); o.c += boy(p, true); o.n++; }
  for (const h of k.tarama) o.t += h.a;
  for (const n of Object.values(k.blok)) o.b += n;
  return o;
}
function sinir(ks) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const g = q => { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }; for (const k of ks) { for (const y of k.yol) y.p.forEach(g); for (const t of k.tarama) t.ps.forEach(p => p.forEach(g)); } return isFinite(x0) ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 1, y1: 1 }; }
// Planın uzağında kalmış başıboş çizgiler görünümü küçültmesin.
function toplu(ks) {
  const t = sinir(ks), xs = [], ys = []; for (const k of ks) for (const y of k.yol) { const q = y.p[y.p.length >> 1]; xs.push(q[0]); ys.push(q[1]); }
  if (xs.length < 30) return t; const s = (a, f) => a[Math.floor((a.length - 1) * f)]; xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
  const x0 = s(xs, .03), x1 = s(xs, .97), y0 = s(ys, .03), y1 = s(ys, .97), g = Math.max(x1 - x0, y1 - y0);
  return g > 0 && Math.max(t.x1 - t.x0, t.y1 - t.y0) > 4 * g ? { x0: x0 - g * .15, x1: x1 + g * .15, y0: y0 - g * .15, y1: y1 + g * .15 } : t;
}
/** Birim: metreye çevirme katsayısı. Dosyada yazmıyorsa çizimin boyutundan tahmin eder. */
export function birimTahmin(c) { const b = { 1: .0254, 2: .3048, 4: .001, 5: .01, 6: 1, 14: .1 }[c.insunits], g = Math.max(c.sinir.x1 - c.sinir.x0, c.sinir.y1 - c.sinir.y0); if (b && g * b >= 2 && g * b <= 2000) return { k: b, emin: true }; return { k: g > 6000 ? .001 : g > 150 ? .01 : 1, emin: false }; }
export const olcek = (o, k) => ({ u: o.u * k, a: o.a * k * k, c: o.c * k, n: o.n, t: o.t * k * k, b: o.b, bl: o.bl });

export const YONTEM = {
  uzun: { ad: 'Uzunluk', br: 'm', f: o => o.u, u: 1 },
  duvar: { ad: 'Uzunluk × yükseklik', br: 'm²', f: (o, h) => o.u * h, h: 1, u: 1 },
  kiris: { ad: 'Uzunluk × yükseklik × genişlik', br: 'm³', f: (o, h, w) => o.u * h * w, h: 1, w: 1, u: 1 },
  alan: { ad: 'Kapalı alan', br: 'm²', f: o => o.a },
  hacim: { ad: 'Kapalı alan × yükseklik', br: 'm³', f: (o, h) => o.a * h, h: 1 },
  cevre: { ad: 'Çevre × yükseklik (kalıp)', br: 'm²', f: (o, h) => o.c * h, h: 1 },
  tarama: { ad: 'Tarama (hatch) alanı', br: 'm²', f: o => o.t },
  adet: { ad: 'Kapalı şekil sayısı', br: 'ad', f: o => o.n },
  blok: { ad: 'Blok sayısı', br: 'ad', f: (o, h, w, b) => b ? o.bl?.[b] || 0 : o.b },
  elle: { ad: 'Elle miktar', br: 'm²', f: (o, h, w, b, q) => q || 0 },
};
/** Bir metraj kaleminin miktarı. */
export function miktar(r) { const y = YONTEM[r.y] || YONTEM.elle; let q = y.f(r.o || {}, r.h || 0, r.w || 0, r.blok, r.q); if (y.u && r.cift) q /= 2; return Math.max(0, yuv(q * (r.benzer ?? 1) - (r.minha || 0), 3)); }
export const yuv = (x, n = 2) => { const k = 10 ** n; return Math.round((x + Number.EPSILON) * k) / k; };
/** Kümülatif hakediş hesabı. onceki: bir önceki hakedişin kümülatif toplamı. */
export function hakedis(kalemler, h, onceki) {
  const satir = kalemler.map(r => { const q = miktar(r), p = Math.min(100, Math.max(0, h.p?.[r.id] || 0)), m = yuv(q * p / 100, 3); return { r, q, p, m, t: yuv(m * (r.fiyat || 0)) }; });
  const kum = yuv(satir.reduce((t, s) => t + s.t, 0)), bu = yuv(kum - onceki), kdv = yuv(bu * (h.kdv || 0) / 100), tem = yuv(bu * (h.tem || 0) / 100), sto = yuv(bu * (h.sto || 0) / 100), av = h.av || 0;
  return { satir, kum, onceki, bu, kdv, tem, sto, av, net: yuv(bu + kdv - tem - sto - av) };
}
