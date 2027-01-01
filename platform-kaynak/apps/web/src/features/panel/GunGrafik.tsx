import { yerelTarih, type PuantajKaydi } from "@santiye/core";
import { tarihYaz } from "../../components/bicim.ts";
import { Baslik, Kart } from "../../components/Kart.tsx";

/** Son 14 günde sahada kaç kişi vardı. Puantajı olmayan gün boş kalır. */
export function GunGrafik({ kayit, bugun }: { kayit: PuantajKaydi[]; bugun: string }) {
  const gunler = Array.from({ length: 14 }, (_, i) => { const d = new Date(`${bugun}T12:00`); d.setDate(d.getDate() - 13 + i); const t = yerelTarih(d), k = kayit.filter((x) => x.tarih === t); return { t, var: k.length > 0, n: k.filter((x) => x.gun > 0).length }; });
  const ust = Math.max(1, ...gunler.map((g) => g.n));
  return <Kart as="section" aria-labelledby="gun-g"><Baslik ikon="kisi" id="gun-g" alt="Son 14 günde sahada çalışan kişi sayısı.">Ekip iş başında</Baslik>
    <ul className="mt-9 flex h-36 items-stretch gap-0.5 sm:gap-1">{gunler.map((g) => { const son = g.t === bugun; return <li key={g.t} className="group relative flex min-w-0 flex-1 flex-col text-center text-[13px] text-soluk">
      <span className="flex flex-1 flex-col items-center justify-end border-b border-cizgi-koyu">{son && g.var && <span className="font-bold text-murekkep" aria-hidden="true">{g.n}</span>}
        <span className={`w-full max-w-5 rounded-t-[4px] bg-(--renk) group-hover:bg-murekkep`} style={{ height: `${(80 * g.n) / ust}%` }} /></span>
      <span className={`mt-1 tabular-nums ${son ? "font-bold text-murekkep" : ""}`} aria-hidden="true">{+g.t.slice(8)}</span>
      <span className={`pointer-events-none absolute -top-7 z-10 rounded-dugme bg-murekkep px-2 py-1 whitespace-nowrap text-yuzey opacity-0 group-hover:opacity-100 ${g.t > gunler[6]!.t ? "right-0" : "left-0"}`}>{tarihYaz(g.t)}: {g.var ? `${g.n} kişi` : "puantaj yok"}</span></li>; })}</ul></Kart>;
}
