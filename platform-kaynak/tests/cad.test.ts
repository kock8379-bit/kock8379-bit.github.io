import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { LibreDwg, type LibreDwgEx } from "@mlightcad/libredwg-web";
import { METRE, addanOlcu, birimTahmin, duvarOlc, kalemToplami, katmanOner, metrajCikar, olc, parcala, varsayilanAyar, type Ayar, type CadCizim } from "@santiye/core";
import { dxfOku } from "@santiye/files";
import { dwgOku } from "@santiye/dwg-okuyucu";

const ab = (yol: string) => { const b = readFileSync(yol); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const ORNEK = new URL("./ornekler/", import.meta.url).pathname;
let kutuphane: LibreDwgEx;
beforeAll(async () => { kutuphane = await LibreDwg.create(); });

function calis(c: CadCizim, degistir?: (a: Ayar) => void) {
  const { nesneler } = olc(c), b = birimTahmin(c, nesneler), a = varsayilanAyar(c, nesneler, METRE[b.oneri]);
  degistir?.(a);
  const s = metrajCikar(c, nesneler, a);
  return { b, a, s, net: (id: string) => kalemToplami(s.kalemler.find((k) => k.id === id)?.satirlar ?? []) };
}

describe.each(["dxf", "dwg"])("elle hesaplanmış kat planı (%s)", (uzanti) => {
  const r = () => { const v = ab(`${ORNEK}kat-plani.${uzanti}`); return calis(uzanti === "dxf" ? dxfOku(v) : dwgOku(kutuphane, v)); };
  it("yanlış yazılmış birimi yakalar", () => { const { b } = r(); expect(b.dosyadaki).toBe("mm"); expect(b.oneri).toBe("cm"); expect(b.kesin).toBe(true); });
  // Eksen: (10,00+9,60+8,00+7,60) = 35,20 m; × 2,80 = 98,56. Minha: 2,10 + 3×2,10 + 0,36 = 8,76
  it("20'lik dış duvar", () => expect(r().net("DUVAR_20:duvar")).toEqual({ ilave: 98.56, minha: 8.76, net: 89.8 }));
  // (7,60 + 4,70) × 2,80 = 34,44; kapıda kesik çizgi geri eklenir. Minha: 2 × 0,90 × 2,10 = 3,78
  it("10'luk bölme duvar, kapıda kesik", () => expect(r().net("DUVAR_10:duvar")).toEqual({ ilave: 34.44, minha: 3.78, net: 30.66 }));
  it("kolon betonu ve kalıbı, tarama ikinci kez sayılmaz", () => { const x = r(); expect(x.net("KOLON:beton").net).toBe(2.02); expect(x.net("KOLON:kalip").net).toBe(20.16); });
  it("mahal alanları adlarıyla", () => { const k = r().s.kalemler.find((x) => x.id === "MAHAL_ALAN:alan")!;
    expect(k.satirlar.map((x) => [x.mahal, x.en, x.boy])).toEqual([["SALON", 4.8, 7.6], ["YATAK ODASI", 3.8, 4.7], ["MUTFAK", 3.7, 4.7]]); expect(kalemToplami(k.satirlar).net).toBe(71.73); });
  it("seramik taraması", () => { const x = r(); expect(x.net("SERAMIK:alan").net).toBe(17.39); expect(x.s.kalemler.find((k) => k.id === "SERAMIK:alan")!.satirlar[0]!.mahal).toBe("MUTFAK"); });
  it("blok adetleri", () => { const x = r(); expect(x.net("PRIZ:adet:PRIZ").net).toBe(9); expect(x.net("ARMATUR:adet:ARMATUR").net).toBe(3); expect(x.net("KAPI:adet:KAPI_90x210").net).toBe(2); });
  it("üst üste kopya tek sayılır", () => { const x = r(); expect(x.net("KABLO_TAVASI:boy").net).toBe(8.5); expect(x.s.uyarilar.some((u) => u.katman === "KABLO_TAVASI")).toBe(true); });
  it("donmuş katman ve ölçü katmanı alınmaz", () => { const x = r(); expect(x.a.katmanlar.find((k) => k.ad === "ESKI_DUVAR")!.dahil).toBe(false); expect(x.a.katmanlar.find((k) => k.ad === "OLCU")!.dahil).toBe(false); });
  it("Türkçe harfler bozulmaz", () => { const v = ab(`${ORNEK}kat-plani.${uzanti}`), c = uzanti === "dxf" ? dxfOku(v) : dwgOku(kutuphane, v); expect(c.nesneler.some((n) => n.t === "yazi" && n.metin === "ŞÖMİNE ÖĞÜN ıç")).toBe(true); });
});

it("minha sınırı altındaki boşluk düşülmez", () => {
  const x = calis(dxfOku(ab(`${ORNEK}kat-plani.dxf`)), (a) => { a.minhaSiniri = 0.5; });
  expect(x.net("DUVAR_20:duvar").minha).toBe(8.4);
});
it("sıva iki yüzü de alır", () => {
  const x = calis(dxfOku(ab(`${ORNEK}kat-plani.dxf`)), (a) => { a.katmanlar.find((k) => k.ad === "DUVAR_10")!.siva = true; });
  expect(x.net("DUVAR_10:siva").net).toBe(61.32);
});

it("yarım DWG sessizce boş dönmez", () => { const v = ab(`${ORNEK}kat-plani.dwg`).slice(0, 3000); expect(() => dwgOku(kutuphane, v)).toThrow(/okunamadı|açılamadı/); });

describe("kurallar", () => {
  it.each([["DUVAR_20", "duvar"], ["A-WALL", "duvar"], ["KAPI_YAZI", "yok"], ["TAKSIM", "yok"], ["Ölçülendirme", "yok"], ["PİS SU", "uzunluk"], ["KOLONLAR", "kolon"], ["DÖŞEME", "hacim"], ["Pencere", "bosluk"], ["ASMATAVAN", "alan"]])("%s → %s", (ad, y) => expect(katmanOner(ad).yontem).toBe(y));
  it.each([["KAPI_90x210", 0.9, 2.1], ["P1 120/140", 1.2, 1.4], ["K 0.90x2.10", 0.9, 2.1], ["D900x2100", 0.9, 2.1]])("%s ölçüsü", (ad, en, y) => expect(addanOlcu(ad)).toEqual({ en, yukseklik: y }));
  it("dönük duvarda da eksen boyu", () => {
    const t = 0.6, d = (x: number, y: number): [number, number] => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
    expect(duvarOlc(parcala([[d(0, 0), d(5, 0)], [d(0, 0.2), d(5, 0.2)]])).kalinliklar).toEqual([{ kalinlik: 0.2, boy: expect.closeTo(5, 6) }]);
  });
});

// LibreDWG'nin kendi test çizimleri: aynı çizimin DWG ve DXF hali aynı ölçüleri vermeli.
const LR = process.env.LIBREDWG_ORNEK;
describe.skipIf(!LR || !existsSync(LR))("DWG ile DXF aynı sonucu verir", () => {
  it.each(["example_2000", "example_2004", "example_2007", "example_2010", "example_2013", "example_2018", "sample_2000", "sample_2018"])("%s", (ad) => {
    const ozet = (c: CadCizim) => { const m: Record<string, number[]> = {}; for (const n of olc(c).nesneler) { if (n.tur === "yazi" || /^defpoints$/i.test(n.katman)) continue; const k = (m[`${n.katman}/${n.tur}`] ??= [0, 0, 0]); k[0]!++; k[1]! += n.uzunluk; k[2]! += n.alan; } return m; };
    const x = ozet(dwgOku(kutuphane, ab(`${LR}/${ad}.dwg`))), y = ozet(dxfOku(ab(`${LR}/${ad}.dxf`)));
    expect(Object.keys(x).sort()).toEqual(Object.keys(y).sort());
    for (const k in x) x[k]!.forEach((v, i) => expect(Math.abs(v - y[k]![i]!), `${k}[${i}] ${v} ${y[k]![i]}`).toBeLessThan(1e-3 * (Math.abs(v) + 1)));
  });
});
