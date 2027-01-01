/** Metraj hesabı: saf fonksiyonlar, arayüz ve veritabanı bilmez. */
import Decimal from "decimal.js";

export type Birim = "m²" | "m³" | "m" | "adet" | "kg" | "ton";
export type Disiplin = "kaba" | "ince" | "elektrik" | "mekanik" | "diger";
export type SatirTuru = "ilave" | "minha";

export interface MetrajSatiri {
  id: string;
  aciklama: string;
  mahal?: string;
  tur: SatirTuru;
  /** Boş (null) ölçü çarpıma girmez; 0 gerçekten sıfırdır. */
  adet: number | null;
  en: number | null;
  boy: number | null;
  yukseklik: number | null;
  kaynak: "elle" | "excel" | "cad";
}

export interface MetrajKalemi {
  id: string;
  pozNo: string;
  tanim: string;
  birim: Birim;
  disiplin: Disiplin;
  satirlar: MetrajSatiri[];
}

export const yuvarla = (x: Decimal.Value, hane = 2): number =>
  new Decimal(x).toDecimalPlaces(hane, Decimal.ROUND_HALF_UP).toNumber();

/** Adet × En × Boy × Yükseklik; minha satırı eksi döner. */
export function satirMiktari(s: Pick<MetrajSatiri, "tur" | "adet" | "en" | "boy" | "yukseklik">): number {
  const olculer = [s.adet, s.en, s.boy, s.yukseklik].filter((v): v is number => v !== null);
  if (olculer.length === 0) return 0;
  const carpim = olculer.reduce((a, v) => a.times(v), new Decimal(1));
  return yuvarla(s.tur === "minha" ? carpim.negated() : carpim);
}

export interface KalemToplami { ilave: number; minha: number; net: number }

export function kalemToplami(satirlar: MetrajSatiri[]): KalemToplami {
  let ilave = new Decimal(0), minha = new Decimal(0);
  for (const s of satirlar) {
    const m = satirMiktari(s);
    if (s.tur === "minha") minha = minha.plus(-m);
    else ilave = ilave.plus(m);
  }
  return { ilave: yuvarla(ilave), minha: yuvarla(minha), net: yuvarla(ilave.minus(minha)) };
}

export interface IcmalSatiri extends KalemToplami { pozNo: string; tanim: string; birim: Birim; disiplin: Disiplin }

export const icmal = (kalemler: MetrajKalemi[]): IcmalSatiri[] =>
  kalemler.map(({ pozNo, tanim, birim, disiplin, satirlar }) => ({ pozNo, tanim, birim, disiplin, ...kalemToplami(satirlar) }));
