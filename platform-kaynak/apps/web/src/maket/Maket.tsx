"use client";
import { useEffect, useRef, useState } from "react";
import type { Hedef } from "./hedef.ts";
import { Kopru } from "./Kopru.tsx";
import type { Secenek } from "./sahne3d.ts";

/** 3D maket. Ekran okuyucu atlar, aynı bilgi yanındaki yazıda durur. 3D açılamayan cihazda düz çizim görünür. al her karede okunur. */
export function Maket({ al, kadraj, surukle, yedek, gece, className = "" }: { al: () => Hedef; kadraj?: Secenek["kadraj"]; surukle?: boolean; /** Düz çizimdeki doluluk, 0-100. */ yedek: number; /** Düz çizimi karartır. */ gece?: boolean; className?: string }) {
  const kap = useRef<HTMLDivElement>(null), tuval = useRef<HTMLCanvasElement>(null), son = useRef({ al, kadraj }), [durum, setDurum] = useState<"bekle" | "hazir" | "yok">("bekle");
  useEffect(() => { son.current = { al, kadraj }; });
  useEffect(() => { let kapat: (() => void) | undefined, iptal = false;
    import("./sahne3d.ts").then(({ maketKur }) => { if (iptal || !tuval.current) return; kapat = maketKur(tuval.current, () => son.current.al(), { kadraj: () => son.current.kadraj?.() ?? { x: 0, y: 0, olcek: 1 }, surukle, gok: kap.current! }); setDurum("hazir"); }).catch(() => { if (!iptal) setDurum("yok"); });
    return () => { iptal = true; kapat?.(); }; }, [surukle]);
  return <div ref={kap} aria-hidden="true" className={`relative overflow-hidden bg-[#cde8fb] ${durum === "yok" && gece ? "brightness-[.35]" : ""} ${className}`}>{durum === "yok" ? <Kopru oran={yedek} className={`absolute inset-0 h-full w-full ${surukle ? "" : "lg:left-1/4"}`} /> : <canvas ref={tuval} className={`absolute inset-0 block h-full w-full transition-opacity duration-500 ${durum === "hazir" ? "" : "opacity-0"}`} />}</div>;
}
