/** Kümülatif birim fiyatlı hakediş. */
import Decimal from "decimal.js";
import { kalemToplami, yuvarla, type Birim, type MetrajKalemi } from "./metraj.ts";

/** Yüzde değerleri 20 = %20; tevkifat onda pay (4 = 4/10); damga binde. */
export interface Oranlar { kdv: number; tevkifat: number; stopaj: number; teminat: number; damga: number }
export interface Sozlesme {
  id: string; santiyeId: string; taraf: string; tur: "isveren" | "taseron"; konu: string; oranlar: Oranlar;
  /** Metraj kalemi → sözleşme birim fiyatı. Burada olmayan kalem sözleşme kapsamında değildir. */
  fiyatlar: Record<string, number>;
}
/** Yapılan iş: metrajın yüzdesi (metrajla birlikte değişir) veya sahada ölçülen sabit miktar. */
export type Ilerleme = { tip: "yuzde"; deger: number } | { tip: "miktar"; deger: number };
export interface HakedisSatiri { kalemId: string; pozNo: string; tanim: string; birim: Birim; metraj: number; miktar: number; fiyat: number; tutar: number }
export interface Kesinti { id: string; ad: string; tutar: number }
export interface Hakedis {
  id: string; sozlesmeId: string; no: number; tarih: string; durum: "taslak" | "onayli" | "odendi";
  ilerleme: Record<string, Ilerleme>;
  /** Kümülatif fiyat farkı, KDV matrahına girer. */
  fiyatFarki: number;
  kesintiler: Kesinti[];
  /** Onayda dondurulur: sonraki metraj, fiyat ve oran değişikliği imzalı hakedişi bozmaz. */
  donuk?: { satirlar: HakedisSatiri[]; oranlar: Oranlar; oncekiToplam: number };
}
export interface HakedisHesabi {
  satirlar: (HakedisSatiri & { onceki: number; bu: number })[];
  imalat: number; fiyatFarki: number; kumulatif: number; onceki: number; bu: number;
  kdv: number; tahakkuk: number; tevkifat: number; stopaj: number; teminat: number; damga: number; diger: number; kesintiToplam: number; net: number;
  oranlar: Oranlar; uyarilar: string[];
}

const topla = (v: number[]) => yuvarla(v.reduce((a, x) => a.plus(x), new Decimal(0)));
const yuzde = (v: number, o: number, b = 100) => yuvarla(new Decimal(v).times(o).div(b));

function canliSatirlar(h: Hakedis, s: Sozlesme, kalemler: MetrajKalemi[], onceki?: Hakedis): { satirlar: HakedisSatiri[]; silinen: string[] } {
  const silinen: string[] = [];
  const satirlar = kalemler.filter((k) => k.id in s.fiyatlar).map((k): HakedisSatiri => {
    const metraj = kalemToplami(k.satirlar).net, i = h.ilerleme[k.id] ?? { tip: "yuzde", deger: 0 }, fiyat = s.fiyatlar[k.id]!;
    const miktar = yuvarla(i.tip === "yuzde" ? yuzde(metraj, i.deger) : i.deger, k.birim === "adet" ? 0 : 2);
    return { kalemId: k.id, pozNo: k.pozNo, tanim: k.tanim, birim: k.birim, metraj, miktar, fiyat, tutar: yuvarla(new Decimal(miktar).times(fiyat)) };
  });
  // Ödenmiş iş kalemi metrajdan silinse de kümülatiften düşmez.
  for (const o of onceki?.donuk?.satirlar ?? []) if (!satirlar.some((x) => x.kalemId === o.kalemId) && o.miktar) { satirlar.push(o); silinen.push(o.tanim); }
  return { satirlar, silinen };
}

export function hakedisHesapla(h: Hakedis, s: Sozlesme, kalemler: MetrajKalemi[], onceki?: Hakedis): HakedisHesabi {
  const c = h.donuk ? { satirlar: h.donuk.satirlar, silinen: [] } : canliSatirlar(h, s, kalemler, onceki);
  const oranlar = h.donuk?.oranlar ?? s.oranlar;
  const eski = new Map((onceki?.donuk?.satirlar ?? []).map((x) => [x.kalemId, x.miktar]));
  const satirlar = c.satirlar.map((x) => { const o = eski.get(x.kalemId) ?? 0; return { ...x, onceki: o, bu: yuvarla(new Decimal(x.miktar).minus(o)) }; });
  const imalat = topla(satirlar.map((x) => x.tutar)), kumulatif = topla([imalat, h.fiyatFarki]);
  const oncekiToplam = h.donuk?.oncekiToplam ?? (onceki?.donuk ? topla([...onceki.donuk.satirlar.map((x) => x.tutar), onceki.fiyatFarki]) : 0);
  const bu = topla([kumulatif, -oncekiToplam]);
  const kdv = yuzde(bu, oranlar.kdv), tevkifat = yuzde(kdv, oranlar.tevkifat, 10), stopaj = yuzde(bu, oranlar.stopaj), teminat = yuzde(bu, oranlar.teminat), damga = yuzde(bu, oranlar.damga, 1000);
  const diger = topla(h.kesintiler.map((k) => k.tutar)), kesintiToplam = topla([tevkifat, stopaj, teminat, damga, diger]), tahakkuk = topla([bu, kdv]);
  const uyarilar: string[] = [];
  if (!h.donuk) {
    for (const x of satirlar) {
      if (x.bu < 0) uyarilar.push(`${x.tanim}: kümülatif miktar önceki hakedişin altında, fark bu hakedişten düşülüyor.`);
      if (x.metraj > 0 && x.miktar > x.metraj) uyarilar.push(`${x.tanim}: yapılan miktar metrajı aşıyor.`);
      if (!x.fiyat && x.miktar) uyarilar.push(`${x.tanim}: birim fiyat sıfır.`);
    }
    for (const t of c.silinen) uyarilar.push(`${t}: metrajdan veya sözleşmeden çıkarılmış, önceki hakedişteki miktarıyla korunuyor.`);
    if (bu < 0) uyarilar.push("Bu hakedişin tutarı eksi.");
  }
  return { satirlar, imalat, fiyatFarki: h.fiyatFarki, kumulatif, onceki: oncekiToplam, bu, kdv, tahakkuk, tevkifat, stopaj, teminat, damga, diger, kesintiToplam, net: topla([tahakkuk, -kesintiToplam]), oranlar, uyarilar };
}

export function hakedisOnayla(h: Hakedis, s: Sozlesme, kalemler: MetrajKalemi[], onceki?: Hakedis): Hakedis {
  if (h.durum !== "taslak") throw new Error("Yalnızca taslak hakediş onaylanır.");
  if (onceki && !onceki.donuk) throw new Error("Önceki hakediş onaylanmadan bu hakediş onaylanamaz.");
  const x = hakedisHesapla(h, s, kalemler, onceki);
  return { ...h, durum: "onayli", donuk: { satirlar: x.satirlar.map(({ onceki: _o, bu: _b, ...r }) => r), oranlar: { ...x.oranlar }, oncekiToplam: x.onceki } };
}
