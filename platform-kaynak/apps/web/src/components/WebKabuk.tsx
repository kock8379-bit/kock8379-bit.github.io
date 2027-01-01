"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Kabuk, OrtamSaglayici, type Bolum } from "./Kabuk.tsx";

const KOK = process.env.NEXT_PUBLIC_KOK ?? "";
const yol = (b: Bolum) => (b === "panel" ? "/" : `/${b}/`);
export function WebKabuk({ etkin, children }: { etkin: Bolum; children: ReactNode }) {
  const r = useRouter();
  return <OrtamSaglayici value={{ git: (b) => r.push(yol(b)), adres: (b) => KOK + yol(b), indirilebilir: true }}><Kabuk etkin={etkin}>{children}</Kabuk></OrtamSaglayici>;
}
