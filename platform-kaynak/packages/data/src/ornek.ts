/**
 * Örnek şantiye: gerçek bir idari binanın adı ve yeri gizlenmiş verisi.
 * - Beton, kalıp, donatı ve duvar miktarları ile bütün birim fiyatlar keşif dosyasından ("excel").
 * - Döşeme alanları mimari çizimde kapalı alanı bulunan mahallerden ("cad").
 * - Dosyada olmayanlar bu ölçülerden hesaplanan tahminlerdir ve açıklamasında "tahmini" yazar.
 * Kişiler, firmalar, tarihler, taşeron fiyatları, ilerleme, depo ve kasa hareketleri uydurmadır.
 */
import { hakedisOnayla, yerelTarih, type Hakedis, type MetrajSatiri, type Oranlar, type Sozlesme } from "@santiye/core";
import { bosVeri, type SantiyeKalemi, type Veri } from "./index.ts";

type Olcu = number | null;
type Satir = [kaynak: MetrajSatiri["kaynak"], aciklama: string, adet: Olcu, en?: Olcu, boy?: Olcu, yukseklik?: Olcu, tur?: MetrajSatiri["tur"]];
const x = (aciklama: string, miktar: number): Satir => ["excel", aciklama, miktar];
const c = (aciklama: string, miktar: number): Satir => ["cad", `${aciklama}, çizimden`, miktar];
const t = (aciklama: string, adet: Olcu, en: Olcu = null, boy: Olcu = null, yukseklik: Olcu = null): Satir => ["elle", `${aciklama} (tahmini)`, adet, en, boy, yukseklik];
const B = "Bodrum kat", Z = "Zemin kat", K1 = "1. kat", K2 = "2. kat", KAPALI = "kapalı alanı çizilmemiş mahaller";

/** id, poz no, tanım, birim, disiplin, birim fiyat, satırlar */
const KALEMLER: [string, string, string, SantiyeKalemi["birim"], SantiyeKalemi["disiplin"], number, Satir[]][] = [
  ["beton", "15.150.1007", "C35/45 hazır beton", "m³", "kaba", 3836.84, [x("Radye temel", 1445.52), x("Zemin kat döşemesine kadar", 649.7), x("1. kat döşemesine kadar", 434.41), x("2. kat döşemesine kadar", 496.54), x("Çatı döşemesine kadar", 356.11), x("Çatı ve asansör kulesi", 28.99), x("Merdivenler", 37.4)]],
  ["kalip", "15.180.1003", "Plywood düz yüzeyli kalıp", "m²", "kaba", 1028.32, [x("Radye temel", 1666.71), x("Zemin kat döşemesine kadar", 3514.83), x("1. kat döşemesine kadar", 2252.74), x("2. kat döşemesine kadar", 2517.88), x("Çatı döşemesine kadar", 1825.4), x("Çatı ve asansör kulesi", 144.72), x("Merdivenler", 237.58)]],
  ["donati", "15.160.1004", "Ø14-Ø28 nervürlü demir", "ton", "kaba", 44681.18, [x("Bina ve çevre yapıları", 390.409)]],
  ["donati-ince", "15.160.1003", "Ø8-Ø12 nervürlü demir", "ton", "kaba", 46482.43, [x("Bina ve çevre yapıları", 208.867)]],
  ["hasir", "15.160.1002", "Çelik hasır", "ton", "kaba", 43987.5, [x("Zemine oturan döşemeler", 6.597)]],
  ["grobeton", "15.150.1002", "C12/15 grobeton", "m³", "kaba", 3089.42, [x("Temel altı ve koruma betonu", 354.91)]],
  ["hasirli", "15.150.1003", "C16/20 hasırlı beton", "m³", "kaba", 3274.34, [x("Zemine oturan döşemeler", 290.7)]],
  ["kazi", "15.120.1101", "Makine ile temel kazısı", "m³", "kaba", 71.85, [t("Bodrum alanı, %20 çalışma payı, 3,90 m derinlik", 1, 1.2, 1290.8, 3.9)]],
  ["dolgu", "43.610.1022", "Stabilize dolgu", "m³", "kaba", 555.74, [t("Temel çevresi, 1,00 m genişlik", 1, 1, 154, 3.5)]],
  ["temel-yalitim", "15.255.1006", "Temel ve perde su yalıtımı", "m²", "kaba", 726.89, [x("Radye, 58,60 × 18,50", 1084.1), x("Radye, 43,00 × 4,90", 210.7), x("Radye, 15,00 × 12,00", 180), t("Bodrum perdesi", 1, null, 154, 4.2)]],
  ["duvar", "15.230.1004", "15 cm bims duvar", "m²", "kaba", 647.79, [x(B, 951.04), x(Z, 992.49), x(K1, 886.29), x(K2, 698.44)]],
  ["duvar10", "15.230.1002", "10 cm bims duvar", "m²", "kaba", 549.88, [x(B, 55.72), x(Z, 15), x(K2, 15.2)]],
  ["duvar19", "15.230.1006", "19 cm bims duvar", "m²", "kaba", 732.55, [x(B, 29.94), x(Z, 286.22), x(K1, 341.76), x(K2, 114.36)]],
  ["duvar25", "15.230.1007", "25 cm bims duvar", "m²", "kaba", 856.48, [x(B, 18.74), x(Z, 87.84), x(K1, 109.54), x(K2, 135.3)]],
  ["duvar30", "15.230.1008", "30 cm bims duvar", "m²", "kaba", 950.52, [x(Z, 23.2)]],
  ["cati", "15.300.1002", "Ahşap oturtma çatı", "m²", "kaba", 1566.82, [t("2. kat alanı, %18 eğim payıyla", 1, 1.02, 877.4)]],
  ["cati-ortu", "48.325.2004", "Kenetli metal çatı kaplaması", "m²", "kaba", 940.37, [t("2. kat alanı, %18 eğim payıyla", 1, 1.02, 877.4)]],
  ["siva", "15.275.1117", "İç cephe kaba sıva", "m²", "ince", 454.17, [t("10 ve 15 cm duvar, iki yüz", 2, null, 3614.18), t("19, 25 ve 30 cm duvar, iç yüz", 1, null, 1146.9)]],
  ["alci", "15.280.1011", "Saten alçı", "m²", "ince", 139.71, [t("Zemin kat oda çevresi", 1, null, 712, 3.2), t("1. kat oda çevresi", 1, null, 689, 3.2), t("2. kat oda çevresi", 1, null, 474, 3.2)]],
  ["sap", "15.250.1111", "2,5 cm şap", "m²", "ince", 449.53, [t("Bodrum, brüt alanın %86'sı", 1, 0.86, 1290.8), t("Zemin, brüt alanın %86'sı", 1, 0.86, 1248.07), t("1. kat, brüt alanın %86'sı", 1, 0.86, 988.68), t("2. kat, brüt alanın %86'sı", 1, 0.86, 848.62)]],
  ["granit60", "15.385.1028", "60×60 granit seramik", "m²", "ince", 895.66, [c(B, 318), c(Z, 71.7), c(K1, 113.1), c(K2, 87.8), t(`Üst katlar, ${KAPALI}`, 87)]],
  ["granit120", "15.385.1028/A", "60×120 granit seramik", "m²", "ince", 895.66, [c(Z, 119), c(K1, 26.2), c(K2, 112), t(`Zemin kat, ${KAPALI}`, 200), t(`1. kat, ${KAPALI}`, 142), t(`2. kat, ${KAPALI}`, 63)]],
  ["laminat", "15.490.1003", "Laminat parke", "m²", "ince", 663.06, [c(Z, 389), c(K1, 421), c(K2, 218.3), t(`Zemin kat, ${KAPALI}`, 90), t(`1. kat, ${KAPALI}`, 120), t(`2. kat, ${KAPALI}`, 150)]],
  ["terrazo", "15.400.1013", "Terrazo karo", "m²", "ince", 1744.75, [c(B, 532.3), c("Üst katlar", 20.9), t(`Bodrum, ${KAPALI}`, 223)]],
  ["seramik", "15.380.1056", "30×60 duvar seramiği", "m²", "ince", 833.54, [t("Islak hacim çevresi", 1, null, 282, 2.7)]],
  ["tavan-metal", "15.535.1026", "60×60 metal asma tavan", "m²", "ince", 1314.48, [t("Ofis ve hollerin %65'i", 1, 0.65, 2408)]],
  ["tavan-alci", "15.530.1907", "Alçı levha asma tavan", "m²", "ince", 1257.77, [t("Ofis ve hollerin %35'i", 1, 0.35, 2408)]],
  ["boya", "15.540.1530", "Silikonlu iç cephe boyası", "m²", "ince", 228.13, [t("Saten alçılı duvarlar", 1, null, 1875, 3.2)]],
  ["boya-plastik", "15.540.1522", "Plastik iç cephe boyası", "m²", "ince", 215.04, [t("Bodrum oda çevresi", 1, null, 643, 3.8)]],
  ["mantolama", "15.341.3004", "10 cm taşyünü ısı yalıtımı", "m²", "ince", 1509.2, [t("Cephe çevresi 155 m, üç kat", 3, null, 155, 4.2), ["elle", "Pencereler (tahmini)", 80, 1.6, null, 2.2, "minha"]]],
  ["cephe", "KTB.51.2004", "Fibercement cephe kaplaması", "m²", "ince", 3133.13, [t("Cephenin dörtte biri", 1, 0.25, 1671.4)]],
  ["kompozit", "77.105.1001", "Ahşap desenli kompozit cephe", "m²", "ince", 3817.27, [t("Cephenin onda biri", 1, 0.1, 1671.4)]],
  ["cam", "15.470.1424", "Isı ve güneş kontrollü çift cam", "m²", "ince", 2324.06, [t("Pencere", 80, 1.6, null, 2.2), t("Giydirme cephe", 32, 1.5, null, 4.2)]],
  ["kapi", "15.510.1103", "Laminat iç kapı", "m²", "ince", 3234.68, [t("Kapı 100/220", 65, 1, null, 2.2)]],
  ["yangin-kapi", "77.170.1009", "Yangın kapısı, 120 dakika", "adet", "ince", 26767.95, [t("Merdiven ve teknik hacimler", 16)]],
  ["priz", "35.160.3401", "Güvenlik hatlı priz sortisi", "adet", "elektrik", 3498.41, [t("Çizimdeki 115 masa, masa başına 3", 345), t("Koridor ve salonlar", 60)]],
  ["aydinlatma", "35.160.3201", "Güvenlik hatlı aydınlatma sortisi", "adet", "elektrik", 2804.16, [t("10 m²'ye 1 sorti", 376)]],
  ["armatur", "35.170.1106", "60×60 LED armatür", "adet", "elektrik", 2441.51, [t("Metal asma tavanda 6 m²'ye 1", 260)]],
  ["data", "35.505.6200", "Cat6 veri prizi", "adet", "elektrik", 504.85, [t("Masa başına 2", 230)]],
  ["dedektor", "35.410.2030", "Adresli duman dedektörü", "adet", "elektrik", 2367.04, [t("25 m²'ye 1", 150)]],
  ["asansor", "35.710.1153", "4 duraklı asansör", "adet", "elektrik", 1262516.45, [t("İnsan ve servis asansörü", 3)]],
  ["pis-su", "25.305.6303", "Ø110 sessiz pis su borusu", "m", "mekanik", 330.06, [t("Kolon ve yatay hatlar", 320)]],
  ["temiz-su", "25.305.2102", "PP temiz su borusu 3/4\"", "m", "mekanik", 113.94, [t("Islak hacimler", 900)]],
  ["ic-unite", "25.490.2204", "Kaset tipi klima iç ünitesi", "adet", "mekanik", 43525.61, [t("Ofis ve salonlar", 62)]],
  ["dis-unite", "25.490.1105", "44 kW klima dış ünitesi", "adet", "mekanik", 433154.35, [t("Çatı", 6)]],
  ["hava-kanali", "25.470.1101", "Galvaniz hava kanalı", "m²", "mekanik", 1449.38, [t("Dört katın ana hatları", 900)]],
  ["sprink", "25.705.1103", "Sarkık yangın sprinkleri", "adet", "mekanik", 379.38, [t("12 m²'ye 1", 314)]],
  ["yangin-dolap", "25.700.1203", "Yangın dolabı, 30 m hortum", "adet", "mekanik", 11618.75, [t("Kat başına 3", 12)]],
];

/** Taslak ve onaylı hakedişlerdeki ilerleme, yüzde. */
const ISVEREN: Record<string, number>[] = [
  { kazi: 100, grobeton: 80, "temel-yalitim": 65, beton: 42, kalip: 14, donati: 30, "donati-ince": 24, hasir: 40 },
  { kazi: 100, dolgu: 70, grobeton: 90, "temel-yalitim": 90, beton: 73, kalip: 61, donati: 63, "donati-ince": 60, hasir: 100, hasirli: 80 },
  { kazi: 100, dolgu: 100, grobeton: 100, "temel-yalitim": 100, beton: 98, kalip: 97, donati: 93, "donati-ince": 94, hasir: 100, hasirli: 100, duvar: 25, duvar19: 30, duvar25: 30 },
  { kazi: 100, dolgu: 100, grobeton: 100, "temel-yalitim": 100, beton: 99, kalip: 98, donati: 95, "donati-ince": 96, hasir: 100, hasirli: 100, duvar: 70, duvar10: 60, duvar19: 75, duvar25: 75, duvar30: 100, siva: 28, alci: 8, cati: 40, priz: 15, aydinlatma: 15, "pis-su": 45, "temiz-su": 30, "hava-kanali": 10 },
];

export function ornekVeri(bugun = yerelTarih()): Veri {
  const S = "ornek", v = bosVeri();
  const gun = (fark: number) => { const d = new Date(`${bugun}T12:00`); d.setDate(d.getDate() + fark); return yerelTarih(d); };
  let n = 0;
  v.kalemler = KALEMLER.map(([id, pozNo, tanim, birim, disiplin, , satirlar]) => ({ id: `${S}/${id}`, santiyeId: S, pozNo, tanim, birim, disiplin,
    satirlar: satirlar.map(([kaynak, aciklama, adet, en = null, boy = null, yukseklik = null, tur = "ilave"]) => ({ id: `${++n}`, aciklama, tur, adet, en, boy, yukseklik, kaynak })) }));
  v.pozlar = KALEMLER.map(([, pozNo, tanim, birim, disiplin, fiyat], i) => ({ id: `p${i}`, pozNo, tanim, birim, disiplin, fiyat }));
  v.santiyeler = [{ id: S, ad: "Örnek İdari Bina", isveren: "Örnek İşveren", il: "", baslangic: gun(-240), bitis: gun(300), ornek: true }];
  v.etkin = S;
  const oran: Oranlar = { kdv: 20, tevkifat: 4, stopaj: 5, teminat: 0, damga: 9.48 }, tasOran: Oranlar = { kdv: 20, tevkifat: 0, stopaj: 0, teminat: 10, damga: 0 };
  const fiyatla = (f: Record<string, number>) => Object.fromEntries(Object.entries(f).map(([a, d]) => [`${S}/${a}`, d]));
  const sz = (id: string, taraf: string, tur: Sozlesme["tur"], konu: string, oranlar: Oranlar, f: Record<string, number>): Sozlesme => ({ id, santiyeId: S, taraf, tur, konu, oranlar, fiyatlar: fiyatla(f) });
  const isv = sz("s1", "Örnek İşveren", "isveren", "İdari bina yapım işi", oran, Object.fromEntries(KALEMLER.map((k) => [k[0], k[5]])));
  const duvarci = sz("s2", "Örnek Duvar Ekibi", "taseron", "Duvar ve sıva işçiliği", tasOran, { duvar: 260, duvar10: 230, duvar19: 290, duvar25: 330, duvar30: 360, siva: 210, alci: 75 });
  const kalipci = sz("s3", "Örnek Kalıp Demir Ekibi", "taseron", "Kalıp, demir ve beton işçiliği", tasOran, { beton: 190, kalip: 430, donati: 9500, "donati-ince": 10500 });
  const elektrikci = sz("s4", "Örnek Elektrik", "taseron", "Elektrik işçiliği", tasOran, { priz: 620, aydinlatma: 560, armatur: 340, data: 180, dedektor: 310 });
  v.sozlesmeler = [isv, duvarci, kalipci, elektrikci];
  const hak = (id: string, sozlesmeId: string, no: number, fark: number, il: Record<string, number>, kesintiler: Hakedis["kesintiler"] = []): Hakedis => ({ id, sozlesmeId, no, tarih: gun(fark), durum: "taslak", fiyatFarki: 0, kesintiler, ilerleme: Object.fromEntries(Object.entries(il).map(([a, deger]) => [`${S}/${a}`, { tip: "yuzde", deger }])) });
  const h1 = hakedisOnayla(hak("h1", "s1", 1, -150, ISVEREN[0]!), isv, v.kalemler), h2 = hakedisOnayla(hak("h2", "s1", 2, -90, ISVEREN[1]!), isv, v.kalemler, h1), h4 = hakedisOnayla(hak("h4", "s1", 3, -30, ISVEREN[2]!), isv, v.kalemler, h2);
  const h6 = hakedisOnayla(hak("h6", "s3", 1, -85, { beton: 73, kalip: 61, donati: 63, "donati-ince": 60 }), kalipci, v.kalemler);
  v.hakedisler = [{ ...h1, durum: "odendi" }, { ...h2, durum: "odendi" }, h4, hak("h5", "s1", 4, 0, ISVEREN[3]!),
    hak("h3", "s2", 1, 0, { duvar: 70, duvar10: 60, duvar19: 75, duvar25: 75, duvar30: 100, siva: 28, alci: 8 }, [{ id: "k1", ad: "Malzeme zayiatı", tutar: 3500 }]),
    { ...h6, durum: "odendi" }, hak("h7", "s3", 2, 0, { beton: 99, kalip: 98, donati: 95, "donati-ince": 96 })];
  v.personel = ([["Usta 1", "Duvar ustası", "Duvar", 2800], ["Usta 2", "Sıva ustası", "Sıva", 2700], ["Usta 3", "Duvar ustası", "Duvar", 2800], ["Kalfa 1", "Kalıpçı", "Kaba", 2600], ["Kalfa 2", "Demirci", "Kaba", 2650], ["Usta 4", "Elektrikçi", "Elektrik", 2900], ["Usta 5", "Tesisatçı", "Mekanik", 2900], ["Operatör 1", "Kule vinç operatörü", "Genel", 3200],
    ["Düz işçi 1", "Düz işçi", "Kaba", 1900], ["Düz işçi 2", "Düz işçi", "Duvar", 1900], ["Düz işçi 3", "Düz işçi", "Sıva", 1900], ["Formen 1", "Saha formeni", "Genel", 3400]] as const).map(([ad, gorev, ekip, yevmiye], i) => ({ id: `w${i}`, santiyeId: S, ad, gorev, ekip, yevmiye, aktif: true }));
  // Ayın başında da grafik dolu olsun diye son 31 gün.
  for (const tarih of Array.from({ length: 31 }, (_, i) => gun(i - 30))) v.personel.forEach((p, i) => {
    const pazar = new Date(`${tarih}T12:00`).getDay() === 0, g = +tarih.slice(8);
    if (!pazar) v.puantaj[`${p.id}|${tarih}`] = { personelId: p.id, tarih, gun: (g + i) % 9 === 0 ? 0 : (g + i) % 7 === 0 ? 0.5 : 1, mesai: (g + i) % 5 === 0 ? 2 : 0, yevmiye: p.yevmiye };
  });
  v.avanslar = [{ id: "a1", personelId: "w0", tarih: bugun, tutar: 1000 }];
  v.cezalar = [{ id: "cz1", sozlesmeId: "s2", tarih: bugun, ad: "Baretsiz çalışma", tutar: 1500 }];
  v.cariler = [{ id: "c1", ad: "Örnek Yapı Market", tur: "tedarikci", telefon: "" }, { id: "c2", ad: "Örnek Hazır Beton", tur: "tedarikci", telefon: "" }, { id: "c3", ad: "Örnek Demir Çelik", tur: "tedarikci", telefon: "" }];
  v.malzemeler = [{ id: "m1", santiyeId: S, ad: "Bims blok 15 cm", birim: "m³", kritik: 15 }, { id: "m2", santiyeId: S, ad: "Saten alçı", birim: "torba", kritik: 50 }, { id: "m3", santiyeId: S, ad: "Nervürlü demir", birim: "ton", kritik: 10 }, { id: "m4", santiyeId: S, ad: "Çimento", birim: "torba", kritik: 150 }];
  // Giren ve çıkan bims ile demir, hakedişteki ilerlemeyle uyumlu: 3.528 m² × %70 × 0,15 m = 370 m³.
  v.stok = ([["st0", "m1", -28, "giris", 270, "ÖRN-000", ""], ["st1", "m1", -6, "giris", 120, "ÖRN-001", "", "t1"], ["st2", "m1", -1, "cikis", 372.5, "", "Bodrum, zemin ve 1. kat duvarları"], ["st3", "m2", -4, "giris", 120, "ÖRN-002", ""], ["st4", "m2", 0, "cikis", 80, "", "Bodrum kat odaları"],
    ["st5", "m3", -95, "giris", 380, "ÖRN-003", ""], ["st6", "m3", -45, "giris", 205, "ÖRN-004", ""], ["st7", "m3", -12, "cikis", 571.4, "", "Temelden çatı döşemesine"], ["st8", "m4", -10, "giris", 900, "ÖRN-005", ""], ["st9", "m4", -2, "cikis", 640, "", "Duvar harcı ve kaba sıva"]] as const).map(([id, malzemeId, fark, tur, miktar, irsaliyeNo, aciklama, talepId]) => ({ id, malzemeId, tarih: gun(fark), tur, miktar, irsaliyeNo, aciklama, ...(talepId ? { talepId } : {}) }));
  v.talepler = [{ id: "t1", santiyeId: S, no: 1, tarih: gun(-9), malzemeId: "m1", miktar: 170, gerekli: "", aciklama: "1. ve 2. kat duvarları", teklifler: [{ id: "q1", firma: "Örnek Yapı Market", birimFiyat: 1650 }, { id: "q2", firma: "Örnek Blok", birimFiyat: 1720 }], secilen: "q1", iptal: false },
    { id: "t2", santiyeId: S, no: 2, tarih: bugun, malzemeId: "m2", miktar: 200, gerekli: "", aciklama: "Zemin kat saten alçısı", teklifler: [{ id: "q3", firma: "Örnek Yapı Market", birimFiyat: 185 }, { id: "q4", firma: "Örnek Alçı", birimFiyat: 179.5 }], secilen: null, iptal: false }];
  const kasa = (id: string, fark: number, tur: Veri["kasa"][number]["tur"], cariId: string | null, hesap: "nakit" | "banka", tutar: number, aciklama: string) => ({ id, santiyeId: S, tarih: gun(fark), tur, cariId, hesap, tutar, aciklama });
  v.kasa = [kasa("k5", -60, "alis", "c2", "banka", 11895000, "Hazır beton faturaları"), kasa("k6", -50, "odeme", "c2", "banka", 10000000, "Hazır beton ödemesi"), kasa("k7", -45, "alis", "c3", "banka", 19305000, "585 ton demir faturası"), kasa("k8", -40, "odeme", "c3", "banka", 17500000, "Demir ödemesi"),
    kasa("k9", -28, "alis", "c1", "banka", 445500, "Bims blok faturası, ilk parti"), kasa("k10", -20, "odeme", "c1", "banka", 445500, "Bims blok ödemesi, ilk parti"),
    kasa("k1", -6, "alis", "c1", "nakit", 198000, "Bims blok faturası"), kasa("k2", -5, "odeme", "c1", "banka", 60000, "Bims blok ön ödeme"), kasa("k3", 0, "tahsilat", null, "nakit", 25000, "Merkezden kasa avansı"), kasa("k4", 0, "gider", null, "nakit", 3250, "Yemek")];
  v.defter = [{ id: "d1", santiyeId: S, tarih: bugun, hava: "Açık", sicaklik: "12", isler: "1. kat 15 cm bims duvar örüldü. Bodrumda saten alçıya devam edildi. Çatı makasları yerine alındı.", notlar: "Bims blokların kalan 50 m³'ü bekleniyor.", fotolar: [] },
    { id: "d2", santiyeId: S, tarih: gun(-1), hava: "Parçalı bulutlu", sicaklik: "10", isler: "Zemin kat kaba sıva bitti. Elektrikçiler priz borularını döşedi.", notlar: "", fotolar: [] },
    { id: "d3", santiyeId: S, tarih: gun(-2), hava: "Yağmurlu", sicaklik: "7", isler: "Yağmur yüzünden çatıda çalışılmadı. Pis su kolonları 1. kata çıkarıldı.", notlar: "Duvar ekibi öğleden sonra iç mekâna geçti.", fotolar: [] }];
  return v;
}
