/** Programı denemek için uydurma veri. Poz numaraları ve fiyatlar gerçek değildir. */
import { ayGunleri, hakedisOnayla, yerelTarih, type Hakedis, type MetrajSatiri, type Sozlesme } from "@santiye/core";
import { bosVeri, type SantiyeKalemi, type Veri } from "./index.ts";

export function ornekVeri(bugun = yerelTarih()): Veri {
  const S = "ornek", v = bosVeri();
  const r = (id: string, aciklama: string, adet: number, en: number | null, boy: number | null, yukseklik: number | null, tur: MetrajSatiri["tur"] = "ilave"): MetrajSatiri => ({ id, aciklama, tur, adet, en, boy, yukseklik, kaynak: "elle" });
  const k = (id: string, pozNo: string, tanim: string, birim: SantiyeKalemi["birim"], disiplin: SantiyeKalemi["disiplin"], satirlar: MetrajSatiri[]): SantiyeKalemi => ({ id: `${S}/${id}`, santiyeId: S, pozNo, tanim, birim, disiplin, satirlar });
  v.kalemler = [
    k("beton", "ÖRN-01", "C30/37 hazır beton", "m³", "kaba", [r("1", "Kolonlar 30×60", 48, 0.3, 0.6, 2.8), r("2", "Döşeme, 3 kat", 3, 12, 18, 0.15)]),
    k("kalip", "ÖRN-02", "Düz yüzeyli kalıp", "m²", "kaba", [r("3", "Kolon çevresi", 48, null, 1.8, 2.8), r("4", "Döşeme altı", 3, 12, 18, null)]),
    k("duvar", "ÖRN-03", "20 cm gazbeton duvar", "m²", "kaba", [r("5", "Dış duvar, 3 kat", 3, null, 60, 2.8), r("6", "Pencere boşluğu", 24, 1.5, null, 1.4, "minha"), r("7", "Kapı boşluğu", 3, 1, null, 2.1, "minha")]),
    k("siva", "ÖRN-04", "Alçı sıva", "m²", "ince", [r("8", "İç yüzeyler", 3, null, 310, 2.8)]),
    k("seramik", "ÖRN-05", "Yer seramiği", "m²", "ince", [r("9", "Islak hacimler", 6, 2.4, 3.1, null)]),
    k("priz", "ÖRN-06", "Priz sortisi", "adet", "elektrik", [r("10", "Daire prizleri", 108, null, null, null)]),
  ];
  const fiyat = [4200, 950, 880, 310, 760, 640];
  v.pozlar = v.kalemler.map((x, i) => ({ id: `p${i}`, pozNo: x.pozNo, tanim: x.tanim, birim: x.birim, disiplin: x.disiplin, fiyat: fiyat[i]! }));
  v.santiyeler = [{ id: S, ad: "Örnek Konut, A Blok", isveren: "Örnek İşveren", il: "İstanbul", baslangic: "", bitis: "", ornek: true }];
  v.etkin = S;
  const oranlar = { kdv: 20, tevkifat: 0, stopaj: 5, teminat: 5, damga: 0 };
  const isv: Sozlesme = { id: "s1", santiyeId: S, taraf: "Örnek İşveren", tur: "isveren", konu: "Kaba ve ince inşaat", oranlar, fiyatlar: Object.fromEntries(v.kalemler.map((x, i) => [x.id, fiyat[i]!])) };
  const tas: Sozlesme = { id: "s2", santiyeId: S, taraf: "Örnek Duvar Ekibi", tur: "taseron", konu: "Duvar ve sıva işçiliği", oranlar: { ...oranlar, stopaj: 0, teminat: 10 }, fiyatlar: { [`${S}/duvar`]: 260, [`${S}/siva`]: 140 } };
  v.sozlesmeler = [isv, tas];
  const il = (x: Record<string, number>): Hakedis["ilerleme"] => Object.fromEntries(Object.entries(x).map(([a, d]) => [`${S}/${a}`, { tip: "yuzde", deger: d }]));
  const ortak = { fiyatFarki: 0, kesintiler: [] };
  const h1 = hakedisOnayla({ ...ortak, id: "h1", sozlesmeId: "s1", no: 1, tarih: bugun, durum: "taslak", ilerleme: il({ beton: 60, kalip: 60, duvar: 20 }) }, isv, v.kalemler);
  const h2: Hakedis = { ...ortak, id: "h2", sozlesmeId: "s1", no: 2, tarih: bugun, durum: "taslak", ilerleme: il({ beton: 100, kalip: 100, duvar: 65, siva: 15, priz: 30 }) };
  const t1: Hakedis = { ...ortak, id: "h3", sozlesmeId: "s2", no: 1, tarih: bugun, durum: "taslak", ilerleme: il({ duvar: 65, siva: 15 }), kesintiler: [{ id: "k1", ad: "Malzeme zayiatı", tutar: 3500 }] };
  v.hakedisler = [{ ...h1, durum: "odendi" }, h2, t1];
  v.personel = ([["Usta 1", "Duvar ustası", "Duvar", 2800], ["Usta 2", "Sıva ustası", "Sıva", 2700], ["Kalfa 1", "Kalıpçı", "Kaba", 2600], ["Düz işçi 1", "Düz işçi", "Kaba", 1900]] as const).map(([ad, gorev, ekip, yevmiye], i) => ({ id: `w${i}`, santiyeId: S, ad, gorev, ekip, yevmiye, aktif: true }));
  // Ayın başındaysak grafik ve liste boş kalmasın diye bugünü de doldur.
  for (const tarih of ayGunleri(bugun.slice(0, 7)).filter((t) => t <= bugun)) v.personel.forEach((p, i) => {
    const pazar = new Date(`${tarih}T12:00`).getDay() === 0, g = +tarih.slice(8);
    if (!pazar) v.puantaj[`${p.id}|${tarih}`] = { personelId: p.id, tarih, gun: (g + i) % 9 === 0 ? 0 : (g + i) % 7 === 0 ? 0.5 : 1, mesai: (g + i) % 5 === 0 ? 2 : 0, yevmiye: p.yevmiye };
  });
  v.avanslar = [{ id: "a1", personelId: "w0", tarih: bugun, tutar: 1000 }];
  return v;
}
