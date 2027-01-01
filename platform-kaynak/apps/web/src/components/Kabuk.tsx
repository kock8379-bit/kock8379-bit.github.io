"use client";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Ikon, type IkonAdi } from "./Ikon.tsx";
import { BosDurum } from "./Kart.tsx";
import type { BolumDurumu } from "../maket/bolum3d.ts";
import { Bolum3D } from "../maket/Bolum3D.tsx";
import { ornekKapat, useKayitHatasi, useVeri } from "./useVeri.ts";

export type Bolum = "panel" | "santiyeler" | "pozlar" | "dwg" | "metraj" | "puantaj" | "hakedis" | "taseron" | "depo" | "kasa" | "defter" | "tanitim";
const BOLUMLER: [Bolum, string][] = [["panel", "Genel bakış"], ["dwg", "DWG'den metraj"], ["metraj", "Metraj cetveli"], ["hakedis", "Hakediş"], ["taseron", "Taşeron"], ["puantaj", "Puantaj"], ["depo", "Depo"], ["kasa", "Kasa"], ["defter", "Defter"], ["pozlar", "Pozlar"], ["santiyeler", "Şantiyeler"]];

export const BOLUM_IKON: Record<Bolum, IkonAdi> = { panel: "panel", dwg: "cizim", metraj: "metraj", hakedis: "hakedis", taseron: "taseron", puantaj: "puantaj", depo: "depo", kasa: "kasa", defter: "defter", pozlar: "poz", santiyeler: "santiye", tanitim: "vinc" };

export const BOLUM_RENK: Record<Bolum, string> = { panel: "renk-mavi", dwg: "renk-mavi", metraj: "renk-turuncu", hakedis: "renk-yesil", taseron: "renk-mor", puantaj: "renk-mavi", depo: "renk-turuncu", kasa: "renk-yesil", defter: "renk-mor", pozlar: "renk-mavi", santiyeler: "renk-turuncu", tanitim: "renk-sari" };
/** Ekranların karşılama cümleleri. */
export const CUMLE: Partial<Record<IkonAdi, string>> = {
  cizim: "Çizimi bırak, gerisini bize bırak. Duvarı, kolonu, kapıyı okur; alanı, uzunluğu, adedi çıkarırız.",
  metraj: "Her ölçü yerli yerinde. Adet, en, boy, yükseklik yaz; minhası düşsün, toplamı kendiliğinden gelsin.",
  hakedis: "Emeğin karşılığı burada. Yüzdeyi gir, yeşil defter, kesintiler ve net ödeme hazır olsun.",
  taseron: "Ekiplerin ne yaptı, ne alacak? İşin gidişini izle, cezayı yaz, tek dokunuşla hakedişe işle.",
  puantaj: "Bugün sahada kim var? Bir dokunuşla işaretle, yevmiye ve mesai kendiliğinden hesaplansın.",
  poz: "Birim fiyatların tek rafta. Bir kez gir, metrajda ve hakedişte hep hazır olsun. Hazır fiyat yüklü değildir.",
  depo: "Ne geldi, ne gitti, ne kaldı? Malzeme bitmeden haberin olsun, şantiye beklemesin.",
  kasa: "Paranın izi kaybolmasın. Kasadaki, bankadaki, borç ve alacak tek bakışta önünde.",
  defter: "Her günün bir hikâyesi var. Havayı, yapılan işi ve sahadan kareleri bugünden kaydet.",
  santiye: "Bütün şantiyelerin bir arada. Birini seç, kaldığın yerden devam et.",
};

/** indirilebilir: dosya indirme ve yazdırma, deneme sayfasının çerçevesinde çalışmaz. */
interface Ortam { git: (b: Bolum) => void; adres: (b: Bolum) => string; indirilebilir: boolean }
const Baglam = createContext<Ortam | null>(null);
export const OrtamSaglayici = Baglam.Provider;
export const useOrtam = () => useContext(Baglam)!;

export function Bag({ b, className, children }: { b: Bolum; className?: string; children: ReactNode }) {
  const { git, adres } = useOrtam();
  return <a href={adres(b)} className={className} onClick={(o) => { if (o.metaKey || o.ctrlKey || o.shiftKey) return; o.preventDefault(); git(b); }}>{children}</a>;
}

export function Kabuk({ etkin, children }: { etkin: Bolum; children: ReactNode }) {
  const d = useVeri(), { git } = useOrtam(), hata = useKayitHatasi(), menu = useRef<HTMLElement>(null);
  useEffect(() => { const m = menu.current, a = m?.querySelector<HTMLElement>("[aria-current]"); if (m && a) m.scrollLeft = a.offsetLeft - m.offsetLeft - 24; }, [etkin]);
  return (
    <>
      <header className="border-b border-cizgi bg-yuzey print:hidden">
        <div className="kap flex items-center justify-between gap-4 py-2">
          <Bag b="panel" className="flex min-h-11 items-center gap-2.5 leading-tight font-medium"><span className="ikon-kutu h-9 w-9"><Ikon ad="vinc" /></span>Şantiye Platformu</Bag>
          {d && !d.ornekte && d.v.santiyeler.length > 0 && <select id="santiye-sec" className="max-w-64" aria-label="Şantiye" value={d.v.etkin ?? ""} onChange={(o) => d.degistir((v) => ({ ...v, etkin: o.target.value }))}>
            {d.v.santiyeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select>}
        </div>
        <nav ref={menu} className="kap flex gap-5 overflow-x-auto" aria-label="Bölümler">
          {BOLUMLER.map(([b, ad]) => <span key={b} aria-current={b === etkin ? "page" : undefined} className={`flex-none ${BOLUM_RENK[b]}`}><Bag b={b} className={`flex min-h-12 min-w-11 items-center justify-center gap-1.5 border-b-4 whitespace-nowrap ${b === etkin ? "border-sari font-medium" : "border-transparent text-soluk"}`}><span className="text-(--renk)"><Ikon ad={BOLUM_IKON[b]} boy={18} kalin={1.8} /></span>{ad}</Bag></span>)}
        </nav>
      </header>
      {d?.ornekte && <div className="border-b border-cizgi bg-sari-yumusak print:hidden"><div className="kap flex items-center justify-between gap-4 py-1.5"><p className="text-sm leading-snug sm:text-base"><strong>Örnek şantiyedesin.</strong> İstediğini dene, hiçbiri kaydedilmez.</p><button className="dugme flex-none" onClick={() => { ornekKapat(); git("panel"); scrollTo(0, 0); }}>Örnekten çık</button></div></div>}
      {hata && <p role="alert" className="bg-kirmizi px-4 py-2 text-center text-yuzey">Değişiklikler kaydedilemiyor. Tarayıcının depolama izni kapalı veya alanı dolu.</p>}
      <main className={BOLUM_RENK[etkin]}>{children}</main>
    </>
  );
}

/** Şantiye seçilmemişse ne yapılacağını söyler. */
export function SantiyeGerek({ baslik, ikon, children }: { baslik: string; ikon: IkonAdi; children: (d: NonNullable<ReturnType<typeof useVeri>> & { santiye: NonNullable<NonNullable<ReturnType<typeof useVeri>>["santiye"]> }) => ReactNode }) {
  const d = useVeri();
  if (!d) return <div className="min-h-96" />;
  if (!d.santiye) return <div className="kap grid gap-6 py-8"><Ust baslik={baslik} ikon={ikon} /><BosDurum ikon={ikon} baslik="Önce bir şantiye ekle" metin="Metraj, puantaj ve hakediş şantiyeye bağlı tutulur."><Bag b="santiyeler" className="dugme dugme-ana">Şantiye ekle</Bag></BosDurum></div>;
  return <>{children({ ...d, santiye: d.santiye })}</>;
}
/** Sayfanın tepesi: başlık, o bölümün öne çıkan rakamı ve kayda göre değişen 3D sahne. durum verilmezse sahne süs olarak dolu görünür. */
export const Ust = ({ baslik, ikon, deger, durum = { a: 0.7, n: 6, liste: [1, 0.6, 0.3, 0.8, 0.2, 1], hava: "Parçalı bulutlu" }, children }: { baslik: string; ikon: IkonAdi; deger?: [string, string]; durum?: BolumDurumu; children?: ReactNode }) => (
  <div className="afis"><Bolum3D ad={ikon} durum={durum} className="h-44 sm:h-72 lg:order-2 lg:h-full lg:min-h-84 print:hidden" />
    <div className="min-w-0 px-5 pt-3 pb-5 sm:p-8 print:p-0"><h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{baslik}</h1><p className="mt-2 max-w-[44ch] leading-snug sm:text-lg print:hidden">{CUMLE[ikon]}</p>
      {deger && <p className="mt-4 flex flex-wrap items-baseline gap-x-2 print:hidden"><strong className="text-4xl leading-none font-extrabold tracking-tight tabular-nums sm:text-6xl">{deger[0]}</strong><span className="text-lg font-bold">{deger[1]}</span></p>}
      {children && <div className="mt-5 flex flex-wrap gap-2 print:hidden">{children}</div>}</div></div>);
export const Alan = ({ ad, children, className = "" }: { ad: string; children: ReactNode; className?: string }) => <label className={`block ${className}`}><span className="etiket">{ad}</span>{children}</label>;
