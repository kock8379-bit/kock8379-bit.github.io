// Statik kalıp ve kolon aplikasyon planlarını etiketlerinden tanır (K101 (40/60), D101 d=20, S101). DOM kullanmaz.
import { alan, boy, yuv } from './motor.js';
const kot = s => parseFloat(String(s).replace('±', '').replace(',', '.'));
const med = a => { a = [...a].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
const icte = (x, y, w) => x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1;

// "K101(40/60)" gibi bitişik yazıları ikiye ayırır.
export const yazilar = (c, w) => c.katman.flatMap(k => k.yazi).filter(t => !w || icte(t.x, t.y, w)).flatMap(t => { const m = t.s.match(/^([KSDP][A-Z]?\d{2,4}[A-Z]?)\s*(\(.*)$/); return m ? [{ ...t, s: m[1] }, { ...t, s: m[2], x: t.x + Math.cos(t.r) * t.h * 3, y: t.y + Math.sin(t.r) * t.h * 3 }] : [t]; });
/** Paftalar: kalıp planı ve kolon aplikasyon planı başlıklarını, çevrelerindeki etiketlerle bulur. */
export function paftalar(c) {
  const T = yazilar(c), et = T.filter(t => /^[SKDP][A-Z]?\d{2,4}[A-Z]?$/.test(t.s)), cer = [];
  for (const k of c.katman) for (const y of k.yol) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; if (Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) > 60 * (et[0]?.h || 12)) cer.push([a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1])]); }
  const uzun = cer.reduce((t, q) => Math.max(t, q[2] - q[1]), 0), dik = cer.filter(q => q[2] - q[1] > uzun * .9), out = [];
  for (const t of T) {
    const s = t.s.replace(/%%[uUoO]/g, ''), kal = s.match(/([+\-±]?\d+[.,]\d+)\s*KOTU\s+KALIP\s+PLANI/i), apl = s.match(/([+\-±]?\d+[.,]\d+)\s*[~–-]\s*([+\-±]?\d+[.,]\d+)\s*KOTLARI\s+ARASI\s+KOLON\s+APL/i);
    if (!kal && !apl) continue;
    // Başlığı içine alan pafta çerçevesi
    const yan = dik.filter(q => t.y >= q[1] && t.y <= q[2]), sol = Math.max(-Infinity, ...yan.filter(q => q[0] <= t.x).map(q => q[0])), sag = Math.min(Infinity, ...yan.filter(q => q[0] > t.x).map(q => q[0])), y = yan[0] || [0, -Infinity, Infinity];
    const w = { x0: sol, x1: sag, y0: y[1], y1: y[2] }; if (![sol, sag].every(isFinite)) continue;
    const ic = et.filter(e => icte(e.x, e.y, w)); if (ic.filter(e => e.s[0] === (kal ? 'K' : 'S')).length < 3) continue;
    const tur = kal ? 'kalip' : 'kolon', ust = kot(kal ? kal[1] : apl[2]), alt = apl ? kot(apl[1]) : null, eski = out.find(o => o.tur === tur && Math.abs(o.w.x0 - w.x0) < 5 && o.ust === ust && o.w.y0 === w.y0);
    const yapi = T.find(q => icte(q.x, q.y, w) && q.h >= t.h * 1.2 && /\(1\/\d+/.test(q.s) && !/KOT|DETAY|KES[İI]T/i.test(q.s))?.s.split('(')[0].trim();
    if (!eski) out.push({ tur, ust, alt, w, yapi: yapi || '', ad: (yapi ? yapi + ', ' : '') + (kal ? `${kal[1]} kalıp planı` : `${apl[1]} ~ ${apl[2]} kolonlar`) });
  }
  return out.sort((a, b) => a.ust - b.ust || (a.tur < b.tur ? 1 : -1));
}

export function parcalar(c, w) {
  const gor = new Set(), out = [];
  for (const k of c.katman) for (const y of k.yol) { const n = y.p.length; if (n > 40) continue; for (let i = y.k ? 0 : 1; i < n; i++) { let a = y.p[(i + n - 1) % n], b = y.p[i]; if (!icte(a[0], a[1], w) || !icte(b[0], b[1], w)) continue; if (a[0] > b[0] + .01 || (Math.abs(a[0] - b[0]) <= .01 && a[1] > b[1])) [a, b] = [b, a]; const u = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u < .5) continue; const an = [a[0], a[1], b[0], b[1]].map(v => Math.round(v * 2)).join() + ',' + y.c; if (gor.has(an)) continue; gor.add(an); out.push({ a, b, u, c: y.c, k: k.ad }); } }
  return out;
}
/** Etikete en yakın (30/60) yazısı. */
const olcuBul = (t, T) => { let en = 14 * t.h, r = null; const C = Math.cos(t.r), S = Math.sin(t.r); for (const q of T) { const m = q.s.match(/\(?\s*(\d{2,3})\s*\/\s*(\d{2,3})/); if (!m || Math.abs(Math.sin(q.r - t.r)) > .05) continue; const dx = q.x - t.x, dy = q.y - t.y, i = dx * C + dy * S, d = Math.abs(-dx * S + dy * C); if (d > 2.2 * t.h || i < -t.h) continue; if (i + d < en) { en = i + d; r = [+m[1], +m[2]]; } } return r; };

export const kotYaz = k => (k > 0 ? '+' : '') + k.toFixed(2);
const cerBel = new WeakMap();
/** Bir yazıyı içine alan pafta çerçevesi. */
export function cerceve(c, t) { let q = cerBel.get(c); if (!q) { const l = []; for (const k of c.katman) for (const y of k.yol) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; if (Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) > 700) l.push([a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1])]); } const m = l.reduce((s, z) => Math.max(s, z[2] - z[1]), 0); cerBel.set(c, q = l.filter(z => z[2] - z[1] > m * .9)); } const y = q.filter(z => t.y >= z[1] && t.y <= z[2]), so = y.filter(z => z[0] <= t.x).reduce((s, z) => Math.max(s, z[0]), -Infinity), sa = y.filter(z => z[0] > t.x).reduce((s, z) => Math.min(s, z[0]), Infinity); return isFinite(so) && isFinite(sa) ? { x0: so, x1: sa, y0: y[0][1], y1: y[0][2] } : null; }

export function kalipOku(c, w, etiket, ham) {
  const T = yazilar(c, w), P = parcalar(c, w), kir = [];
  const Kt = T.filter(t => etiket ? etiket.test(t.s) : /^K[A-Z]?\d{2,4}[A-Z]?$/.test(t.s));
  for (const t of Kt) {
    const bh = etiket ? t.s.match(/(\d+)\s*\/\s*(\d+)/).slice(1).map(Number) : olcuBul(t, T); if (!bh || !etiket && kir.some(k => k.ad === t.s && k.bh)) continue;
    const C = Math.cos(t.r), S = Math.sin(t.r), ox = t.x + C * 3 * t.h - S * t.h * .4, oy = t.y + S * 3 * t.h + C * t.h * .4, yan = [];
    for (const p of P) { const dx = (p.b[0] - p.a[0]) / p.u, dy = (p.b[1] - p.a[1]) / p.u; if (Math.abs(dx * S - dy * C) > .01) continue; const o = -(p.a[0] - ox) * S + (p.a[1] - oy) * C; if (Math.abs(o) > 12 * t.h) continue; let i0 = (p.a[0] - ox) * C + (p.a[1] - oy) * S, i1 = (p.b[0] - ox) * C + (p.b[1] - oy) * S; if (i0 > i1) [i0, i1] = [i1, i0]; if (i0 > 2 || i1 < -2) continue; yan.push({ o, i0, i1, c: p.c }); }
    kir.push({ ad: t.s, t, bh, C, S, ox, oy, yan });
  }
  // Çizim birimi: kiriş kenarları arasındaki mesafe / yazan genişlik
  const oy = new Map(); for (const k of kir) for (const p of k.yan || []) if (p.o > 0) for (const q of k.yan) if (q.o < 0 && q.c === p.c) { const r = (p.o - q.o) / k.bh[0]; for (const [ad, m] of [[1, .01], [10, .001], [.01, 1]]) if (Math.abs(r / ad - 1) < .02) oy.set(m, (oy.get(m) || 0) + 1); }
  const birim = [...oy].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; if (!birim) return { birim: null, kiris: [], doseme: [], eksik: [] };
  const cm = .01 / birim, kiris = [], eksik = [], renkler = new Map();
  for (const k of kir) {
    let en = null; const ara = tol => { for (const p of k.yan || []) if (p.o > 0) for (const q of k.yan) if (q.o < 0 && p.c === q.c) { const f = Math.abs(p.o - q.o - k.bh[0] * cm); if (f > tol * cm) continue; const i0 = Math.max(p.i0, q.i0), i1 = Math.min(p.i1, q.i1), L = i1 - i0; if (L > 20 * cm && (!en || L > en.L)) en = { L, i0, i1, p, q }; } }; ara(Math.max(1, k.bh[0] * .03)); if (!en) ara(3);
    if (!en) { eksik.push({ ad: k.ad, tur: 'kiris', b: k.bh[0], h: k.bh[1] }); continue; }
    renkler.set(en.p.c, (renkler.get(en.p.c) || 0) + 1); kiris.push({ ad: k.ad, b: k.bh[0], h: k.bh[1], L: en.L * birim, k, en });
  }
  // Sınır renkleri: kiriş çizgisi, ona değen kolon/perde çizgileri ve büyük boşluklar. Ölçü ve aks çizgileri girmez.
  const kr = [...renkler].sort((a, b) => b[1] - a[1])[0]?.[0], uc = new Map(), an = (x, y) => Math.round(x / cm / 2) + ',' + Math.round(y / cm / 2), nok = new Set(P.filter(p => p.c === kr).flatMap(p => [an(...p.a), an(...p.b)]));
  for (const p of P) if (p.c !== kr) { const o = uc.get(p.c) || uc.set(p.c, [0, 0]).get(p.c); o[1]++; if (nok.has(an(...p.a)) || nok.has(an(...p.b))) o[0]++; }
  const sinir = new Set([kr, ...[...uc].filter(([, [d, n]]) => n >= 4 && d / n > .3).map(([c]) => c)]);
  const Dt = T.filter(t => /^D[A-Z]?\d{2,4}[A-Z]?$/.test(t.s)), S = P.filter(p => sinir.has(p.c)), bx = S.reduce((r, p) => [Math.min(r[0], p.a[0], p.b[0]), Math.min(r[1], p.a[1], p.b[1]), Math.max(r[2], p.a[0], p.b[0]), Math.max(r[3], p.a[1], p.b[1])], [1e99, 1e99, -1e99, -1e99]);
  const a = 2 * cm, W = Math.ceil((bx[2] - bx[0]) / a) + 5, H = Math.ceil((bx[3] - bx[1]) / a) + 5, doseme = [], G = W * H < 6e7 && W > 0 ? new Int16Array(W * H) : null, X = x => Math.round((x - bx[0]) / a) + 2, Y = y => Math.round((y - bx[1]) / a) + 2;
  if (G) {
    // Kapalı küçük delikler (şaft) da sınırdır
    const cizgi = (p, q) => { let x = X(p[0]), y = Y(p[1]); const x1 = X(q[0]), y1 = Y(q[1]), dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1; let e = dx + dy; for (;;) { if (x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = -1; if (x === x1 && y === y1) break; const z = 2 * e; if (z >= dy) { e += dy; x += sx; } else if (z <= dx) { e += dx; y += sy; } } };
    for (const p of S) cizgi(p.a, p.b);
    for (const k of c.katman) for (const y of k.yol) if (y.k && y.p.length === 4 && /[SŞ]AFT|BO[SŞ]LU/i.test(k.ad) || y.k && y.c === 6) if (y.p.every(q => icte(q[0], q[1], { x0: bx[0], y0: bx[1], x1: bx[2], y1: bx[3] }))) y.p.forEach((q, i) => cizgi(q, y.p[(i + 1) % y.p.length]));
    const yig = new Int32Array(W * H);
    Dt.forEach((t, n) => {
      const d = med(T.filter(q => /^[dh]\s*=\s*\d+/i.test(q.s) && Math.hypot(q.x - t.x, q.y - t.y) < 4 * t.h).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y)).slice(0, 1).map(q => +q.s.match(/\d+/)[0]));
      let s = Y(t.y) * W + X(t.x), i = 0, I = 0, B = 0, kacak = false; const no = n + 1; if (G[s] === -1) s += W * 2; if (G[s] > 0) return;
      const cev = new Set(); G[s] = no; yig[i++] = s; while (i) { const z = yig[--i], x = z % W, y = z / W | 0; I++; if (x < 2 || y < 2 || x > W - 3 || y > H - 3) { kacak = true; continue; } for (const m of [z - 1, z + 1, z - W, z + W]) { if (G[m] === 0) { G[m] = no; yig[i++] = m; } else if (G[m] === -1) cev.add(m); } for (const m of [z - W - 1, z - W + 1, z + W - 1, z + W + 1]) if (G[m] === -1) cev.add(m); }
      B = cev.size; const A0 = (I + B / 2 - 1) * a * a * birim * birim; if (!kacak && doseme.some(q => q.ad === t.s && Math.abs(q.A / A0 - 1) < .01)) return; if (kacak) { eksik.push({ ad: t.s, tur: 'doseme', d }); return; } doseme.push({ ad: t.s, d, x: t.x, y: t.y, A: (I + B / 2 - 1) * a * a * birim * birim, no });
    });
  }
  const dNo = new Map(doseme.filter(d => d.A).map(d => [d.no, d]));
  for (const k of kiris) { const { C, S: s, ox, oy } = k.k, { i0, i1, p, q } = k.en; let kal = k.b / 100; for (const [o, y] of [[p.o, 1], [q.o, -1]]) { let v = 0, n = 0; for (let f = .1; f < 1; f += .1) { const i = i0 + (i1 - i0) * f, z = o + y * 8 * cm, g = G?.[Y(oy + i * s + z * C) * W + X(ox + i * C - z * s)]; n++; v += (dNo.get(g)?.d || 0) / 100; } kal += k.h / 100 - v / n; } k.V = k.b * k.h / 1e4 * k.L; k.kalip = kal * k.L; k.yer = [[ox + i0 * C - p.o * s, oy + i0 * s + p.o * C], [ox + i1 * C - p.o * s, oy + i1 * s + p.o * C], [ox + i1 * C - q.o * s, oy + i1 * s + q.o * C], [ox + i0 * C - q.o * s, oy + i0 * s + q.o * C]]; delete k.k; delete k.en; }
  for (const d of doseme) { d.V = d.A * d.d / 100; d.kalip = d.A; }
  const say = {}; for (const d of doseme) { const n = say[d.ad] = (say[d.ad] || 0) + 1; if (n > 1) d.ad += ` (${n})`; }
  return { birim, kiris, doseme, eksik, ...(ham ? { bul: (x, y) => { const i = X(x), j = Y(y); return G && i >= 0 && j >= 0 && i < W && j < H ? dNo.get(G[j * W + i]) || null : null; } } : {}) };
}

/** Düzlemsel yüzeyler: çizgileri kesişim uçlarından böler, kapalı en küçük bölgeleri çıkarır. */
export function yuzeyler(P, cm) {
  const R = v => Math.round(v / cm), par = P.map(p => [R(p.a[0]), R(p.a[1]), R(p.b[0]), R(p.b[1])]), uc = [...new Map(par.flatMap(p => [[p[0], p[1]], [p[2], p[3]]]).map(q => [q.join(), q])).values()], kn = new Map(), kom = new Map();
  for (const [x0, y0, x1, y1] of par) { const dx = x1 - x0, dy = y1 - y0, u2 = dx * dx + dy * dy; if (!u2) continue; const is = []; for (const [x, y] of uc) { const f = ((x - x0) * dx + (y - y0) * dy) / u2; if (f < -1e-9 || f > 1 + 1e-9 || Math.abs((x - x0) * dy - (y - y0) * dx) > .75 * Math.sqrt(u2)) continue; is.push([f, x, y]); } is.sort((a, b) => a[0] - b[0]); for (let i = 1; i < is.length; i++) { const a = is[i - 1].slice(1), b = is[i].slice(1), A = a.join(), B = b.join(); if (A === B) continue; kn.set(A + '>' + B, [a, b]); kn.set(B + '>' + A, [b, a]); } }
  for (const [, [a, b]] of kn) { const A = a.join(); (kom.get(A) || kom.set(A, []).get(A)).push(b); } for (const [A, l] of kom) { const [x, y] = A.split(',').map(Number); l.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x)); }
  const gor = new Set(), out = [];
  for (const [ad, [a0, b0]] of kn) { if (gor.has(ad)) continue; const p = [], ke = []; let a = a0, b = b0, n = 0; do { const e = a + '>' + b; gor.add(e); ke.push(e); p.push(a); const l = kom.get(b.join()), i = l.findIndex(q => q[0] === a[0] && q[1] === a[1]), z = l[(i - 1 + l.length) % l.length]; a = b; b = z; } while (!(a[0] === a0[0] && a[1] === a0[1] && b[0] === b0[0] && b[1] === b0[1]) && ++n < 5000);
    let A = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; A += p[i][0] * q[1] - q[0] * p[i][1]; } if (A > 0) out.push({ p, A: A / 2, ke }); }
  return out;
}
/** Kolon aplikasyon planı: S etiketleri kolon/perde, P etiketleri bodrum perdesi. */
export function kolonOku(c, w, birim) {
  const T = yazilar(c, w).filter(t => /^[SP][A-Z]?\d{2,4}[A-Z]?$/.test(t.s)), P = parcalar(c, w), cm = .01 / birim, uz = (t, p) => Math.min(...p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], f = Math.max(0, Math.min(1, ((t.x / cm - a[0]) * dx + (t.y / cm - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + f * dx - t.x / cm, a[1] + f * dy - t.y / cm); }));
  let iyi = { kolon: [], eksik: [] };
  for (const r of new Set(P.map(p => p.c))) {
    const ps = P.filter(p => p.c === r && p.u > 8 * cm); if (ps.length < 12 || ps.length > 4000) continue;
    const sade = p => p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1; });
    const Y = yuzeyler(ps, cm).filter(y => y.A > 300 && y.A < 3e5).map(y => ({ ...y, s: sade(y.p) })).filter(y => { const cv = boy(y.p, true), t = (cv - Math.sqrt(Math.max(0, cv * cv - 16 * y.A))) / 4; return y.s.length <= 24 && t <= 151; });
    const cif = T.flatMap(t => Y.map(y => ({ t, y, u: uz(t, y.p) + (t.s[0] === 'S' ? 0 : 5) }))).filter(q => q.u < 90).sort((a, b) => a.u - b.u), ta = new Set(), ya = new Set(), kolon = [];
    const en = y => { const x = y.s.map(q => q[0]), z = y.s.map(q => q[1]); return [Math.max(...x) - Math.min(...x), Math.max(...z) - Math.min(...z)]; };
    // Boyutu detayda yazan kolonları önce o boyuttaki şekille eşle
    for (const tur of [1, 0]) for (const q of cif) { if (ta.has(q.t.s) || ya.has(q.y)) continue; const g = en(q.y).sort((a, b) => a - b), bk = detay(c).get(q.t.s); if (tur && !(bk && Math.abs(bk[0] - g[0]) <= 1 && Math.abs(bk[1] - g[1]) <= 1)) continue; if (!tur && bk) continue; ta.add(q.t.s); ya.add(q.y); kolon.push({ ad: q.t.s, y: q.y, g, dogru: !!bk }); }
    if (kolon.length <= iyi.kolon.length) continue;
    const dolu = new Set(kolon.flatMap(k => k.y.ke)); for (const k of kolon) { let ac = 0; k.y.ke.forEach((e, i) => { const [a, b] = e.split('>'); if (!dolu.has(b + '>' + a)) { const [x, y] = a.split(',').map(Number), [X, Y] = b.split(',').map(Number); ac += Math.hypot(X - x, Y - y); } }); k.A = k.y.A / 1e4; k.cevre = ac / 100; k.olcu = k.y.s.length === 4 ? `${k.g[0]}/${k.g[1]}` : 'poligon'; k.yer = k.y.s.map(q => [q[0] * cm, q[1] * cm]); delete k.y; delete k.g; }
    iyi = { kolon, eksik: [...new Set(T.map(t => t.s))].filter(s => !ta.has(s)).map(ad => ({ ad, tur: 'kolon' })) };
  }
  return iyi;
}
const bellek = new WeakMap(); function detay(c) { let m = bellek.get(c); if (!m) { m = new Map(); for (const t of yazilar(c)) { const q = t.s.match(/^\(\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*\)\s*(KOLON|PERDE)/i); if (q) t.d = q; } for (const k of c.katman) for (const t of k.yazi) { const q = t.s.match(/^(S[A-Z]?\d{2,4}[A-Z]?)\s*\(\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*\)\s*(KOLON|PERDE)/i); if (q) m.set(q[1], [+q[2], +q[3]].sort((a, b) => a - b)); } bellek.set(c, m); } return m; }

const top = (a, k) => a.reduce((t, x) => t + (x[k] || 0), 0);
/** Bir paftanın metraj sonucu. */
export function paftaOku(c, p, birim) {
  if (p.tur === 'kalip') { const r = kalipOku(c, p.w); return { ...r, d: med(r.doseme.map(d => d.d)) }; }
  const H = p.ust - p.alt, r = kolonOku(c, p.w, birim); for (const k of r.kolon) { k.H = H; k.V = k.A * H; k.kalip = k.cevre * (H - .2); } return { ...r, birim, H };
}
/** Sonucu metraj kalemlerine çevirir. ek: elle girilen eksik ölçüler {ad: sayı}. */
export function kalemYap(p, r, ek = {}) {
  const yp = p.yapi ? p.yapi + ', ' : '', kt = yp + (p.ust > 0 ? '+' + p.ust.toFixed(2).replace('.', ',') : p.ust.toFixed(2).replace('.', ',')), f = (tur, ad, br, li, k, ol) => li.length ? { anahtar: p.tur + p.ust + '|' + Math.round(p.w.x0) + '|' + tur, tur, ad, br, q: yuv(top(li, k), 3), detay: li.map(x => ({ ad: x.ad, olcu: ol(x), q: yuv(x[k], 3) })) } : null, n = (x, b) => x.toFixed(2).replace('.', ',') + b;
  if (p.tur === 'kolon') { const ko = r.kolon, o = x => `${x.olcu}, A=${n(x.A, ' m²')}, h=${n(x.H, ' m')}`; return [f('kolonB', `${p.ad}, kolon ve perde betonu`, 'm³', ko, 'V', o), f('kolonK', `${p.ad}, kolon ve perde kalıbı`, 'm²', ko, 'kalip', x => `açık çevre ${n(x.cevre, ' m')}`)].filter(Boolean); }
  const ki = [...r.kiris], de = [...r.doseme]; for (const e of r.eksik) { const v = ek[e.ad]; if (!v) continue; if (e.tur === 'kiris') ki.push({ ad: e.ad, b: e.b, h: e.h, L: v, V: e.b * e.h / 1e4 * v, kalip: (e.b + 2 * e.h - 2 * r.d) / 100 * v }); else de.push({ ad: e.ad, d: e.d, A: v, V: v * e.d / 100, kalip: v }); }
  const kk = x => `${x.b}/${x.h}, L=${n(x.L, ' m')}`, dd = x => `d=${x.d} cm, A=${n(x.A, ' m²')}`;
  return [f('kirisB', `${kt} kotu kiriş betonu`, 'm³', ki, 'V', kk), f('dosemeB', `${kt} kotu döşeme betonu`, 'm³', de, 'V', dd), f('kirisK', `${kt} kotu kiriş kalıbı`, 'm²', ki, 'kalip', kk), f('dosemeK', `${kt} kotu döşeme kalıbı`, 'm²', de, 'kalip', dd)].filter(Boolean);
}
/** Bütün katları okur; çizim birimini de kalıp planlarından doğrular. */
export function statikOku(c) {
  const ps = paftalar(c), out = []; let birim = null;
  for (const p of ps) if (p.tur === 'kalip') { const r = paftaOku(c, p); if (r.kiris.length >= 3 && r.doseme.length) { birim ??= r.birim; out.push({ p, r }); } }
  if (birim) for (const p of ps) if (p.tur === 'kolon' && p.ust > p.alt) { const r = paftaOku(c, p, birim); if (r.kolon.length >= 3) out.push({ p, r }); }
  const g = new Set(); return { birim, plan: out.filter(({ p }) => { const a = p.tur + p.ust + Math.round(p.w.x0); return !g.has(a) && g.add(a); }).sort((a, b) => a.p.ust - b.p.ust || (a.p.tur < b.p.tur ? 1 : -1)) };
}
