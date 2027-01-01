import { expect, test } from "vitest";
import { bagliHareketler, cariBakiye, cezaHakedisi, hakedisHesapla, hesapBakiye, kalemToplami, stokOzeti, talepDurumu, teslimAlinan, type KasaHareketi, type StokHareketi, type Talep } from "@santiye/core";
import { bosVeri, ornekVeri, santiyeSil, veriCoz } from "@santiye/data";

const st = (tur: "giris" | "cikis", miktar: number, talepId?: string): StokHareketi => ({ id: `${Math.random()}`, malzemeId: "m", tarih: "2027-01-01", tur, miktar, irsaliyeNo: "", aciklama: "", talepId });
const ks = (tur: KasaHareketi["tur"], tutar: number, hesap: KasaHareketi["hesap"] = "nakit", cariId: string | null = "c"): KasaHareketi => ({ id: `${Math.random()}`, santiyeId: "s", tarih: "2027-01-01", tur, cariId, hesap, tutar, aciklama: "" });

test("stok kalanı ondalık hatası vermez", () => expect(stokOzeti("m", [st("giris", 0.1), st("giris", 0.2), st("cikis", 0.3)])).toEqual({ giris: 0.3, cikis: 0.3, kalan: 0 }));

test("talep durumu teslimata göre ilerler", () => {
  const t: Talep = { id: "t", santiyeId: "s", no: 1, tarih: "", malzemeId: "m", miktar: 10, gerekli: "", aciklama: "", teklifler: [], secilen: null, iptal: false };
  expect(talepDurumu(t, [])).toBe("talep");
  const q = { ...t, teklifler: [{ id: "q", firma: "A", birimFiyat: 5 }] }; expect(talepDurumu(q, [])).toBe("teklif");
  const s = { ...q, secilen: "q" }; expect(talepDurumu(s, [])).toBe("siparis");
  expect(talepDurumu(s, [st("giris", 4, "t"), st("giris", 50)])).toBe("kismi");
  expect(talepDurumu(s, [st("giris", 4, "t"), st("giris", 6, "t")])).toBe("tamam");
  expect(teslimAlinan("t", [st("giris", 4, "t")])).toBe(4);
  expect(talepDurumu({ ...s, iptal: true }, [])).toBe("iptal");
});

test("cari ve kasa: fatura kasayı, gider cariyi oynatmaz", () => {
  const h = [ks("alis", 1000), ks("odeme", 400.1, "banka"), ks("satis", 50, "nakit", "d"), ks("tahsilat", 20, "nakit", "d"), ks("gider", 5.05, "nakit", null)];
  expect(cariBakiye("c", h)).toBe(-599.9); expect(cariBakiye("d", h)).toBe(30);
  expect(hesapBakiye("nakit", h)).toBe(14.95); expect(hesapBakiye("banka", h)).toBe(-400.1);
});

test("ödenen hakediş ve avans kasaya yansır, taslak yansımaz", () => {
  const v = ornekVeri("2027-01-20"), l = bagliHareketler("ornek", v.avanslar.map((a) => ({ ...a, ad: "x" })), v.sozlesmeler, v.hakedisler, v.kalemler);
  const beklenen = v.hakedisler.filter((h) => h.durum === "odendi").map((h) => { const s = v.sozlesmeler.find((x) => x.id === h.sozlesmeId)!; return [s.tur === "isveren" ? "tahsilat" : "odeme", hakedisHesapla(h, s, v.kalemler).net]; });
  expect(beklenen.length).toBeGreaterThan(1); expect(beklenen.length).toBeLessThan(v.hakedisler.length);
  expect(l.filter((x) => x.kaynak === "hakedis").map((x) => [x.tur, x.tutar])).toEqual(beklenen);
  expect(l.find((x) => x.kaynak === "puantaj")!.tutar).toBe(v.avanslar[0]!.tutar);
});

test("ceza hakedişe aynı kimlikle işlenir ve neti düşürür", () => {
  const v = ornekVeri("2027-01-20"), s = v.sozlesmeler[1]!, h = v.hakedisler.find((x) => x.sozlesmeId === s.id)!, c = { id: "ceza", sozlesmeId: s.id, tarih: "", ad: "İSG", tutar: 1250 };
  expect(cezaHakedisi(c, v.hakedisler)).toBeUndefined();
  const y = { ...h, kesintiler: [...h.kesintiler, { id: c.id, ad: c.ad, tutar: c.tutar }] };
  expect(cezaHakedisi(c, [y])?.id).toBe(h.id);
  expect(hakedisHesapla(h, s, v.kalemler).net - hakedisHesapla(y, s, v.kalemler).net).toBeCloseTo(1250, 2);
});

test("eski kayıt yeni modüllerle açılır; şantiye silinince hiçbir şey kalmaz", () => {
  const { cezalar: _a, malzemeler: _b, stok: _c, talepler: _d, cariler: _e, kasa: _f, defter: _g, ...eski } = bosVeri();
  expect(veriCoz(JSON.stringify(eski))).toEqual(bosVeri());
  const v = santiyeSil(ornekVeri("2027-01-20"), "ornek");
  for (const k of ["kalemler", "personel", "avanslar", "sozlesmeler", "hakedisler", "cezalar", "malzemeler", "stok", "talepler", "kasa", "defter"] as const) expect(v[k], k).toHaveLength(0);
});

test("örnek depoda eksi stok yok", () => { const v = ornekVeri("2027-01-20"); expect(v.malzemeler.length).toBeGreaterThan(0); for (const m of v.malzemeler) expect(stokOzeti(m.id, v.stok).kalan).toBeGreaterThanOrEqual(0); });

test("örnek şantiye kendi içinde tutarlı", () => {
  const v = ornekVeri("2027-01-20"), top = (ad: string) => v.kalemler.filter((k) => k.id.includes(ad)).reduce((a, k) => a + kalemToplami(k.satirlar).net, 0);
  // Keşif dosyasının kendi genel toplamları.
  expect(top("/beton")).toBeCloseTo(3448.67, 2); expect(top("/kalip")).toBeCloseTo(12159.86, 2); expect(top("/duvar")).toBeCloseTo(4761.08, 2);
  const satir = v.kalemler.flatMap((k) => k.satirlar); expect(new Set(satir.map((s) => s.id)).size).toBe(satir.length);
  for (const s of satir) expect(s.aciklama.includes("(tahmini)")).toBe(s.kaynak === "elle");
  for (const s of v.sozlesmeler) for (const id of Object.keys(s.fiyatlar)) expect(v.kalemler.some((k) => k.id === id)).toBe(true);
  for (const h of v.hakedisler) { const s = v.sozlesmeler.find((x) => x.id === h.sozlesmeId)!, o = v.hakedisler.find((x) => x.sozlesmeId === s.id && x.no === h.no - 1), y = hakedisHesapla(h, s, v.kalemler, o); expect(y.uyarilar).toEqual([]); expect(y.bu).toBeGreaterThan(0); for (const id of Object.keys(h.ilerleme)) expect(id in s.fiyatlar).toBe(true); }
  const bag = bagliHareketler("ornek", [], v.sozlesmeler, v.hakedisler, v.kalemler); expect(hesapBakiye("banka", [...v.kasa, ...bag] as KasaHareketi[])).toBeGreaterThan(0);
});
