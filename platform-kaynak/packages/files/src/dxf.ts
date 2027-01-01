/** ASCII DXF okuyucu. Dış kütüphane kullanmaz, tarayıcıda çalışır. */
import type { CadCizim, HamNesne, Kose, Nokta } from "@santiye/core";

type Cift = [kod: number, deger: string];
const RAD = Math.PI / 180;

function metne(veri: ArrayBuffer): string {
  const u = new Uint8Array(veri);
  const bas = new TextDecoder("latin1").decode(u.subarray(0, 4096));
  if (bas.startsWith("AutoCAD Binary DXF")) throw new Error("İkili (binary) DXF desteklenmiyor. AutoCAD'de ASCII DXF olarak kaydet.");
  const sur = bas.match(/\$ACADVER\s+1\s+AC(\d+)/)?.[1];
  // R2007 öncesi dosyalar kod sayfasıyla yazılır; Türkçe çizimlerde 1254'tür.
  if (sur && +sur < 1021) {
    const ks = bas.match(/\$DWGCODEPAGE\s+3\s+(?:ANSI_|ansi_)(\d+)/)?.[1] ?? "1254";
    try { return new TextDecoder(`windows-${ks}`).decode(u); } catch { return new TextDecoder("windows-1254").decode(u); }
  }
  return new TextDecoder("utf-8").decode(u);
}

export const yaziTemizle = (s: string): string =>
  s.replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/%%[cC]/g, "Ø").replace(/%%[dD]/g, "°").replace(/%%[pP]/g, "±").replace(/%%[uUoO]/g, "")
    .replace(/\\P/g, "\n").replace(/\\[ACFHQTWfp][^;]*;/g, "").replace(/\\[LlOoKk~]/g, "").replace(/[{}]/g, "").trim();

/** Yay → iki köşe; tam daire → iki yarım daire. */
export function yayKoseleri(x: number, y: number, r: number, a0: number, a1: number): Kose[] {
  let d = a1 - a0;
  while (d <= 1e-9) d += 2 * Math.PI;
  return [[x + r * Math.cos(a0), y + r * Math.sin(a0), Math.tan(d / 4)], [x + r * Math.cos(a0 + d), y + r * Math.sin(a0 + d), 0]];
}
export const daireKoseleri = (x: number, y: number, r: number): Kose[] => [[x + r, y, 1], [x - r, y, 1]];

export function elipsKoseleri(cx: number, cy: number, mx: number, my: number, oran: number, t0: number, t1: number): { koseler: Kose[]; kapali: boolean } {
  let d = t1 - t0;
  while (d <= 1e-9) d += 2 * Math.PI;
  const kapali = d > 2 * Math.PI - 1e-4, n = Math.max(8, Math.ceil(d / (Math.PI / 90)));
  const koseler: Kose[] = Array.from({ length: kapali ? n : n + 1 }, (_, i) => {
    const t = t0 + (d * i) / n, c = Math.cos(t), s = Math.sin(t);
    return [cx + mx * c - my * oran * s, cy + my * c + mx * oran * s, 0];
  });
  return { koseler, kapali };
}

/** De Boor ile B-spline örnekleme. */
export function splineKoseleri(derece: number, dugum: number[], kp: Nokta[], agirlik?: number[]): Kose[] {
  const n = kp.length, p = Math.min(derece, n - 1);
  if (n < 2 || dugum.length < n + p + 1) return kp.map(([x, y]) => [x, y, 0]);
  const a = dugum[p]!, b = dugum[n]!, adim = Math.max(16, n * 12);
  return Array.from({ length: adim + 1 }, (_, i) => {
    const t = Math.min(b, a + ((b - a) * i) / adim);
    let k = p;
    while (k < n - 1 && t >= dugum[k + 1]!) k++;
    const d = Array.from({ length: p + 1 }, (_, j) => { const q = kp[j + k - p]!, w = agirlik?.[j + k - p] || 1; return [q[0] * w, q[1] * w, w]; });
    for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) {
      const u0 = dugum[j + k - p]!, u1 = dugum[j + 1 + k - r]!, al = u1 === u0 ? 0 : (t - u0) / (u1 - u0);
      for (let m = 0; m < 3; m++) d[j]![m] = (1 - al) * d[j - 1]![m]! + al * d[j]![m]!;
    }
    return [d[p]![0]! / d[p]![2]!, d[p]![1]! / d[p]![2]!, 0] as Kose;
  });
}

/** Geçiş noktalarından geçen C2 kübik eğri (kiriş parametreli). Teğet verilmişse uçlarda kullanılır. */
export function gecisEgrisi(p: Nokta[], bas?: Nokta, son?: Nokta): Kose[] {
  const n = p.length;
  if (n < 3) return p.map(([x, y]) => [x, y, 0]);
  const h = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1]) || 1e-9);
  const birim = (t?: Nokta): Nokta | null => { const u = t ? Math.hypot(...t) : 0; return u > 1e-9 ? [t![0] / u, t![1] / u] : null; };
  const t0 = birim(bas), t1 = birim(son);
  // Türevler m için üç köşegenli sistem (Thomas).
  const turev = [0, 1].map((e) => {
    const a = new Array<number>(n).fill(0), b = new Array<number>(n).fill(1), c = new Array<number>(n).fill(0), d = new Array<number>(n).fill(0);
    const egim = h.map((x, i) => (p[i + 1]![e]! - p[i]![e]!) / x);
    if (t0) d[0] = t0[e]!; else { b[0] = 2; c[0] = 1; d[0] = 3 * egim[0]!; }
    if (t1) d[n - 1] = t1[e]!; else { a[n - 1] = 1; b[n - 1] = 2; d[n - 1] = 3 * egim[n - 2]!; }
    for (let i = 1; i < n - 1; i++) { a[i] = h[i]!; b[i] = 2 * (h[i - 1]! + h[i]!); c[i] = h[i - 1]!; d[i] = 3 * (h[i]! * egim[i - 1]! + h[i - 1]! * egim[i]!); }
    for (let i = 1; i < n; i++) { const w = a[i]! / b[i - 1]!; b[i]! -= w * c[i - 1]!; d[i]! -= w * d[i - 1]!; }
    const m = new Array<number>(n); m[n - 1] = d[n - 1]! / b[n - 1]!;
    for (let i = n - 2; i >= 0; i--) m[i] = (d[i]! - c[i]! * m[i + 1]!) / b[i]!;
    return m;
  });
  const out: Kose[] = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 24; j++) {
    const t = j / 24, t2 = t * t, t3 = t2 * t, H = h[i]!;
    const v = [0, 1].map((e) => (2 * t3 - 3 * t2 + 1) * p[i]![e]! + (t3 - 2 * t2 + t) * H * turev[e]![i]! + (3 * t2 - 2 * t3) * p[i + 1]![e]! + (t3 - t2) * H * turev[e]![i + 1]!);
    out.push([v[0]!, v[1]!, 0]);
  }
  out.push([...p[n - 1]!, 0]);
  return out;
}

/** Extrusion Z negatifse nesne aynalı koordinat sisteminde saklanır. */
export function aynala(n: HamNesne): HamNesne {
  const k = (l: Kose[]) => l.map(([x, y, b]) => [-x, y, -b] as Kose);
  switch (n.t) {
    case "yol": return { ...n, koseler: k(n.koseler) };
    case "tarama": return { ...n, sinirlar: n.sinirlar.map(k) };
    case "yazi": return { ...n, x: -n.x };
    case "blok": return { ...n, x: -n.x, sx: -n.sx, aci: -n.aci };
  }
}

export function dxfOku(veri: ArrayBuffer): CadCizim {
  const sat = metne(veri).split(/\r\n|\r|\n/);
  const c: Cift[] = [];
  for (let i = 0; i + 1 < sat.length; i += 2) {
    const kod = parseInt(sat[i]!, 10);
    if (Number.isNaN(kod)) throw new Error("DXF yapısı bozuk, dosya okunamadı.");
    c.push([kod, sat[i + 1]!]);
  }
  const ciz: CadCizim = { birimKodu: 0, katmanlar: [], nesneler: [], bloklar: {}, atlanan: {} };
  let i = 0, bolum = "", hedef: HamNesne[] = ciz.nesneler, bulundu = false;

  const govde = (): Cift[] => { const g: Cift[] = []; i++; while (i < c.length && c[i]![0] !== 0) g.push(c[i++]!); return g; };

  while (i < c.length) {
    const [kod, deger0] = c[i]!, deger = deger0.trim();
    if (kod === 9 && bolum === "HEADER" && deger === "$INSUNITS") { ciz.birimKodu = parseInt(c[i + 1]![1], 10) || 0; i++; continue; }
    if (kod !== 0) { i++; continue; }
    if (deger === "SECTION") { bolum = c[i + 1]?.[1].trim() ?? ""; i += 2; if (bolum === "ENTITIES") { hedef = ciz.nesneler; bulundu = true; } continue; }
    if (deger === "ENDSEC") { bolum = ""; i++; continue; }
    if (deger === "EOF") break;
    if (bolum === "TABLES" && deger === "LAYER") {
      const g = govde(), ad = al(g, 2), bay = say(g, 70), renk = say(g, 62);
      if (ad) ciz.katmanlar.push({ ad: yaziTemizle(ad), kapali: renk < 0 || (bay & 1) === 1 });
      continue;
    }
    if (bolum === "BLOCKS" && deger === "BLOCK") {
      const g = govde(), ad = al(g, 2) ?? "";
      const b = { taban: [say(g, 10), say(g, 20)] as Nokta, nesneler: [] as HamNesne[] };
      ciz.bloklar[ad] = b; hedef = b.nesneler;
      continue;
    }
    if (bolum === "ENTITIES" || bolum === "BLOCKS") {
      if (deger === "ENDBLK" || deger === "SEQEND" || deger === "ATTRIB" || deger === "VERTEX") { govde(); continue; }
      const g = govde();
      if (say(g, 67) === 1) continue; // kâğıt uzayı
      if (deger === "POLYLINE") {
        const bay = say(g, 70), kos: Kose[] = [];
        while (i < c.length && c[i]![1].trim() === "VERTEX") {
          const v = govde(), vb = say(v, 70);
          if (!(vb & 16) && !(vb & 128)) kos.push([say(v, 10), say(v, 20), say(v, 42)]);
        }
        if (!(bay & 80)) koy(hedef, g, deger, { t: "yol", katman: kat(g), koseler: kos, kapali: (bay & 1) === 1 });
        else ciz.atlanan[deger] = (ciz.atlanan[deger] ?? 0) + 1;
        continue;
      }
      const n = nesne(deger, g);
      if (n) koy(hedef, g, deger, n);
      else if (n === undefined) ciz.atlanan[deger] = (ciz.atlanan[deger] ?? 0) + 1;
      continue;
    }
    i++;
  }
  if (!bulundu) throw new Error("Dosyada çizim bölümü bulunamadı. Geçerli bir DXF olduğundan emin ol.");
  return ciz;
}

const al = (g: Cift[], k: number) => g.find((x) => x[0] === k)?.[1];
const say = (g: Cift[], k: number, v = 0) => { const x = al(g, k); return x === undefined ? v : parseFloat(x) || 0; };
const kat = (g: Cift[]) => yaziTemizle(al(g, 8) ?? "0");
/** Bu türler dünya koordinatında saklanır, extrusion'dan etkilenmez. */
const DUNYA = new Set(["LINE", "ELLIPSE", "SPLINE", "MTEXT"]);
const koy = (h: HamNesne[], g: Cift[], tur: string, n: HamNesne) => h.push(say(g, 230, 1) < 0 && !DUNYA.has(tur) ? aynala(n) : n);

/** undefined: desteklenmeyen tür; null: metraj için bilerek geçilen tür. */
function nesne(tur: string, g: Cift[]): HamNesne | null | undefined {
  const katman = kat(g), s = (k: number, v = 0) => say(g, k, v);
  switch (tur) {
    case "LINE": return { t: "yol", katman, kapali: false, koseler: [[s(10), s(20), 0], [s(11), s(21), 0]] };
    case "ARC": return { t: "yol", katman, kapali: false, koseler: yayKoseleri(s(10), s(20), s(40), s(50) * RAD, s(51) * RAD) };
    case "CIRCLE": return { t: "yol", katman, kapali: true, koseler: daireKoseleri(s(10), s(20), s(40)) };
    case "ELLIPSE": return { t: "yol", katman, ...elipsKoseleri(s(10), s(20), s(11), s(21), s(40), s(41), s(42)) };
    case "LWPOLYLINE": {
      const k: Kose[] = [];
      for (const [kod, d] of g) { if (kod === 10) k.push([parseFloat(d), 0, 0]); else if (kod === 20 && k.length) k[k.length - 1]![1] = parseFloat(d); else if (kod === 42 && k.length) k[k.length - 1]![2] = parseFloat(d); }
      return { t: "yol", katman, koseler: k, kapali: (s(70) & 1) === 1 };
    }
    case "SPLINE": {
      const kp: Nokta[] = [], d: number[] = [], w: number[] = [];
      for (const [kod, v] of g) { if (kod === 10) kp.push([parseFloat(v), 0]); else if (kod === 20 && kp.length) kp[kp.length - 1]![1] = parseFloat(v); else if (kod === 40) d.push(parseFloat(v)); else if (kod === 41) w.push(parseFloat(v)); }
      if (kp.length) return { t: "yol", katman, koseler: splineKoseleri(s(71), d, kp, w.length ? w : undefined), kapali: false };
      const gp: Nokta[] = [];
      for (const [kod, v] of g) { if (kod === 11) gp.push([parseFloat(v), 0]); else if (kod === 21 && gp.length) gp[gp.length - 1]![1] = parseFloat(v); }
      return gp.length ? { t: "yol", katman, koseler: gecisEgrisi(gp, [s(12), s(22)], [s(13), s(23)]), kapali: false } : undefined;
    }
    case "TEXT": case "MTEXT": {
      const metin = yaziTemizle(g.filter((x) => x[0] === 3).map((x) => x[1]).join("") + (al(g, 1) ?? ""));
      return metin ? { t: "yazi", katman, x: s(10), y: s(20), metin, boy: s(40) } : null;
    }
    case "INSERT": return { t: "blok", katman, ad: al(g, 2) ?? "", x: s(10), y: s(20), sx: s(41, 1), sy: s(42, 1), aci: s(50) * RAD, kolon: s(70, 1), satir: s(71, 1), dx: s(44), dy: s(45) };
    case "HATCH": return tarama(g, katman);
    case "DIMENSION": case "POINT": case "VIEWPORT": case "ATTDEF": case "LEADER": case "MULTILEADER": case "XLINE": case "RAY": case "TOLERANCE": case "WIPEOUT": case "IMAGE": return null;
    default: return undefined;
  }
}

function tarama(g: Cift[], katman: string): HamNesne | undefined {
  const sinirlar: Kose[][] = [];
  let i = g.findIndex((x) => x[0] === 91);
  if (i < 0) return undefined;
  const adet = parseInt(g[i++]![1], 10);
  const oku = (kod: number) => { while (i < g.length && g[i]![0] !== kod) i++; return parseFloat(g[i++]?.[1] ?? "0"); };
  for (let s = 0; s < adet && i < g.length; s++) {
    const bay = oku(92);
    if (bay & 2) {
      const bulge = oku(72), k: Kose[] = [];
      oku(73);
      const n = oku(93);
      for (let j = 0; j < n; j++) { const x = oku(10), y = oku(20); k.push([x, y, bulge && g[i]?.[0] === 42 ? parseFloat(g[i++]![1]) : 0]); }
      sinirlar.push(k);
    } else {
      const n = oku(93), k: Kose[] = [];
      for (let j = 0; j < n; j++) {
        const tip = oku(72);
        if (tip === 1) { k.push([oku(10), oku(20), 0]); oku(11); oku(21); }
        else if (tip === 2) { const x = oku(10), y = oku(20), r = oku(40), a = oku(50) * RAD, b = oku(51) * RAD, ccw = oku(73); k.push(...kenarYayi(x, y, r, a, b, !!ccw)); }
        else if (tip === 3) { const x = oku(10), y = oku(20), mx = oku(11), my = oku(21), o = oku(40), a = oku(50) * RAD, b = oku(51) * RAD, ccw = oku(73);
          const e = elipsKoseleri(x, y, mx, my, o, ccw ? a : -b, ccw ? b : -a).koseler; k.push(...(ccw ? e : e.reverse())); }
        else { const der = oku(94); oku(73); oku(74); const nd = oku(95), nk = oku(96), d: number[] = [], kp: Nokta[] = [];
          for (let q = 0; q < nd; q++) d.push(oku(40)); for (let q = 0; q < nk; q++) kp.push([oku(10), oku(20)]); k.push(...splineKoseleri(der, d, kp).slice(0, -1)); }
      }
      sinirlar.push(k);
    }
  }
  return sinirlar.length ? { t: "tarama", katman, sinirlar } : undefined;
}

/** Tarama sınırındaki yay: saat yönündeyse açılar eksi işaretle saklanır. Tam daire iki köşe döner. */
export function kenarYayi(x: number, y: number, r: number, a: number, b: number, ccw: boolean): Kose[] {
  if (Math.abs(Math.abs(b - a) - 2 * Math.PI) < 1e-6) return daireKoseleri(x, y, r);
  if (ccw) return [yayKoseleri(x, y, r, a, b)[0]!];
  const [p, q] = yayKoseleri(x, y, r, -b, -a);
  return [[q![0], q![1], -p![2]]];
}
