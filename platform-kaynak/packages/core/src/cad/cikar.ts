/** Ölçülmüş çizimden metraj kalemleri üretir. */
import { yuvarla, type Disiplin, type MetrajKalemi, type MetrajSatiri } from "../metraj.ts";
import { boslukKonumu, duvarOlc, parcala, type Parca } from "./duvar.ts";
import { halkaliAlan, icinde } from "./geometri.ts";
import { addanOlcu, boslukMu, katmanOner, type Yontem } from "./katman.ts";
import type { CadCizim, Nesne, Nokta } from "./tipler.ts";

export interface KatmanAyari {
  ad: string; dahil: boolean; kapali: boolean; yontem: Yontem; tanim: string; disiplin: Disiplin;
  /** metre */
  kalinlik: number | null;
  siva: boolean;
  nesne: number;
}
export interface BoslukAyari { blok: string; tur: "Kapı" | "Pencere"; adet: number; en: number | null; yukseklik: number | null; dus: boolean }
export interface Ayar {
  /** 1 çizim birimi kaç metre */
  olcek: number;
  katYuksekligi: number;
  /** Bu alandan (m²) küçük boşluk düşülmez. Poz tarifine göre ayarlanır. */
  minhaSiniri: number;
  blokIciOlc: boolean;
  katmanlar: KatmanAyari[];
  bosluklar: BoslukAyari[];
}
export interface Uyari { seviye: "hata" | "dikkat" | "bilgi"; metin: string; katman?: string }
export interface KatmanOlcumu { deger: number; birim: string }
export interface Sonuc { kalemler: MetrajKalemi[]; uyarilar: Uyari[]; olcumler: Record<string, KatmanOlcumu> }

export function varsayilanAyar(c: CadCizim, nesneler: Nesne[], olcek: number): Ayar {
  const say = new Map<string, number>(), ic = new Map<string, number>();
  for (const n of nesneler) (n.blokIci ? ic : say).set(n.katman, ((n.blokIci ? ic : say).get(n.katman) ?? 0) + 1);
  const kapali = new Map(c.katmanlar.map((k) => [k.ad, k.kapali]));
  const adlar = new Set([...c.katmanlar.map((k) => k.ad), ...say.keys()]);
  const katmanlar = [...adlar].filter((a) => say.get(a) || ic.get(a)).map((ad): KatmanAyari => {
    const o = katmanOner(ad), kap = kapali.get(ad) ?? false;
    const ayar: KatmanAyari = { ad, dahil: !kap && o.yontem !== "yok", kapali: kap, ...o, siva: false, nesne: (say.get(ad) ?? 0) + (ic.get(ad) ?? 0) };
    if (o.yontem === "duvar") {
      const d = duvarOlc(parcala(yollar(nesneler, ad, olcek, false)));
      if (d.toplamCizgi > 0 && d.eslesen < 0.4 * d.toplamCizgi) ayar.yontem = "duvarTek";
      ayar.kalinlik ??= d.kalinliklar[0]?.kalinlik ?? null;
    }
    return ayar;
  }).sort((a, b) => Number(b.dahil) - Number(a.dahil) || b.nesne - a.nesne);

  const bosluk = new Map<string, BoslukAyari>();
  for (const n of nesneler) {
    if (n.tur !== "blok" || !n.blokAd || kapali.get(n.katman)) continue;
    const tur = boslukMu(n.blokAd) ?? boslukMu(n.katman);
    if (!tur || (n.blokIci && boslukMu(n.blokIci))) continue;
    const v = bosluk.get(n.blokAd);
    if (v) { v.adet++; continue; }
    const o = addanOlcu(n.blokAd);
    bosluk.set(n.blokAd, { blok: n.blokAd, tur, adet: 1, en: o?.en ?? null, yukseklik: o?.yukseklik ?? null, dus: true });
  }
  return { olcek, katYuksekligi: 2.8, minhaSiniri: 0, blokIciOlc: false, katmanlar, bosluklar: [...bosluk.values()] };
}

const metre = (p: Nokta[], f: number): Nokta[] => p.map(([x, y]) => [x * f, y * f]);
const halka = (n: Nesne) => (n.kapali && n.noktalar.length > 2 ? [...n.noktalar, n.noktalar[0]!] : n.noktalar);

function yollar(nesneler: Nesne[], katman: string, f: number, blokIci: boolean): Nokta[][] {
  return tekil(nesneler.filter((n) => n.katman === katman && n.tur === "yol" && (blokIci || !n.blokIci)), f).tek.map((n) => metre(halka(n), f));
}

/** Aynı yerde, aynı boyda ikinci nesneyi (üst üste çizilmiş kopyayı) ayıklar. */
export function tekil(liste: Nesne[], f: number): { tek: Nesne[]; kopya: Nesne[] } {
  const gorulen = new Set<string>(), tek: Nesne[] = [], kopya: Nesne[] = [];
  const r = (v: number) => Math.round(v * f * 200);
  for (const n of liste) {
    const a = n.noktalar[0]!, b = n.noktalar[n.noktalar.length - 1]!;
    // Kutu aynı ama çapraz ters olabilir: uçları da sıradan bağımsız ekle.
    const uc = n.kapali || n.tur === "blok" ? "" : [`${r(a[0])},${r(a[1])}`, `${r(b[0])},${r(b[1])}`].sort().join("|");
    const k = [n.tur, n.blokAd ?? "", ...n.kutu.map(r), r(n.uzunluk), uc].join(";");
    if (gorulen.has(k)) kopya.push(n); else { gorulen.add(k); tek.push(n); }
  }
  return { tek, kopya };
}

/** Uçları birleşen çizgilerden kapalı alan kurar (her uçta tam iki çizgi varsa). */
export function birlestir(parcalar: Nokta[][], tol = 0.01): { halkalar: Nokta[][]; kalan: number } {
  const anahtar = (p: Nokta) => `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`;
  const uc = new Map<string, number[]>();
  parcalar.forEach((p, i) => [p[0]!, p[p.length - 1]!].forEach((q) => { const k = anahtar(q); uc.set(k, [...(uc.get(k) ?? []), i]); }));
  const kul = new Set<number>(), halkalar: Nokta[][] = [];
  let kalan = 0;
  for (let i = 0; i < parcalar.length; i++) {
    if (kul.has(i)) continue;
    const yol = [...parcalar[i]!];
    const grup = [i];
    kul.add(i);
    for (;;) {
      const son = anahtar(yol[yol.length - 1]!);
      if (grup.length > 2 && son === anahtar(yol[0]!)) { halkalar.push(yol); break; }
      const kom = uc.get(son) ?? [], sonra = kom.length === 2 ? kom.find((j) => !kul.has(j)) : undefined;
      if (sonra === undefined) { kalan += grup.length; break; }
      kul.add(sonra); grup.push(sonra);
      const p = parcalar[sonra]!;
      yol.push(...(anahtar(p[0]!) === son ? p : [...p].reverse()).slice(1));
    }
  }
  return { halkalar, kalan };
}

interface Alan { nokta: Nokta[]; alan: number; cevre: number; kutu: Nesne["kutu"] }

export function metrajCikar(c: CadCizim, nesneler: Nesne[], a: Ayar): Sonuc {
  const f = a.olcek, h = a.katYuksekligi;
  const uyarilar: Uyari[] = [], kalemler: MetrajKalemi[] = [], olcumler: Sonuc["olcumler"] = {};
  const dikkat = (metin: string, katman?: string, seviye: Uyari["seviye"] = "dikkat") => uyarilar.push({ seviye, metin, katman });
  let sira = 0;
  const satir = (s: Partial<MetrajSatiri> & { aciklama: string }): MetrajSatiri => ({
    id: `cad-${++sira}`, tur: "ilave", adet: null, en: null, boy: null, yukseklik: null, kaynak: "cad", ...s,
    ...Object.fromEntries((["en", "boy", "yukseklik"] as const).map((k) => [k, s[k] == null ? null : yuvarla(s[k]!, 3)])),
  });
  const kalem = (k: KatmanAyari, ek: string, tanim: string, birim: MetrajKalemi["birim"], satirlar: MetrajSatiri[]) => {
    if (satirlar.length) kalemler.push({ id: `${k.ad}:${ek}`, pozNo: "", tanim, birim, disiplin: k.disiplin, satirlar });
  };

  const gorunen = nesneler.filter((n) => a.blokIciOlc || !n.blokIci);
  const dahil = a.katmanlar.filter((k) => k.dahil && k.yontem !== "yok");
  const katmanNesneleri = (ad: string) => {
    const { tek, kopya } = tekil(gorunen.filter((n) => n.katman === ad), f);
    const k = kopya.filter((n) => n.tur !== "yazi");
    if (k.length) dikkat(`${k.length} nesne üst üste çizilmiş, kopyalar bir kez sayıldı.`, ad);
    return tek;
  };

  /** Katmandaki kapalı alanlar; çevre çizgisi ile taraması çakışan alan bir kez sayılır. */
  const alanlar = (ad: string, liste: Nesne[]): Alan[] => {
    const out: Alan[] = [];
    const ekle = (x: Alan) => {
      if (x.alan < 1e-4) return;
      if (out.some((y) => Math.abs(y.alan - x.alan) < 0.01 * x.alan && y.kutu.every((v, i) => Math.abs(v - x.kutu[i]!) < 0.02))) return;
      out.push(x);
    };
    const acik: Nokta[][] = [];
    let yakin = 0;
    for (const n of liste) {
      if (n.tur !== "yol" && n.tur !== "tarama") continue;
      const nokta = metre(n.noktalar, f), ku = n.kutu.map((v) => v * f) as Nesne["kutu"];
      if (n.kapali) { ekle({ nokta, alan: n.alan * f * f, cevre: n.uzunluk * f, kutu: ku }); continue; }
      if (nokta.length > 3) {
        const u = nokta[0]!, v = nokta[nokta.length - 1]!, ara = Math.hypot(u[0] - v[0], u[1] - v[1]);
        if (ara <= 0.05) {
          if (ara > 0.001) yakin++;
          const p = ara < 1e-6 ? nokta.slice(0, -1) : nokta;
          ekle({ nokta: p, alan: halkaliAlan([{ nokta: p, alan: mutlakAlan(p) }]), cevre: n.uzunluk * f + ara, kutu: ku });
          continue;
        }
      }
      if (nokta.length > 1) acik.push(nokta);
    }
    if (yakin) dikkat(`${yakin} çizgi tam kapanmamış (5 cm'den az açık), kapalı sayıldı.`, ad);
    if (acik.length) {
      const b = birlestir(acik);
      for (const p of b.halkalar) {
        const q = p.slice(0, -1), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
        ekle({ nokta: q, alan: mutlakAlan(q), cevre: cevre(p), kutu: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      }
      if (b.kalan) dikkat(`${b.kalan} çizgi kapalı alan oluşturmuyor, alana katılmadı.`, ad, "hata");
    }
    const icIce = out.filter((x, i) => out.some((y, j) => i !== j && y.alan > x.alan * 1.01 && x.nokta[0] && icinde(agirlik(x.nokta), y.nokta))).length;
    if (icIce) dikkat(`${icIce} alan başka bir alanın içinde. Boşluksa düşülmeli, şu an ikisi de sayılıyor.`, ad);
    return out;
  };

  // --- Mahaller: alanın içindeki en büyük yazı mahal adıdır.
  const yazilar = nesneler.filter((n) => n.tur === "yazi" && n.metin && /[a-zçğıöşü]{2}/i.test(n.metin) && !/^[\d.,\s]*(m2|m²|cm|mm)?$/i.test(n.metin) && !/[xX*]\s*\d/.test(n.metin))
    .map((n) => ({ p: [n.konum![0] * f, n.konum![1] * f] as Nokta, metin: n.metin!.split("\n")[0]!.trim(), boy: n.boy ?? 0 }));
  const yaziBul = (p: Nokta[]) => yazilar.filter((y) => icinde(y.p, p)).sort((x, y) => y.boy - x.boy)[0]?.metin;
  const mahaller: { ad: string; nokta: Nokta[] }[] = [];
  const mahalAlanlari = new Map<string, Alan[]>();
  for (const k of dahil.filter((x) => x.yontem === "mahal")) {
    const al = alanlar(k.ad, katmanNesneleri(k.ad));
    mahalAlanlari.set(k.ad, al);
    al.forEach((x, i) => mahaller.push({ ad: yaziBul(x.nokta) ?? `Mahal ${i + 1}`, nokta: x.nokta }));
  }
  const mahalBul = (p: Nokta[]) => mahaller.find((m) => icinde(agirlik(p), m.nokta))?.ad ?? yaziBul(p);

  // --- Duvarlar ve boşlukların hangi duvarda olduğu
  const duvarlar = dahil.filter((k) => k.yontem === "duvar" || k.yontem === "duvarTek").map((k) => {
    const liste = katmanNesneleri(k.ad).filter((n) => n.tur === "yol");
    return { k, parcalar: parcala(liste.map((n) => metre(halka(n), f))), bosluk: new Map<string, { adet: number; kesik: number }>() };
  });
  const dusulecek = a.bosluklar.filter((b) => b.dus);
  const ayarBul = new Map(a.bosluklar.map((b) => [b.blok, b]));
  const kapaliKatman = new Set(a.katmanlar.filter((k) => k.kapali).map((k) => k.ad));
  let sahipsiz = 0;
  if (duvarlar.length) for (const n of tekil(nesneler.filter((x) => x.tur === "blok" && ayarBul.has(x.blokAd!) && !kapaliKatman.has(x.katman)), f).tek) {
    const b = ayarBul.get(n.blokAd!)!;
    if (!b.dus || !b.en || !b.yukseklik) continue;
    const ku = n.kutu.map((v) => v * f) as Nesne["kutu"], ko: Nokta = [n.konum![0] * f, n.konum![1] * f];
    let iyi: { d: (typeof duvarlar)[number]; uzaklik: number; kesik: boolean } | null = null;
    for (const d of duvarlar) {
      const s = boslukKonumu(ku, ko, b.en, d.parcalar as Parca[]);
      if (s && s.uzaklik < 0.6 && (!iyi || s.uzaklik < iyi.uzaklik)) iyi = { d, ...s };
    }
    if (!iyi) { sahipsiz++; continue; }
    const v = iyi.d.bosluk.get(b.blok) ?? { adet: 0, kesik: 0 };
    v.adet++; if (iyi.kesik) v.kesik++;
    iyi.d.bosluk.set(b.blok, v);
  }
  if (sahipsiz) dikkat(`${sahipsiz} kapı/pencere bir duvara yakın değil, minhaya girmedi.`);
  const olcusuz = dusulecek.filter((b) => !b.en || !b.yukseklik);
  if (olcusuz.length && duvarlar.length) dikkat(`Ölçüsü bilinmeyen boşluk: ${olcusuz.map((b) => b.blok).join(", ")}. En ve yüksekliği girilmeden düşülmez.`, undefined, "hata");

  for (const { k, parcalar, bosluk } of duvarlar) {
    const d = duvarOlc(parcalar);
    const boylar = k.yontem === "duvar" ? d.kalinliklar.filter((x) => x.boy >= 0.1) : [{ kalinlik: k.kalinlik ?? 0, boy: d.toplamCizgi }];
    // Çizgi kapıda kesiliyorsa o boy duvara geri eklenir; yoksa boşluk iki kez düşülür (kapı üstü de kaybolur).
    let ek = 0;
    for (const [blok, v] of bosluk) ek += v.kesik * ayarBul.get(blok)!.en!;
    const satirlar = boylar.map((x) => satir({
      aciklama: x.kalinlik ? `${k.ad}, ${yuvarla(x.kalinlik * 100, 1)} cm` : k.ad, adet: 1, boy: x.boy, yukseklik: h }));
    if (ek) satirlar.push(satir({ aciklama: "Kapı/pencerede kesilen duvar boyu", adet: 1, boy: ek, yukseklik: h }));
    const kucuk: string[] = [];
    const minhalar: MetrajSatiri[] = [];
    for (const [blok, v] of bosluk) {
      const b = ayarBul.get(blok)!;
      if (b.en! * b.yukseklik! < a.minhaSiniri) { kucuk.push(blok); continue; }
      minhalar.push(satir({ aciklama: `${b.tur} boşluğu, ${blok}`, tur: "minha", adet: v.adet, en: b.en, yukseklik: b.yukseklik }));
    }
    if (kucuk.length) dikkat(`Minha sınırının altında kalan boşluk düşülmedi: ${kucuk.join(", ")}.`, k.ad, "bilgi");
    satirlar.push(...minhalar);
    const ad = k.kalinlik ? `${k.tanim} (${yuvarla(k.kalinlik * 100, 1)} cm)` : k.tanim;
    kalem(k, "duvar", ad, "m²", satirlar);
    if (k.siva) kalem({ ...k, disiplin: "ince" }, "siva", `Sıva / boya, iki yüz (${k.ad})`, "m²",
      satirlar.map((s) => ({ ...s, id: `${s.id}s`, adet: (s.adet ?? 1) * 2 })));
    olcumler[k.ad] = { deger: yuvarla(boylar.reduce((t, x) => t + x.boy, 0) + ek), birim: "m" };
    if (k.yontem === "duvar") {
      if (d.toplamCizgi && d.eslesen < 0.8 * d.toplamCizgi) dikkat(`Duvar çizgilerinin %${Math.round(100 - (100 * d.eslesen) / d.toplamCizgi)} kadarının karşı yüzü bulunamadı, metraja girmedi.`, k.ad, "hata");
      if (k.kalinlik && boylar.length > 1) dikkat(`Birden çok kalınlık bulundu: ${boylar.map((x) => `${yuvarla(x.kalinlik * 100, 1)} cm`).join(", ")}. Ayrı pozsa satırları ayır.`, k.ad);
    }
    if (!parcalar.length) dikkat("Bu katmanda ölçülecek duvar çizgisi yok.", k.ad, "hata");
  }
  if (duvarlar.length && dahil.some((k) => k.yontem === "kolon")) dikkat("Duvar çizgisi kolonun içinden geçiyorsa kolon payı duvardan düşülmedi. Çizimde kontrol et.", undefined, "bilgi");

  for (const k of dahil) {
    if (k.yontem === "duvar" || k.yontem === "duvarTek") continue;
    const liste = k.yontem === "mahal" ? [] : katmanNesneleri(k.ad);
    if (k.yontem === "mahal") {
      const al = mahalAlanlari.get(k.ad)!;
      kalem(k, "alan", k.tanim, "m²", al.map((x, i) => { const m = yaziBul(x.nokta) ?? `Mahal ${i + 1}`; return satir({ aciklama: m, mahal: m, adet: 1, ...olcu(x) }); }));
      olcumler[k.ad] = { deger: yuvarla(al.reduce((t, x) => t + x.alan, 0)), birim: "m²" };
    } else if (k.yontem === "alan" || k.yontem === "hacim" || k.yontem === "kolon") {
      const al = alanlar(k.ad, liste);
      if (!al.length) dikkat("Kapalı alan bulunamadı.", k.ad, "hata");
      const top = yuvarla(al.reduce((t, x) => t + x.alan, 0));
      olcumler[k.ad] = { deger: top, birim: "m²" };
      if (k.yontem === "kolon") {
        const g = grupla(al);
        kalem(k, "beton", `${k.tanim} betonu`, "m³", g.map(({ x, n }) => satir({ aciklama: kesitAdi(x, k.tanim), adet: n, ...olcu(x), yukseklik: h })));
        kalem(k, "kalip", `${k.tanim} kalıbı`, "m²", g.map(({ x, n }) => satir({ aciklama: `${kesitAdi(x, k.tanim)}, çevre`, adet: n, boy: x.cevre, yukseklik: h })));
      } else {
        const hacim = k.yontem === "hacim";
        if (hacim && !k.kalinlik) dikkat("Kalınlık girilmedi, hacim hesaplanamadı.", k.ad, "hata");
        if (!hacim || k.kalinlik) kalem(k, "alan", k.tanim, hacim ? "m³" : "m²", al.map((x, i) => {
          const m = mahalBul(x.nokta);
          return satir({ aciklama: m ? `${k.ad}, ${m}` : `${k.ad} ${i + 1}`, mahal: m, adet: 1, ...olcu(x), yukseklik: hacim ? k.kalinlik : null });
        }));
      }
    } else if (k.yontem === "uzunluk") {
      const y = liste.filter((n) => n.tur === "yol"), boy = y.reduce((t, n) => t + n.uzunluk * f, 0);
      olcumler[k.ad] = { deger: yuvarla(boy), birim: "m" };
      if (boy > 0) kalem(k, "boy", `${k.tanim} (${k.ad})`, "m", [satir({ aciklama: `${k.ad}, ${y.length} parça`, adet: 1, boy })]);
      else dikkat("Ölçülecek çizgi yok.", k.ad, "hata");
    } else {
      const say = new Map<string, number>();
      for (const n of liste) if (n.tur === "blok") say.set(n.blokAd!, (say.get(n.blokAd!) ?? 0) + 1);
      const top = [...say.values()].reduce((x, y) => x + y, 0);
      olcumler[k.ad] = { deger: top, birim: "adet" };
      if (!top) dikkat("Bu katmanda blok yok. Çizgiyle çizilmiş elemanlar sayılamaz.", k.ad, "hata");
      for (const [b, n] of say) kalem(k, `adet:${b}`, `${k.tanim}, ${b}`, "adet", [satir({ aciklama: b, adet: n })]);
    }
  }

  const icBoy = nesneler.filter((n) => n.blokIci && n.tur === "yol").length, toplam = nesneler.filter((n) => n.tur === "yol").length;
  if (!a.blokIciOlc && toplam && icBoy > 0.7 * toplam) dikkat("Çizgilerin çoğu blok içinde. Plan blok veya xref olarak eklenmişse \"Blok içini de ölç\" seçeneğini aç.");
  const at = Object.entries(c.atlanan);
  if (at.length) dikkat(`Ölçülmeyen nesne türleri: ${at.map(([t, n]) => `${t} (${n})`).join(", ")}.`, undefined, "bilgi");
  const kap = a.katmanlar.filter((k) => k.kapali).length;
  if (kap) dikkat(`${kap} katman çizimde kapalı veya donmuş, varsayılan olarak metraja alınmadı.`, undefined, "bilgi");
  const s = { hata: 0, dikkat: 1, bilgi: 2 };
  uyarilar.sort((x, y) => s[x.seviye] - s[y.seviye]);
  return { kalemler, uyarilar, olcumler };
}

const mutlakAlan = (p: Nokta[]) => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]!; return t + (a[0] - p[0]![0]) * (b[1] - p[0]![1]) - (b[0] - p[0]![0]) * (a[1] - p[0]![1]); }, 0)) / 2;
const cevre = (p: Nokta[]) => p.slice(1).reduce((t, a, i) => t + Math.hypot(a[0] - p[i]![0], a[1] - p[i]![1]), 0);
const agirlik = (p: Nokta[]): Nokta => {
  const o = p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length] as Nokta, [0, 0] as Nokta);
  return icinde(o, p) ? o : p[0]!;
};

/** Dikdörtgense en × boy, değilse eşdeğer alan (boy = alan) yazılır. */
function olcu(x: Alan): { en: number | null; boy: number } {
  const k = kenarlar(x);
  return k ? { en: k[0], boy: k[1] } : { en: null, boy: x.alan };
}
function kenarlar(x: Alan): [number, number] | null {
  // P = 2(a+b), A = ab; köşe sayısı 4 ise kenarlar bu iki denklemden çıkar. Dönük dikdörtgende de doğrudur.
  const p = x.nokta.filter((q, i) => { const r = x.nokta[(i + 1) % x.nokta.length]!; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-4; });
  if (p.length !== 4) return null;
  const u = (i: number) => Math.hypot(p[i]![0] - p[(i + 1) % 4]![0], p[i]![1] - p[(i + 1) % 4]![1]);
  const [a, b, c, d] = [u(0), u(1), u(2), u(3)];
  if (Math.abs(a - c) > 0.002 || Math.abs(b - d) > 0.002 || Math.abs(a * b - x.alan) > 0.002 * x.alan) return null;
  return [Math.min(a, b), Math.max(a, b)];
}
const kesitAdi = (x: Alan, t: string) => { const k = kenarlar(x); return k ? `${t} ${yuvarla(k[0] * 100, 1)}×${yuvarla(k[1] * 100, 1)} cm` : `${t}, ${yuvarla(x.alan, 3)} m² kesit`; };
function grupla(al: Alan[]): { x: Alan; n: number }[] {
  const g = new Map<string, { x: Alan; n: number }>();
  for (const x of al) { const k = `${x.alan.toFixed(3)}|${x.cevre.toFixed(2)}`; const v = g.get(k); if (v) v.n++; else g.set(k, { x, n: 1 }); }
  return [...g.values()];
}
