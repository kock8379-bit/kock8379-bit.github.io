"use client";
import { useEffect, useRef } from "react";
import type { IkonAdi } from "../components/Ikon.tsx";
import { Sahne } from "../components/Sahne.tsx";
import type { BolumDurumu } from "./bolum3d.ts";
import { Tuval } from "./Tuval.tsx";

/** Bölüm sayfasının tepesindeki 3D sahne. durum o sayfanın gerçek kaydından gelir. */
export function Bolum3D({ ad, durum, className }: { ad: IkonAdi; durum: BolumDurumu; className?: string }) {
  const son = useRef(durum);
  useEffect(() => { son.current = durum; });
  return <Tuval className={className} yedek={<Sahne ad={ad} className="absolute inset-0 h-full w-full p-6" />} kur={async (t) => (await import("./bolum3d.ts")).bolumKur(t, ad, () => son.current)} />;
}
