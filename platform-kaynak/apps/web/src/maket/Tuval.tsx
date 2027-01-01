"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** 3D tuvali kurar ve kapatır. Ekran okuyucu atlar, aynı bilgi yanındaki yazıda durur. 3D açılamazsa yedek çizim görünür. kur yalnızca açılışta çalışır. */
export function Tuval({ kur, yedek, className = "", yokSinif = "" }: { kur: (t: HTMLCanvasElement, kap: HTMLElement) => Promise<() => void>; yedek: ReactNode; className?: string; yokSinif?: string }) {
  const kap = useRef<HTMLDivElement>(null), tuval = useRef<HTMLCanvasElement>(null), ilk = useRef(kur), [durum, setDurum] = useState<"bekle" | "hazir" | "yok">("bekle");
  useEffect(() => { let kapat: (() => void) | undefined, iptal = false;
    Promise.resolve().then(() => { if (!iptal) return ilk.current(tuval.current!, kap.current!); }).then((k) => { if (iptal) k?.(); else { kapat = k; setDurum("hazir"); } }).catch(() => { if (!iptal) setDurum("yok"); });
    return () => { iptal = true; kapat?.(); }; }, []);
  return <div ref={kap} aria-hidden="true" className={`relative overflow-hidden ${durum === "yok" ? yokSinif : ""} ${className}`}>{durum === "yok" ? yedek : <canvas ref={tuval} className={`absolute inset-0 block h-full w-full transition-opacity duration-500 ${durum === "hazir" ? "" : "opacity-0"}`} />}</div>;
}
