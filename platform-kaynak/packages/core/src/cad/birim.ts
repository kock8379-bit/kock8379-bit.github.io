import { addanOlcu, boslukMu } from "./katman.ts";
import type { CadCizim, Nesne } from "./tipler.ts";

export type BirimAdi = "mm" | "cm" | "m";
export const METRE: Record<BirimAdi, number> = { mm: 0.001, cm: 0.01, m: 1 };
const INSUNITS: Record<number, BirimAdi> = { 4: "mm", 5: "cm", 6: "m" };

export interface BirimTahmini { oneri: BirimAdi; dosyadaki: BirimAdi | null; gerekce: string; kesin: boolean }

/**
 * Dosyada yazan birime körü körüne güvenmez: cm çizilip mm kaydedilmiş planlar yaygındır.
 * Önce adında ölçü yazan kapı/pencere blokları, sonra kapı yayları, en son plan boyu kanıt sayılır.
 */
export function birimTahmin(c: CadCizim, nesneler: Nesne[]): BirimTahmini {
  const dosyadaki = INSUNITS[c.birimKodu] ?? null;
  const puan: Record<BirimAdi, number> = { mm: 0, cm: 0, m: 0 };
  const adlar = Object.keys(puan) as BirimAdi[];
  let blok = 0, yay = 0;

  for (const n of nesneler) {
    if (n.tur === "blok" && n.blokAd) {
      const o = addanOlcu(n.blokAd);
      const g = Math.max(n.kutu[2] - n.kutu[0], n.kutu[3] - n.kutu[1]);
      if (o && g > 0) for (const b of adlar) if (Math.abs(g * METRE[b] - o.en) < 0.25 * o.en) { puan[b] += 5; blok++; }
    } else if (n.yayR && (boslukMu(n.katman) || (n.blokIci && boslukMu(n.blokIci)))) {
      for (const b of adlar) if (n.yayR * METRE[b] >= 0.55 && n.yayR * METRE[b] <= 1.5) { puan[b] += 2; yay++; }
    }
  }
  const k = planKutusu(nesneler), boy = k ? Math.max(k[2] - k[0], k[3] - k[1]) : 0;
  if (!blok && !yay) for (const b of adlar) if (boy * METRE[b] >= 5 && boy * METRE[b] <= 250) puan[b] += 1;
  if (dosyadaki) puan[dosyadaki] += 0.5;

  const sirali = adlar.sort((a, b) => puan[b] - puan[a]);
  const oneri = puan[sirali[0]!] > 0 ? sirali[0]! : "cm";
  const gerekce = blok ? "Adında ölçü yazan kapı ve pencere blokları bu birime uyuyor."
    : yay ? "Kapı açılım yayları bu birimde 55 ile 150 cm arasında çıkıyor."
    : dosyadaki === oneri ? "Dosyada yazan birim bu ve plan boyu makul." : "Yalnızca plan boyuna göre tahmin edildi.";
  return { oneri, dosyadaki, gerekce, kesin: blok + yay > 0 };
}

export function planKutusu(nesneler: Nesne[]): Nesne["kutu"] | null {
  const k: Nesne["kutu"] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const n of nesneler) {
    if (n.tur === "yazi" || !Number.isFinite(n.kutu[0])) continue;
    k[0] = Math.min(k[0], n.kutu[0]); k[1] = Math.min(k[1], n.kutu[1]); k[2] = Math.max(k[2], n.kutu[2]); k[3] = Math.max(k[3], n.kutu[3]);
  }
  return k[2] > k[0] || k[3] > k[1] ? k : null;
}
