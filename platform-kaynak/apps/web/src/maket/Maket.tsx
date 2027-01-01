"use client";
import { useEffect, useRef } from "react";
import type { Hedef } from "./hedef.ts";
import { SiteCizimi } from "./SiteCizimi.tsx";
import type { Secenek } from "./temel.ts";
import { Tuval } from "./Tuval.tsx";

/** Site maketi. al ve kadraj her karede okunur. */
export function Maket({ al, kadraj, surukle, yedek, gece, className = "" }: { al: () => Hedef; kadraj?: Secenek["kadraj"]; surukle?: boolean; /** Düz çizimdeki doluluk, 0-100. */ yedek: number; /** Düz çizimi karartır. */ gece?: boolean; className?: string }) {
  const son = useRef({ al, kadraj });
  useEffect(() => { son.current = { al, kadraj }; });
  return <Tuval className={`bg-[#cde8fb] ${className}`} yokSinif={gece ? "brightness-[.35]" : ""} yedek={<SiteCizimi oran={yedek} className={`absolute inset-0 h-full w-full ${surukle ? "" : "lg:left-1/4"}`} />}
    kur={async (t, gok) => (await import("./sahne3d.ts")).maketKur(t, () => son.current.al(), { kadraj: () => son.current.kadraj?.() ?? { x: 0, y: 0, olcek: 1 }, surukle, gok })} />;
}
