/** Depo, satınalma, kasa, cari ve taşeron cezası: saf hesaplar. */
import Decimal from "decimal.js";
import { hakedisHesapla, type Hakedis, type Sozlesme } from "./hakedis.ts";
import { yuvarla, type MetrajKalemi } from "./metraj.ts";
import type { Avans } from "./puantaj.ts";

export interface Malzeme { id: string; santiyeId: string; ad: string; birim: string; /** Kalan buna inince uyarılır; 0 ise uyarı yok. */ kritik: number }
export interface StokHareketi { id: string; malzemeId: string; tarih: string; tur: "giris" | "cikis"; miktar: number; irsaliyeNo: string; aciklama: string; /** Siparişten teslim alındıysa. */ talepId?: string }
export interface Teklif { id: string; firma: string; /** KDV dahil. */ birimFiyat: number }
export interface Talep { id: string; santiyeId: string; no: number; tarih: string; malzemeId: string; miktar: number; gerekli: string; aciklama: string; teklifler: Teklif[]; secilen: string | null; iptal: boolean }
export type TalepDurumu = "talep" | "teklif" | "siparis" | "kismi" | "tamam" | "iptal";

export interface Cari { id: string; ad: string; tur: "tedarikci" | "taseron" | "isveren" | "diger"; telefon: string }
/** alis: gelen fatura, satis: kesilen fatura (kasayı oynatmaz). odeme, tahsilat, gider kasayı oynatır. */
export type HareketTuru = "alis" | "odeme" | "satis" | "tahsilat" | "gider";
export interface KasaHareketi { id: string; santiyeId: string; tarih: string; tur: HareketTuru; cariId: string | null; hesap: "nakit" | "banka"; tutar: number; aciklama: string }
/** Hakedişe işlenince aynı kimlikle kesinti olur; ayrıca durum tutulmaz. */
export interface Ceza { id: string; sozlesmeId: string; tarih: string; ad: string; tutar: number }

const topla = (l: number[], hane = 2) => yuvarla(l.reduce((t, x) => t.plus(x), new Decimal(0)), hane);

export function stokOzeti(malzemeId: string, hareketler: StokHareketi[]) {
  const h = hareketler.filter((x) => x.malzemeId === malzemeId), al = (t: StokHareketi["tur"]) => topla(h.filter((x) => x.tur === t).map((x) => x.miktar), 3);
  const giris = al("giris"), cikis = al("cikis");
  return { giris, cikis, kalan: yuvarla(new Decimal(giris).minus(cikis), 3) };
}
export const teslimAlinan = (talepId: string, hareketler: StokHareketi[]) => topla(hareketler.filter((h) => h.talepId === talepId && h.tur === "giris").map((h) => h.miktar), 3);
export function talepDurumu(t: Talep, hareketler: StokHareketi[]): TalepDurumu {
  if (t.iptal) return "iptal";
  if (!t.secilen) return t.teklifler.length ? "teklif" : "talep";
  const g = teslimAlinan(t.id, hareketler);
  return g >= t.miktar ? "tamam" : g > 0 ? "kismi" : "siparis";
}

const YON: Record<HareketTuru, { kasa: number; cari: number }> = { alis: { kasa: 0, cari: -1 }, odeme: { kasa: -1, cari: 1 }, satis: { kasa: 0, cari: 1 }, tahsilat: { kasa: 1, cari: -1 }, gider: { kasa: -1, cari: 0 } };
export const kasaYonu = (t: HareketTuru) => YON[t].kasa;
/** Artı: cari bize borçlu. Eksi: biz cariye borçluyuz. */
export const cariBakiye = (cariId: string, h: KasaHareketi[]) => topla(h.filter((x) => x.cariId === cariId).map((x) => YON[x.tur].cari * x.tutar));
export const hesapBakiye = (hesap: KasaHareketi["hesap"], h: KasaHareketi[]) => topla(h.filter((x) => x.hesap === hesap).map((x) => YON[x.tur].kasa * x.tutar));

/** Puantajdaki avanslar ve ödendi işaretli hakedişler kasaya kendiliğinden yansır; elle yeniden girilmez. */
export function bagliHareketler(santiyeId: string, avanslar: (Avans & { ad: string })[], sozlesmeler: Sozlesme[], hakedisler: Hakedis[], kalemler: MetrajKalemi[]): (KasaHareketi & { kaynak: "puantaj" | "hakedis" })[] {
  return [
    ...avanslar.map((a) => ({ id: `avans-${a.id}`, santiyeId, tarih: a.tarih, tur: "gider" as const, cariId: null, hesap: "nakit" as const, tutar: a.tutar, aciklama: `Avans, ${a.ad}`, kaynak: "puantaj" as const })),
    ...sozlesmeler.flatMap((s) => { const l = hakedisler.filter((h) => h.sozlesmeId === s.id).sort((a, b) => a.no - b.no);
      return l.flatMap((h, i) => h.durum === "odendi" ? [{ id: `hakedis-${h.id}`, santiyeId, tarih: h.tarih, tur: s.tur === "isveren" ? "tahsilat" as const : "odeme" as const, cariId: null, hesap: "banka" as const, tutar: hakedisHesapla(h, s, kalemler, l[i - 1]).net, aciklama: `${h.no} nolu hakediş, ${s.taraf || "adsız"}`, kaynak: "hakedis" as const }] : []); }),
  ];
}
/** Cezanın işlendiği hakediş; yoksa bekliyordur. */
export const cezaHakedisi = (c: Ceza, hakedisler: Hakedis[]) => hakedisler.find((h) => h.sozlesmeId === c.sozlesmeId && h.kesintiler.some((k) => k.id === c.id));
