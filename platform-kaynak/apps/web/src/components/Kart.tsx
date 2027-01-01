"use client";
import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { Bag, BOLUM_IKON, BOLUM_RENK, type Bolum } from "./Kabuk.tsx";
import { Ikon, type IkonAdi } from "./Ikon.tsx";

/** Sol kenardaki ince şerit: sari etkin, soluk etkin olmayan, koyu bilgi, hata uyarı. */
export type Serit = "sari" | "koyu" | "soluk" | "hata";
interface KartOzellik extends HTMLAttributes<HTMLElement> { as?: ElementType; serit?: Serit; tikla?: boolean }

export function Kart({ as: E = "div", serit, tikla, className = "", ...r }: KartOzellik) {
  return <E className={`kart ${serit ? `kart-${serit}` : ""} ${tikla ? "kart-tikla" : ""} ${className}`} {...r} />;
}

/** Kart başlığı: renkli ikon, başlık ve altında kısa bir cümle. */
export const Baslik = ({ ikon, id, alt, h: H = "h2", className = "", children }: { h?: "h2" | "h3"; ikon: IkonAdi; id?: string; alt?: string; className?: string; children: ReactNode }) => (
  <div className={`flex min-w-0 items-center gap-3 ${className}`}><span className="ikon-kutu h-10 w-10 print:hidden"><Ikon ad={ikon} boy={22} /></span><div className="min-w-0"><H id={id} className="text-xl leading-snug font-bold break-words">{children}</H>{alt && <p className="text-sm text-soluk print:hidden">{alt}</p>}</div></div>);

/** Ekran boşken ne yapılacağını söyler. İçine tek bir düğme konur. */
export const BosDurum = ({ ikon, baslik, metin, children }: { ikon: IkonAdi; baslik: string; metin: string; children?: ReactNode }) => (
  <Kart className="kart-bos grid justify-items-center py-10 text-center sm:py-14">
    <span className="ikon-kutu mb-3 h-14 w-14"><Ikon ad={ikon} boy={30} /></span>
    <h2 className="mt-4">{baslik}</h2><p className="mt-1 max-w-[48ch] text-soluk">{metin}</p>{children && <div className="mt-5">{children}</div>}
  </Kart>);

/** deger null ise kayıt yoktur: rakam yerine çizgi görünür, nedeni notta yazar. */
export function KpiKarti({ ad, deger, not, b }: { ad: string; deger: string | null; not: string; b: Bolum }) {
  return <Bag b={b} className={`kart kart-tikla kart-renk block sm:p-5 ${BOLUM_RENK[b]}`}>
    <span className="flex items-center gap-2.5 text-sm leading-tight font-bold"><span className="ikon-kutu h-10 w-10"><Ikon ad={BOLUM_IKON[b]} boy={22} /></span>{ad}</span>
    <span className={`mt-3 block text-xl font-bold tabular-nums sm:text-3xl ${deger === null ? "text-soluk" : ""}`}>{deger ?? "–"}</span>
    <span className="mt-1 block text-sm leading-snug text-soluk">{not}</span></Bag>;
}
export const KpiIzgara = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">{children}</div>;

export const Rozet = ({ tur, children }: { tur?: "sari" | "koyu"; children: ReactNode }) => <span className={`rozet ${tur ? `rozet-${tur}` : ""}`}>{children}</span>;

/** İkincil not. hata: okunması gereken uyarı. */
export const BilgiNotu = ({ baslik, hata, className = "", children, ...r }: { baslik?: string; hata?: boolean } & HTMLAttributes<HTMLElement>) => (
  <Kart serit={hata ? "hata" : "koyu"} className={`flex gap-3 py-4 text-sm sm:py-4 ${className}`} {...r}>
    <span className={hata ? "text-kirmizi" : "text-soluk"}><Ikon ad={hata ? "uyari" : "bilgi"} /></span>
    <div className="min-w-0 flex-1">{baslik && <h2 className="text-base leading-5">{baslik}</h2>}<div className={`max-w-[75ch] ${baslik ? "mt-1" : ""} ${hata ? "" : "text-soluk"}`}>{children}</div></div>
  </Kart>);

export const Sekmeler = <T extends string>({ etiket, secili, sec, liste }: { etiket: string; secili: T; sec: (k: T) => void; liste: readonly (readonly [T, string])[] }) => (
  <div className="mt-5 flex" role="group" aria-label={etiket}>{liste.map(([k, a]) => <button key={k} type="button" aria-pressed={secili === k} className={`min-h-11 border border-murekkep px-4 first:rounded-l-dugme last:rounded-r-dugme not-first:border-l-0 focus-visible:z-10 ${secili === k ? "bg-murekkep text-yuzey" : "bg-yuzey"}`} onClick={() => sec(k)}>{a}</button>)}</div>);

/** İlerleme çubuğu. Oranı yanındaki yazı da söyler; isaret ince bir sınır çizgisidir. */
export const Cubuk = ({ oran, isaret, className = "h-2" }: { oran: number; isaret?: number; className?: string }) => (
  <div aria-hidden="true" className={`relative overflow-hidden rounded-full bg-beton ${className}`}><div className="h-full rounded-r-[4px] bg-(--renk)" style={{ width: `${Math.min(100, Math.max(0, oran))}%` }} />
    {isaret !== undefined && isaret < 100 && <span className="absolute inset-y-0 w-1 border-x border-yuzey bg-kirmizi" style={{ left: `${isaret}%` }} />}</div>);
