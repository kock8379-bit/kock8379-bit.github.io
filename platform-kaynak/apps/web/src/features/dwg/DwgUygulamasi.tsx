"use client";
import { cadOku, dwgAcilir } from "./cadOku.ts";
import type { CadCizim } from "@santiye/core";
import { DwgSayfasi, type KatPlani } from "./DwgSayfasi.tsx";
const YEREL = process.env.NEXT_PUBLIC_DWG_ISCI;
interface Planlar extends Omit<CadCizim, "nesneler" | "atlanan"> { katlar: { ad: string; nesneler: CadCizim["nesneler"] }[] }
/** Örnek şantiyenin kat planları. Yalnızca örnek açıkken indirilir, kayıtlara yazılmaz. */
let planlar: Promise<KatPlani[]> | undefined;
const ornekProje = () => (planlar ??= fetch(`${process.env.NEXT_PUBLIC_KOK ?? ""}/ornek/planlar.json`).then(async (y) => {
  if (!y.ok) throw new Error(String(y.status));
  const { katlar, ...ortak } = (await y.json()) as Planlar;
  return katlar.map((k) => ({ ad: k.ad, cizim: { ...ortak, atlanan: {}, nesneler: k.nesneler } }));
}).catch((h: unknown) => { planlar = undefined; throw h; }));
export const DwgUygulamasi = () => <DwgSayfasi oku={cadOku} ornekProje={ornekProje}
  ornek={YEREL ? async () => { const y = await fetch(`${YEREL}/kat-plani.dwg`); if (!y.ok) throw new Error("Örnek plan indirilemedi."); return new File([await y.arrayBuffer()], "kat-plani.dwg"); } : undefined}
  not={YEREL ? "Dosyan bu cihazda okunur, bir yere gönderilmez. DWG okuyucu: LibreDWG (GPL-3.0)." : dwgAcilir ? undefined : "Şu an DXF dosyaları açılır. AutoCAD'de Farklı Kaydet ile DXF seçebilirsin."} />;
