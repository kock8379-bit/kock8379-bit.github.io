"use client";
import { hakedisHesapla, kalemToplami, puantajOzeti, stokOzeti, type MetrajKalemi } from "@santiye/core";
import { ornekVeri } from "@santiye/data";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { para, sayi } from "../../components/bicim.ts";
import { Bag, BOLUM_IKON, BOLUM_RENK, CUMLE, useOrtam, type Bolum } from "../../components/Kabuk.tsx";
import { Sahne } from "../../components/Sahne.tsx";
import { ornekAc, useVeri } from "../../components/useVeri.ts";
import { Maket } from "../../maket/Maket.tsx";
import { KATLAR, type Hedef } from "../../maket/hedef.ts";

/** Günün durakları. Sayfa kaydıkça maket bir duraktan ötekine geçer. */
const DURAK: [string, string, Hedef][] = [
  ["06:30", "Gün doğuyor", { saat: 6.7, is: 0.5, kisi: 0, kamyon: 0, stok: 0.5, plan: 0, aci: 0.5 }],
  ["08:00", "Çizim", { saat: 8, is: 0, kisi: 1, kamyon: 0, stok: 0.25, plan: 1, aci: 0.22 }],
  ["10:00", "Ekip", { saat: 10, is: 0.34, kisi: 4, kamyon: 0, stok: 0.35, plan: 0, aci: 0.6 }],
  ["13:00", "Malzeme", { saat: 13, is: 0.62, kisi: 4, kamyon: 1, stok: 1, plan: 0, aci: -0.35 }],
  ["17:30", "Hakediş", { saat: 17.6, is: 0.6, kisi: 4, kamyon: 0, stok: 0.5, plan: 0, aci: 0.4 }],
  ["20:30", "Defter", { saat: 20.6, is: 1, kisi: 0, kamyon: 0, stok: 0.15, plan: 0, aci: 0.5 }]];
/** Maketteki sitenin hakedişi: her katta 4 daire, daire başına 125 m² inşaat. Birim fiyat 2026'nın orta kalite anahtar teslim piyasasından (30-35 bin TL/m²) yuvarlak bir değerdir. */
const DAIRE = KATLAR.reduce((a, k) => a + k, 0) * 4, ALAN = DAIRE * 125, M2_FIYAT = 30000;
const SITE: MetrajKalemi = { id: "site", pozNo: "", tanim: "Anahtar teslim site inşaatı", birim: "m²", disiplin: "kaba", satirlar: [{ id: "1", aciklama: "", tur: "ilave", adet: ALAN, en: null, boy: null, yukseklik: null, kaynak: "elle" }] };
const KARTLAR: [Bolum, string][] = [["dwg", "DWG'den metraj"], ["metraj", "Metraj cetveli"], ["hakedis", "Hakediş"], ["taseron", "Taşeron"], ["puantaj", "Puantaj"], ["depo", "Depo ve satınalma"], ["kasa", "Kasa ve cari"], ["defter", "Şantiye defteri"]];
const yumusak = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function TanitimSayfasi() {
  const d = useVeri(), ortam = useOrtam(), kok = useRef<HTMLDivElement>(null), konum = useRef(0), ustR = useRef(0), [durak, setDurak] = useState(0), [oran, setOran] = useState(65), oranR = useRef(oran);
  // Rakamlar örnek şantiyeden, uygulamanın kendi hesabıyla gelir.
  const o = useMemo(() => { const v = ornekVeri("2027-01-20"), m = (ad: string) => v.kalemler.filter((k) => k.id.includes(ad)).reduce((a, k) => a + kalemToplami(k.satirlar).net, 0), gz = v.malzemeler[0]!;
    return { v, duvar: m("/duvar"), beton: m("/beton"), kalip: m("/kalip"), demir: m("/donati") + m("/hasir") - m("/hasirli"), gunluk: puantajOzeti(Object.values(v.puantaj).filter((k) => k.tarih === "2027-01-20"), [], v.mesai), gz, stok: stokOzeti(gz.id, v.stok) }; }, []);
  const hak = useMemo(() => hakedisHesapla({ id: "t", sozlesmeId: "site", no: 1, tarih: "2027-01-20", durum: "taslak", fiyatFarki: 0, kesintiler: [], ilerleme: { site: { tip: "yuzde", deger: oran } } }, { ...o.v.sozlesmeler[0]!, id: "site", oranlar: { kdv: 20, tevkifat: 0, stopaj: 5, teminat: 5, damga: 0 }, fiyatlar: { site: M2_FIYAT } }, [SITE]), [o, oran]);

  useEffect(() => { let bekle = 0; const oku = () => { bekle = 0; const k = kok.current; if (!k) return; ustR.current = Math.max(0, k.getBoundingClientRect().top); k.style.setProperty("--ust", `${ustR.current}px`); const p = Math.min(DURAK.length - 1, Math.max(0, -k.getBoundingClientRect().top / (k.offsetHeight / DURAK.length))); konum.current = p; setDurak(Math.round(p));
      k.querySelectorAll<HTMLElement>("[data-durak]").forEach((e, i) => { e.style.opacity = `${1 - yumusak(0.3, 0.52, Math.abs(p - i))}`; }); };
    const f = () => { bekle ||= requestAnimationFrame(oku); }; oku(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { cancelAnimationFrame(bekle); removeEventListener("scroll", f); removeEventListener("resize", f); }; }, []);
  const al = (): Hedef => { const p = konum.current, i = Math.min(DURAK.length - 2, Math.floor(p)), t = yumusak(0.2, 0.8, p - i), a = DURAK[i]![2], b = DURAK[i + 1]![2], h = {} as Hedef; for (const k of Object.keys(a) as (keyof Hedef)[]) h[k] = a[k] + (b[k] - a[k]) * t;
    return Math.abs(p - 4) < 0.35 ? { ...h, is: oranR.current / 100 } : h; };
  const git = (i: number) => { const k = kok.current!; scrollTo({ top: scrollY + k.getBoundingClientRect().top + (i * k.offsetHeight) / DURAK.length, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const basla = d?.santiye ? <Bag b="panel" className="dugme dugme-ana dugme-buyuk">{d.ornekte ? "Örneğe dön" : "Şantiyene dön"}</Bag> : <><Bag b="santiyeler" className="dugme dugme-ana dugme-buyuk">Şantiye ekle</Bag><button className="dugme dugme-buyuk" onClick={() => { ornekAc(); ortam.git("panel"); scrollTo(0, 0); }}>Örnek şantiyeyi aç</button></>;

  return <div className="tanitim">
    <div ref={kok} className="relative">
      <div className="sticky top-0 h-svh">
        <Maket al={al} yedek={oran} gece={durak === 5} className="h-full w-full" kadraj={() => { const u = Math.min(0.4, ustR.current / innerHeight); return innerWidth < 1024 ? { x: 0, y: -0.21 - u * 0.3, olcek: 1.12 * (1 - u * 1.9) } : { x: 0.205, y: 0.02 - u / 2, olcek: 0.6 * (1 - u / 2) }; }} />
        <ol className={`absolute inset-x-0 bottom-[calc(1rem+var(--ust,0px))] z-10 mx-auto hidden w-fit gap-1 rounded-full p-1.5 sm:flex ${durak === 5 ? "bg-white/15 text-white" : "bg-white/70 text-[#1c1c1a]"}`} aria-label="Günün saatleri">{DURAK.map(([s, a], i) => <li key={s}><button aria-current={i === durak ? "step" : undefined} className={`min-h-11 rounded-full px-4 text-sm tabular-nums ${i === durak ? "bg-sari font-bold text-sari-ustu" : ""}`} onClick={() => git(i)}>{s}<span className="hidden lg:inline"> {a}</span></button></li>)}</ol>
      </div>
      <div className="pointer-events-none relative -mt-[100svh]">
        <Durak saat="Şantiyede bir gün" buyuk baslik="Gün doğar, şantiye uyanır." metin="Arsa boş, dört blok yolda. Kaydır, çizimden hakedişe kadar siteyi birlikte kuralım.">{d && <div className="pointer-events-auto mt-6 flex flex-wrap gap-3">{basla}</div>}</Durak>
        <Durak saat="08:00" baslik="Önce çizim konuşur." metin="DWG'yi bırak, duvarı ve boşluğu kendi bulsun. Kapı ve pencere kendiliğinden düşülür." sayi={sayi(o.beton)} birim="m³ beton" liste={[["Kalıp", `${sayi(o.kalip)} m²`], ["Duvar", `${sayi(o.duvar)} m²`], ["Demir", `${sayi(o.demir)} ton`]]} />
        <Durak saat="10:00" baslik="Ekip sahada, bloklar yükseliyor." metin="Tam, yarım, yok. Bir dokunuşla işaretle, yevmiye ve mesai hesaplansın." sayi={`${o.v.personel.length}`} birim="kişi iş başında" liste={[["O günün yevmiyesi", `${sayi(o.gunluk.gun, 1)} gün`], ["Mesai", `${sayi(o.gunluk.mesai, 1)} saat`], ["İşçilik", para(o.gunluk.brut)]]} />
        <Durak saat="13:00" baslik="Mikser kapıda, depo dolu." metin="Ne geldi, ne gitti, ne kaldı? Malzeme bitmeden haberin olsun." sayi={sayi(o.stok.kalan, 1)} birim={`${o.gz.birim} bims blok kaldı`} liste={[["Gelen", `${sayi(o.stok.giris, 1)} ${o.gz.birim}`], ["Kullanılan", `${sayi(o.stok.cikis, 1)} ${o.gz.birim}`], ["Uyarı sınırı", `${sayi(o.gz.kritik, 1)} ${o.gz.birim}`]]} />
        <Durak saat="17:30" baslik="Emeğin karşılığı kaç lira?" metin={oran === 100 ? "Dört blok bitti, havuz doldu. Anahtar teslim zamanı." : "Çubuğu oynat. Bloklar yükselsin, hakediş anında hesaplansın."} sayi={sayi(hak.net / 1e6, oran ? 1 : 0)} birim="milyon TL net" liste={[["Yapılan iş", `${sayi(hak.imalat, 0)} TL`], [`KDV %${hak.oranlar.kdv}`, `${sayi(hak.kdv, 0)} TL`], ["Kesintiler", `${hak.kesintiToplam ? "−" : ""}${sayi(hak.kesintiToplam, 0)} TL`]]}>
          <label className="pointer-events-auto mt-4 block"><span className="flex justify-between font-bold"><span>Yapılan iş</span><span className="tabular-nums">%{oran}</span></span><input type="range" min={0} max={100} value={oran} className="kaydirac" onChange={(e) => { oranR.current = +e.target.value; setOran(+e.target.value); }} /></label><p className="text-sm">{DAIRE} daire, {sayi(ALAN, 0)} m² inşaat, m²'si {sayi(M2_FIYAT, 0)} TL.</p></Durak>
        <Durak gece saat="20:30" baslik="Gün biter, kaydı kalır." metin="Hava, yapılan iş, fotoğraflar. Yarın biri sorarsa cevabı defterde.">{d && <div className="pointer-events-auto mt-6 flex flex-wrap gap-3">{basla}</div>}</Durak>
      </div>
    </div>
    <section className="kap py-14 sm:py-20" aria-labelledby="tn-b"><h2 id="tn-b" className="max-w-[18ch] text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">Sahadan ofise tek akış.</h2><p className="mt-4 max-w-[52ch] text-lg text-soluk">Bir yere yazdığın ötekine gider. Metraj hakedişe, avans kasaya, gelen malzeme deftere düşer.</p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">{KARTLAR.map(([b, ad]) => <li key={b} className={BOLUM_RENK[b]}><Bag b={b} className="kart kart-tikla kart-renk flex h-full flex-col p-5"><Sahne ad={BOLUM_IKON[b]} className="mb-4 h-32 w-full" /><strong className="text-xl font-extrabold tracking-tight">{ad}</strong><span className="mt-1 text-soluk">{CUMLE[BOLUM_IKON[b]]}</span></Bag></li>)}</ul>
      <p className="mt-8 text-sm text-soluk">Hakediş, maketteki dört bloklu sitenin yaklaşık 2026 piyasa fiyatıyla hesabıdır, teklif yerine geçmez. Öteki rakamlar örnek idari binadan gelir. Kayıtların bu cihazda kalır.</p></section>
  </div>;
}

function Durak({ saat, baslik, metin, sayi: n, birim, liste, buyuk, gece, children }: { saat: string; baslik: string; metin: string; sayi?: string; birim?: string; liste?: [string, string][]; buyuk?: boolean; gece?: boolean; children?: ReactNode }) {
  const H = buyuk ? "h1" : "h2";
  return <section className={`pointer-events-none flex h-svh items-end pb-[calc(1.5rem+var(--ust,0px))] sm:pb-[calc(5rem+var(--ust,0px))] lg:items-center ${children && !buyuk && !gece ? "lg:pb-[calc(8rem+var(--ust,0px))]" : "lg:pb-[calc(4rem+var(--ust,0px))]"} ${gece ? "text-white" : "text-[#1c1c1a]"}`}><div data-durak className="kap"><div className="max-w-[30rem] lg:max-w-[23rem] xl:max-w-[25rem]">
    <p className="inline-block rounded-full bg-sari px-3 py-1 text-sm font-bold text-sari-ustu tabular-nums">{saat}</p>
    <H className={`mt-3 font-extrabold tracking-tight text-balance ${buyuk ? "text-[2.6rem] leading-[1.02] sm:text-6xl" : "text-[2rem] leading-[1.05] sm:text-5xl"}`}>{baslik}</H><p className={`mt-3 leading-snug ${buyuk ? "text-lg sm:text-xl" : "sm:text-lg"}`}>{metin}</p>
    {n && <p className="mt-3 flex flex-wrap items-baseline gap-x-2 sm:mt-5"><strong className="text-5xl leading-none font-extrabold tracking-tight tabular-nums sm:text-7xl">{n}</strong><span className="text-lg font-bold sm:text-xl">{birim}</span></p>}
    {children}
    {liste && <dl className={`mt-3 border-t border-current/20 sm:mt-5 ${children ? "max-sm:hidden" : ""}`}>{liste.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-current/20 py-1.5 sm:py-2.5"><dt>{a}</dt><dd className="font-bold tabular-nums">{b}</dd></div>)}</dl>}
  </div></div></section>;
}
