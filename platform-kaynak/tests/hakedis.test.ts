import { describe, expect, it } from "vitest";
import { hakedisHesapla, hakedisOnayla, puantajOzeti, type Hakedis, type MetrajKalemi, type Sozlesme } from "@santiye/core";
import { bosVeri, cizimdenAktar, ornekVeri, pozYapistir, santiyeSil, trSayi, veriCoz } from "@santiye/data";

const kalem = (id: string, boy: number): MetrajKalemi => ({ id, pozNo: id, tanim: id, birim: "m²", disiplin: "kaba", satirlar: [{ id: "1", aciklama: "", tur: "ilave", adet: 1, en: null, boy, yukseklik: null, kaynak: "elle" }] });
const soz: Sozlesme = { id: "s", santiyeId: "x", taraf: "", tur: "isveren", konu: "", oranlar: { kdv: 20, tevkifat: 4, stopaj: 5, teminat: 5, damga: 0 }, fiyatlar: { a: 1000 } };
const hak = (no: number, y: number, ek: Partial<Hakedis> = {}): Hakedis => ({ id: `h${no}`, sozlesmeId: "s", no, tarih: "2027-01-01", durum: "taslak", ilerleme: { a: { tip: "yuzde", deger: y } }, fiyatFarki: 0, kesintiler: [], ...ek });

describe("hakediş", () => {
  const k = [kalem("a", 1000)], h1 = hakedisOnayla(hak(1, 60), soz, k);
  it("plandaki örnek: net 408.000", () => expect(hakedisHesapla(hak(2, 100), soz, k, h1)).toMatchObject({ kumulatif: 1e6, onceki: 6e5, bu: 4e5, kdv: 8e4, stopaj: 2e4, tevkifat: 32e3, teminat: 2e4, net: 408e3 }));
  it("fiyat farkı KDV matrahına girer, önceki fiyat farkı düşülür", () => {
    const f1 = hakedisOnayla(hak(1, 60, { fiyatFarki: 1000 }), soz, k);
    expect(hakedisHesapla(hak(2, 60, { fiyatFarki: 5000 }), soz, k, f1)).toMatchObject({ bu: 4000, kdv: 800 });
  });
  it("taslak metrajla değişir, onaylı değişmez", () => {
    const yeni = [kalem("a", 1100)];
    expect(hakedisHesapla(h1, soz, yeni).kumulatif).toBe(6e5);
    expect(hakedisHesapla(hak(2, 100), soz, yeni, h1).bu).toBe(5e5);
  });
  it("oran ve fiyat değişikliği onaylıyı bozmaz", () => expect(hakedisHesapla(h1, { ...soz, fiyatlar: { a: 5 }, oranlar: { ...soz.oranlar, stopaj: 50 } }, k)).toMatchObject({ bu: 6e5, stopaj: 3e4 }));
  it("silinen kalem kümülatiften düşmez", () => { const x = hakedisHesapla(hak(2, 0), soz, [], h1); expect(x.bu).toBe(0); expect(x.uyarilar).toHaveLength(1); });
  it("adet tam sayıya yuvarlanır", () => expect(hakedisHesapla(hak(1, 30), soz, [{ ...kalem("a", 108), birim: "adet" }]).satirlar[0]!.miktar).toBe(32));
  it("sabit miktar metrajla değişmez, aşım uyarılır", () => { const x = hakedisHesapla(hak(1, 0, { ilerleme: { a: { tip: "miktar", deger: 1200 } } }), soz, k); expect(x.kumulatif).toBe(12e5); expect(x.uyarilar[0]).toMatch(/aşıyor/); });
  it("diğer kesinti netten düşer", () => expect(hakedisHesapla(hak(1, 100, { kesintiler: [{ id: "1", ad: "Ceza", tutar: 250.5 }] }), soz, k).diger).toBe(250.5));
  it("damga binde hesaplanır", () => expect(hakedisHesapla(hak(1, 100), { ...soz, oranlar: { ...soz.oranlar, damga: 9.48 } }, k).damga).toBe(9480));
  it("önceki onaylanmadan sonraki onaylanmaz", () => expect(() => hakedisOnayla(hak(2, 100), soz, k, hak(1, 50))).toThrow());
  it("onaylı yeniden onaylanmaz", () => expect(() => hakedisOnayla(h1, soz, k)).toThrow());
});

describe("puantaj", () => {
  const g = (gun: 0 | 0.5 | 1, mesai: number, yevmiye: number) => ({ personelId: "p", tarih: "2027-01-02", gun, mesai, yevmiye });
  it("yarım gün, mesai ve avans", () => expect(puantajOzeti([g(1, 2, 1500), g(0.5, 0, 1500), g(0, 0, 1500)], [{ id: "1", personelId: "p", tarih: "", tutar: 500 }], { gunlukSaat: 7.5, katsayi: 1.5 })).toEqual({ gun: 1.5, mesai: 2, gunTutari: 2250, mesaiTutari: 600, brut: 2850, avans: 500, kalan: 2350 }));
  it("zam geçmiş günü değiştirmez", () => expect(puantajOzeti([g(1, 0, 1000), g(1, 0, 1200)], [], { gunlukSaat: 7.5, katsayi: 1.5 }).brut).toBe(2200));
});

describe("veri", () => {
  it.each([["1.234,56", 1234.56], ["1234.56", 1234.56], ["1.234", 1234], ["12,5", 12.5], ["1.234,00 TL", 1234], ["", null]])("%s sayısı", (m, v) => expect(trSayi(m)).toBe(v));
  it("Excel'den poz", () => expect(pozYapistir("Poz No\tTanım\tBirim\tFiyat\nA.1\tDuvar\tm2\t1.250,50\nA.2\tBoru\tMt.\t90")).toEqual({ atlanan: 1, pozlar: [expect.objectContaining({ pozNo: "A.1", birim: "m²", fiyat: 1250.5 }), expect.objectContaining({ birim: "m", fiyat: 90 })] }));
  it("aynı çizim yinelenmez, poz no kalır", () => {
    let v = cizimdenAktar(bosVeri(), "x", "p.dwg", [{ ...kalem("a", 5), pozNo: "" }]);
    v = { ...v, kalemler: v.kalemler.map((k) => ({ ...k, pozNo: "15.1" })) };
    v = cizimdenAktar(v, "x", "p.dwg", [{ ...kalem("a", 9), pozNo: "" }]);
    expect(v.kalemler).toHaveLength(1); expect(v.kalemler[0]).toMatchObject({ pozNo: "15.1", satirlar: [{ boy: 9 }] });
  });
  it("yedek geri yüklenir, yabancı dosya reddedilir", () => { const o = ornekVeri("2027-01-15"); expect(veriCoz(JSON.stringify(o))).toEqual(o); expect(() => veriCoz("{}")).toThrow(); });
  it("şantiye silinince bağlı kayıt kalmaz", () => { const v = santiyeSil(ornekVeri("2027-01-15"), "ornek"); expect([v.kalemler, v.personel, v.avanslar, v.sozlesmeler, v.hakedisler, Object.keys(v.puantaj)].every((x) => x.length === 0)).toBe(true); expect(v.etkin).toBeNull(); });
});
