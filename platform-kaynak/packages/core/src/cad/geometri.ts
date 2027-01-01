import type { CadCizim, HamNesne, Kose, Nesne, Nokta } from "./tipler.ts";

const uzaklik = (a: Nokta | Kose, b: Nokta | Kose) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Bulge'lı kenarı noktalara böler (başlangıç dahil, bitiş hariç). */
function kenarNoktalari(a: Kose, b: Kose, adim: number): Nokta[] {
  const bulge = a[2];
  if (!bulge) return [[a[0], a[1]]];
  const aci = 4 * Math.atan(bulge), kiris = uzaklik(a, b);
  if (kiris === 0) return [[a[0], a[1]]];
  const r = kiris / (2 * Math.sin(aci / 2));
  const yon = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 - aci / 2;
  const mx = a[0] + r * Math.cos(yon), my = a[1] + r * Math.sin(yon);
  const bas = Math.atan2(a[1] - my, a[0] - mx), R = Math.abs(r);
  const n = Math.max(1, Math.ceil(Math.abs(aci) / adim));
  return Array.from({ length: n }, (_, i) => {
    const t = bas + (aci * i) / n;
    return i === 0 ? [a[0], a[1]] : [mx + R * Math.cos(t), my + R * Math.sin(t)];
  });
}

export function duzlestir(k: Kose[], kapali: boolean, adim = Math.PI / 18): Nokta[] {
  const out: Nokta[] = [];
  const n = k.length;
  for (let i = 0; i < n - 1; i++) out.push(...kenarNoktalari(k[i]!, k[i + 1]!, adim));
  if (n) {
    if (kapali && n > 1) out.push(...kenarNoktalari(k[n - 1]!, k[0]!, adim));
    else out.push([k[n - 1]![0], k[n - 1]![1]]);
  }
  return out;
}

/** İşaretli çokgen alanı (ayakkabı bağı formülü). */
export function cokgenAlani(p: (Nokta | Kose)[]): number {
  if (p.length < 3) return 0;
  const [ox, oy] = p[0]!;
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!;
    s += (a[0] - ox) * (b[1] - oy) - (b[0] - ox) * (a[1] - oy);
  }
  return s / 2;
}

/** Yaylar dahil kesin uzunluk. */
export function yolUzunlugu(k: Kose[], kapali: boolean): number {
  let s = 0;
  const n = kapali ? k.length : k.length - 1;
  for (let i = 0; i < n; i++) {
    const a = k[i]!, b = k[(i + 1) % k.length]!, kiris = uzaklik(a, b), aci = 4 * Math.atan(Math.abs(a[2]));
    s += a[2] ? (kiris / (2 * Math.sin(aci / 2))) * aci : kiris;
  }
  return s;
}

/** Yaylar dahil kesin alan (mutlak). */
export function yolAlani(k: Kose[]): number {
  let s = cokgenAlani(k);
  for (let i = 0; i < k.length; i++) {
    const a = k[i]!, b = k[(i + 1) % k.length]!;
    if (!a[2]) continue;
    const aci = 4 * Math.atan(a[2]), r = uzaklik(a, b) / (2 * Math.sin(aci / 2));
    s += (r * r * (aci - Math.sin(aci))) / 2;
  }
  return Math.abs(s);
}

export function icinde(p: Nokta, c: Nokta[]): boolean {
  let ic = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const a = c[i]!, b = c[j]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) ic = !ic;
  }
  return ic;
}

/** İç içe sınırlarda tek derinlik dolu, çift derinlik boşluktur. */
export function halkaliAlan(h: { nokta: Nokta[]; alan: number }[]): number {
  return Math.max(0, h.reduce((top, a, i) => {
    const derinlik = h.filter((b, j) => j !== i && b.alan > a.alan && a.nokta[0] && icinde(a.nokta[0], b.nokta)).length;
    return top + (derinlik % 2 ? -a.alan : a.alan);
  }, 0));
}

export function kutu(p: Nokta[]): Nesne["kutu"] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

/** 2B afin dönüşüm: [a b c d e f] → x' = ax + cy + e, y' = bx + dy + f */
type Mat = [number, number, number, number, number, number];
const BIRIM: Mat = [1, 0, 0, 1, 0, 0];
const carp = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const uygula = (m: Mat, x: number, y: number): Nokta => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

const INCE = Math.PI / 180;
const EN_FAZLA_NESNE = 400_000;

/** Blokları yerine açar ve her nesneyi ölçer. */
export function olc(c: CadCizim): { nesneler: Nesne[]; kesildi: boolean } {
  const out: Nesne[] = [];
  let kesildi = false;
  const ekle = (n: Omit<Nesne, "id">) => { if (out.length < EN_FAZLA_NESNE) out.push({ id: out.length, ...n }); else kesildi = true; };

  const gez = (liste: HamNesne[], m: Mat, ustKatman: string | null, blokIci: string | undefined, yigin: string[]) => {
    const olcek = Math.hypot(m[0], m[1]), duzgun = Math.abs(olcek - Math.hypot(m[2], m[3])) < 1e-6 * (olcek || 1)
      && Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-6 * (olcek * olcek || 1);
    // Ayna dönüşümünde bulge işareti ters döner.
    const ters = m[0] * m[3] - m[1] * m[2] < 0 ? -1 : 1;
    const tasi = (k: Kose[]): Kose[] => k.map(([x, y, b]) => [...uygula(m, x, y), b * ters] as Kose);
    const yol = (k: Kose[], kapali: boolean) => {
      if (duzgun) {
        const w = tasi(k);
        return { nokta: duzlestir(w, kapali), uzunluk: yolUzunlugu(w, kapali), alan: kapali ? yolAlani(w) : 0 };
      }
      // Eşit olmayan ölçekte yay elipse döner: ince bölerek ölç.
      const w = tasi(duzlestir(k, kapali, INCE).map(([x, y]) => [x, y, 0]));
      return { nokta: w.map(([x, y]) => [x, y] as Nokta), uzunluk: yolUzunlugu(w, kapali), alan: kapali ? yolAlani(w) : 0 };
    };

    for (const h of liste) {
      if (kesildi) return;
      // AutoCAD kuralı: blok içinde "0" katmanındaki nesne bloğun katmanını alır.
      const katman = h.katman === "0" && ustKatman ? ustKatman : h.katman;
      if (h.t === "yol") {
        const y = yol(h.koseler, h.kapali);
        if (!y.nokta.length) continue;
        const ilk = h.koseler[0]!;
        ekle({
          katman, tur: "yol", noktalar: y.nokta, kapali: h.kapali, uzunluk: y.uzunluk, alan: y.alan, kutu: kutu(y.nokta), blokIci,
          yayR: h.koseler.length === 2 && ilk[2] && !h.kapali
            ? (uzaklik(ilk, h.koseler[1]!) / 2 / Math.sin(2 * Math.atan(Math.abs(ilk[2])))) * olcek : undefined,
        });
      } else if (h.t === "tarama") {
        const hl = h.sinirlar.filter((s) => s.length > 1).map((s) => yol(s, true));
        if (!hl.length) continue;
        const hepsi = hl.flatMap((x) => x.nokta);
        ekle({ katman, tur: "tarama", noktalar: hl[0]!.nokta, halkalar: hl.map((x) => x.nokta), kapali: true,
          uzunluk: hl.reduce((a, x) => a + x.uzunluk, 0), alan: halkaliAlan(hl), kutu: kutu(hepsi), blokIci });
      } else if (h.t === "yazi") {
        const p = uygula(m, h.x, h.y);
        ekle({ katman, tur: "yazi", noktalar: [p], kapali: false, uzunluk: 0, alan: 0, kutu: kutu([p]), metin: h.metin, boy: h.boy * olcek, konum: p, blokIci });
      } else {
        const b = c.bloklar[h.ad];
        for (let i = 0; i < Math.max(1, h.kolon); i++) for (let j = 0; j < Math.max(1, h.satir); j++) {
          const co = Math.cos(h.aci), si = Math.sin(h.aci);
          const yer: Mat = [co, si, -si, co, h.x, h.y];
          const ic: Mat = [h.sx, 0, 0, h.sy, i * h.dx, j * h.dy];
          const mm = carp(carp(m, yer), ic);
          const konum = uygula(mm, 0, 0);
          const sira = out.length;
          ekle({ katman, tur: "blok", noktalar: [konum], kapali: false, uzunluk: 0, alan: 0, kutu: kutu([konum]), blokAd: h.ad, konum, blokIci });
          if (!b || yigin.includes(h.ad) || yigin.length > 12) continue;
          gez(b.nesneler, carp(mm, [1, 0, 0, 1, -b.taban[0], -b.taban[1]]), katman, blokIci ?? h.ad, [...yigin, h.ad]);
          const icerik = out.slice(sira + 1).filter((n) => n.tur !== "yazi");
          if (icerik.length) {
            const k: Nesne["kutu"] = [Infinity, Infinity, -Infinity, -Infinity];
            for (const n of icerik) { k[0] = Math.min(k[0], n.kutu[0]); k[1] = Math.min(k[1], n.kutu[1]); k[2] = Math.max(k[2], n.kutu[2]); k[3] = Math.max(k[3], n.kutu[3]); }
            out[sira]!.kutu = k;
          }
        }
      }
    }
  };
  gez(c.nesneler, BIRIM, null, undefined, []);
  return { nesneler: out, kesildi };
}
