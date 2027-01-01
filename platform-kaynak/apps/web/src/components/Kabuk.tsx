"use client";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Ikon, type IkonAdi } from "./Ikon.tsx";
import { BosDurum } from "./Kart.tsx";
import { useKayitHatasi, useVeri } from "./useVeri.ts";

export type Bolum = "panel" | "santiyeler" | "pozlar" | "dwg" | "metraj" | "puantaj" | "hakedis" | "taseron" | "depo" | "kasa" | "defter";
const BOLUMLER: [Bolum, string][] = [["panel", "Genel bakış"], ["dwg", "DWG'den metraj"], ["metraj", "Metraj cetveli"], ["hakedis", "Hakediş"], ["taseron", "Taşeron"], ["puantaj", "Puantaj"], ["depo", "Depo"], ["kasa", "Kasa"], ["defter", "Defter"], ["pozlar", "Pozlar"], ["santiyeler", "Şantiyeler"]];

export const BOLUM_IKON: Record<Bolum, IkonAdi> = { panel: "panel", dwg: "cizim", metraj: "metraj", hakedis: "hakedis", taseron: "taseron", puantaj: "puantaj", depo: "depo", kasa: "kasa", defter: "defter", pozlar: "poz", santiyeler: "santiye" };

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
  const d = useVeri(), hata = useKayitHatasi(), menu = useRef<HTMLElement>(null);
  useEffect(() => { const m = menu.current, a = m?.querySelector<HTMLElement>("[aria-current]"); if (m && a) m.scrollLeft = a.offsetLeft - m.offsetLeft - 24; }, [etkin]);
  return (
    <>
      <header className="border-b border-cizgi bg-yuzey print:hidden">
        <div className="kap flex items-center justify-between gap-4 py-2">
          <Bag b="panel" className="flex min-h-11 items-center gap-2.5 leading-tight font-medium"><span className="ikon-kutu h-9 w-9"><Ikon ad="vinc" /></span>Şantiye Platformu</Bag>
          {d && d.v.santiyeler.length > 0 && <select id="santiye-sec" className="max-w-64" aria-label="Şantiye" value={d.v.etkin ?? ""} onChange={(o) => d.degistir((v) => ({ ...v, etkin: o.target.value }))}>
            {d.v.santiyeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select>}
        </div>
        <nav ref={menu} className="kap flex gap-5 overflow-x-auto" aria-label="Bölümler">
          {BOLUMLER.map(([b, ad]) => <span key={b} aria-current={b === etkin ? "page" : undefined} className="flex-none"><Bag b={b} className={`flex min-h-12 min-w-11 items-center justify-center gap-1.5 border-b-4 whitespace-nowrap ${b === etkin ? "border-sari font-medium" : "border-transparent text-soluk"}`}><Ikon ad={BOLUM_IKON[b]} boy={18} />{ad}</Bag></span>)}
        </nav>
      </header>
      {hata && <p role="alert" className="bg-kirmizi px-4 py-2 text-center text-yuzey">Değişiklikler kaydedilemiyor. Tarayıcının depolama izni kapalı veya alanı dolu.</p>}
      <main>{children}</main>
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
export const Ust = ({ baslik, ikon, children }: { baslik: string; ikon: IkonAdi; children?: ReactNode }) => <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="flex items-center gap-3"><span className="ikon-kutu h-11 w-11 print:hidden"><Ikon ad={ikon} boy={24} /></span>{baslik}</h1><div className="flex flex-wrap gap-2 print:hidden">{children}</div></div>;
export const Alan = ({ ad, children, className = "" }: { ad: string; children: ReactNode; className?: string }) => <label className={`block ${className}`}><span className="etiket">{ad}</span>{children}</label>;
