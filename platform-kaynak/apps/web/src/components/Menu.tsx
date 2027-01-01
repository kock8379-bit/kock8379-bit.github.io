"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Ikon } from "./Ikon.tsx";

/** Üç nokta menüsü. Ok tuşları, Home, End ve Esc çalışır; öğeler role="menuitem" taşır. */
export function Menu({ etiket, children }: { etiket: string; children: (kapat: () => void) => ReactNode }) {
  const [acik, setAcik] = useState(false), kutu = useRef<HTMLDivElement>(null), dugme = useRef<HTMLButtonElement>(null);
  const ogeler = () => [...(kutu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  useEffect(() => {
    if (!acik) return;
    ogeler()[0]?.focus();
    const f = (o: PointerEvent) => { if (!kutu.current?.contains(o.target as Node)) setAcik(false); };
    document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f);
  }, [acik]);
  const tus = (o: KeyboardEvent) => {
    if (!acik) { if (o.key === "ArrowDown") { o.preventDefault(); setAcik(true); } return; }
    const l = ogeler(), i = l.indexOf(document.activeElement as HTMLElement);
    const git = { ArrowDown: (i + 1) % l.length, ArrowUp: (i - 1 + l.length) % l.length, Home: 0, End: l.length - 1 }[o.key];
    if (git !== undefined) { o.preventDefault(); l[git]?.focus(); }
    else if (o.key === "Escape") { o.preventDefault(); setAcik(false); dugme.current?.focus(); }
    else if (o.key === "Tab") setAcik(false);
  };
  return <div ref={kutu} className={`relative ${acik ? "z-20" : "z-10"}`} onKeyDown={tus}>
    <button ref={dugme} type="button" className="grid h-11 w-11 place-items-center rounded-dugme text-soluk hover:bg-beton" aria-label={etiket} aria-haspopup="menu" aria-expanded={acik} onClick={() => setAcik(!acik)}><Ikon ad="menu" kalin={2.5} /></button>
    {acik && <div role="menu" aria-label={etiket} className="absolute top-full right-0 mt-1 grid w-60 rounded-dugme border border-cizgi-koyu bg-yuzey p-1">{children(() => setAcik(false))}</div>}
  </div>;
}
export const MENU_OGESI = "min-h-11 w-full rounded-md px-3 py-2 text-left hover:bg-beton";
