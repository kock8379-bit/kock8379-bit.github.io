"use client";
import { cadOku, dwgAcilir } from "./cadOku.ts";
import { DwgSayfasi } from "./DwgSayfasi.tsx";
const YEREL = process.env.NEXT_PUBLIC_DWG_ISCI;
export const DwgUygulamasi = () => <DwgSayfasi oku={cadOku}
  ornek={YEREL ? async () => { const y = await fetch(`${YEREL}/kat-plani.dwg`); if (!y.ok) throw new Error("Örnek plan indirilemedi."); return new File([await y.arrayBuffer()], "kat-plani.dwg"); } : undefined}
  not={YEREL ? "Dosyan bu cihazda okunur, bir yere gönderilmez. DWG okuyucu: LibreDWG (GPL-3.0)." : dwgAcilir ? undefined : "Şu an DXF dosyaları açılır. AutoCAD'de Farklı Kaydet ile DXF seçebilirsin."} />;
