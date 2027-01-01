/** Katman ve blok adından iş kalemi tahmini. Yalnızca öneridir, kullanıcı değiştirir. */
import type { Birim, Disiplin } from "../metraj.ts";

export type Yontem = "duvar" | "duvarTek" | "kolon" | "hacim" | "alan" | "uzunluk" | "adet" | "mahal" | "bosluk" | "yok";

export const YONTEMLER: Record<Yontem, { ad: string; birim: Birim | "" }> = {
  duvar: { ad: "Duvar, çift çizgi", birim: "m²" },
  duvarTek: { ad: "Duvar, tek çizgi", birim: "m²" },
  kolon: { ad: "Kolon / perde, beton + kalıp", birim: "m³" },
  hacim: { ad: "Alan × kalınlık", birim: "m³" },
  alan: { ad: "Alan", birim: "m²" },
  uzunluk: { ad: "Uzunluk", birim: "m" },
  adet: { ad: "Adet (blok)", birim: "adet" },
  mahal: { ad: "Mahal alanı", birim: "m²" },
  bosluk: { ad: "Kapı / pencere (adet + minha)", birim: "adet" },
  yok: { ad: "Metraja alma", birim: "" },
};

export interface KatmanOnerisi { yontem: Yontem; tanim: string; disiplin: Disiplin; kalinlik: number | null }

export const sade = (s: string) =>
  s.replace(/[İIı]/g, "i").toLowerCase().replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a");

/** Kelime başı eşleşmesi: "aks" → AKS, AKSLAR; TAKSİM değil. */
type Kural = [kokler: string, yontem: Yontem, tanim: string, disiplin: Disiplin];

// Sıra önemlidir: yazı/ölçü katmanları "KAPI_YAZI" gibi adlarda önce yakalanmalı.
const KURALLAR: Kural[] = [
  ["yazi text txt not notlar anno olcu olculendirme dim dims kot kotlar aks akslar axis grid antet pafta cerceve defpoints viewport vport sembol kesit gorunus kuzey north", "yok", "", "diger"],
  ["tefris mobilya furn furniture esya arac agac peyzaj hali insan", "yok", "", "diger"],
  ["mahal oda room alan_mahal", "mahal", "Mahal alanı", "ince"],
  ["kolon colomn column cols col perde shear", "kolon", "Kolon / perde", "kaba"],
  ["kapi door doors", "bosluk", "Kapı", "ince"],
  ["pencere window windows glaz dograma", "bosluk", "Pencere", "ince"],
  ["doseme slab radye temel foundation grobeton", "hacim", "Döşeme / temel betonu", "kaba"],
  ["tugla gazbeton ytong bims briket duvar duvarlar wall walls alcipan bolme", "duvar", "Duvar", "kaba"],
  ["seramik fayans karo granit mermer parke laminat kaplama zemin", "alan", "Kaplama", "ince"],
  ["sap tesviye izolasyon yalitim membran", "alan", "Şap / yalıtım", "ince"],
  ["tavan asmatavan ceiling", "alan", "Tavan", "ince"],
  ["siva boya alci mantolama cephe", "alan", "Sıva / boya", "ince"],
  ["cati roof kiremit", "alan", "Çatı kaplaması", "ince"],
  ["supurgelik kartonpiyer esik denizlik korkuluk parapet oluk", "uzunluk", "Uzunluk imalatı", "ince"],
  ["priz anahtar armatur aydinlatma lamba light lights buat pano dedektor data telefon", "adet", "Elektrik elemanı", "elektrik"],
  ["tava kablo kablolar cable busbar linye kolonhatti topraklama", "uzunluk", "Kablo / tava hattı", "elektrik"],
  ["vitrifiye lavabo klozet batarya radyator menfez sprink sprinkler vana fancoil petek suzgec", "adet", "Mekanik eleman", "mekanik"],
  ["boru pissu pis temizsu temiz su dogalgaz gaz kanal hava yangin isitma pipe duct", "uzunluk", "Boru / kanal hattı", "mekanik"],
  ["kiris beam hatil lento", "yok", "Kiriş (kesit bilgisi planda yok)", "kaba"],
];

const kelimeler = (ad: string) => sade(ad).split(/[^a-z0-9]+|(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/).filter(Boolean);

export function katmanOner(ad: string): KatmanOnerisi {
  const k = kelimeler(ad);
  for (const [kokler, yontem, tanim, disiplin] of KURALLAR) {
    const bulundu = kokler.split(" ").some((kok) => k.some((w) => w === kok || (kok.length >= 5 && w.startsWith(kok))));
    if (!bulundu) continue;
    return { yontem, tanim: tanim || ad, disiplin, kalinlik: yontem === "duvar" || yontem === "hacim" ? addanKalinlik(ad) : null };
  }
  return { yontem: "yok", tanim: ad, disiplin: "diger", kalinlik: null };
}

/** DUVAR_20, TUGLA-13.5, GAZBETON 20CM → metre. */
export function addanKalinlik(ad: string): number | null {
  for (const m of ad.matchAll(/(\d+(?:[.,]\d+)?)/g)) {
    const v = parseFloat(m[1]!.replace(",", "."));
    if (v >= 5 && v <= 60) return v / 100;
  }
  return null;
}

/** KAPI_90x210, P1 120/140, 0.90x2.10, 900x2100 → metre. */
export function addanOlcu(ad: string): { en: number; yukseklik: number } | null {
  const m = ad.match(/(\d+(?:[.,]\d+)?)\s*(?:cm|mm)?\s*[xX*×/]\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  let a = parseFloat(m[1]!.replace(",", ".")), b = parseFloat(m[2]!.replace(",", "."));
  const bol = Math.max(a, b) < 10 ? 1 : Math.max(a, b) > 600 ? 1000 : 100;
  a /= bol; b /= bol;
  return a >= 0.2 && b >= 0.2 && a <= 10 && b <= 6 ? { en: a, yukseklik: b } : null;
}

export const boslukMu = (ad: string): "Kapı" | "Pencere" | null => {
  const o = katmanOner(ad);
  return o.yontem === "bosluk" ? (o.tanim as "Kapı" | "Pencere") : null;
};
