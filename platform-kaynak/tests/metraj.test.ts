import { describe, expect, it } from "vitest";
import { kalemToplami, satirMiktari, type MetrajSatiri } from "@santiye/core";

const s = (x: Partial<MetrajSatiri>): MetrajSatiri => ({ id: "1", aciklama: "", tur: "ilave", adet: null, en: null, boy: null, yukseklik: null, kaynak: "elle", ...x });

describe("metraj satırı", () => {
  it("adet × en × boy × yükseklik", () => expect(satirMiktari(s({ adet: 4, en: 0.3, boy: 0.6, yukseklik: 2.8 }))).toBe(2.02));
  it("boş ölçü çarpıma girmez", () => expect(satirMiktari(s({ adet: 2, boy: 5 }))).toBe(10));
  it("sıfır gerçekten sıfırdır", () => expect(satirMiktari(s({ adet: 2, boy: 5, yukseklik: 0 }))).toBe(0));
  it("tamamen boş satır sıfırdır", () => expect(satirMiktari(s({}))).toBe(0));
  it("yarım kuruş kayan nokta hatası vermez", () => expect(satirMiktari(s({ adet: 1, boy: 1.005 }))).toBe(1.01));
  it("minha düşülür", () => expect(kalemToplami([s({ adet: 1, boy: 10, yukseklik: 2.8 }), s({ tur: "minha", adet: 2, en: 0.9, yukseklik: 2.1 })])).toEqual({ ilave: 28, minha: 3.78, net: 24.22 }));
});
