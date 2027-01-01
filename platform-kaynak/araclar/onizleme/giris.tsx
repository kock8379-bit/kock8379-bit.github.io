import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Kabuk, OrtamSaglayici, type Bolum } from "../../apps/web/src/components/Kabuk.tsx";
import { isciyleOku } from "../../apps/web/src/features/dwg/cadOku.ts";
import { DwgSayfasi } from "../../apps/web/src/features/dwg/DwgSayfasi.tsx";
import { CetvelSayfasi } from "../../apps/web/src/features/metraj/CetvelSayfasi.tsx";

import { DefterSayfasi } from "../../apps/web/src/features/defter/DefterSayfasi.tsx";
import { DepoSayfasi } from "../../apps/web/src/features/depo/DepoSayfasi.tsx";
import { KasaSayfasi } from "../../apps/web/src/features/kasa/KasaSayfasi.tsx";
import { TaseronSayfasi } from "../../apps/web/src/features/taseron/TaseronSayfasi.tsx";
import { TanitimSayfasi } from "../../apps/web/src/features/tanitim/TanitimSayfasi.tsx";
import { HakedisSayfasi } from "../../apps/web/src/features/hakedis/HakedisSayfasi.tsx";
import { PanelSayfasi } from "../../apps/web/src/features/panel/PanelSayfasi.tsx";
import { PozSayfasi } from "../../apps/web/src/features/poz/PozSayfasi.tsx";
import { PuantajSayfasi } from "../../apps/web/src/features/puantaj/PuantajSayfasi.tsx";
import { SantiyeSayfasi } from "../../apps/web/src/features/santiye/SantiyeSayfasi.tsx";

const SAYFA = { panel: PanelSayfasi, santiyeler: SantiyeSayfasi, pozlar: PozSayfasi, metraj: CetvelSayfasi, puantaj: PuantajSayfasi, hakedis: HakedisSayfasi, taseron: TaseronSayfasi, depo: DepoSayfasi, kasa: KasaSayfasi, defter: DefterSayfasi, tanitim: TanitimSayfasi };
const oku = (d: File) => isciyleOku(d, new URL(".", document.baseURI).href.replace(/\/$/, ""));
const ornek = async () => {
  const y = await fetch("kat-plani.dwg.bin");
  if (!y.ok) throw new Error("Örnek plan indirilemedi.");
  return new File([await y.arrayBuffer()], "kat-plani.dwg");
};
const oku_ = (): Bolum => { const h = location.hash.slice(1); return h === "dwg" || h in SAYFA ? (h as Bolum) : "panel"; };

function Uygulama() {
  const [b, setB] = useState<Bolum>(oku_);
  useEffect(() => { const f = () => setB(oku_()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const git = (y: Bolum) => { location.hash = y; setB(y); scrollTo(0, 0); };
  const S = b === "dwg" ? null : SAYFA[b];
  return <OrtamSaglayici value={{ git, adres: (x) => `#${x}`, indirilebilir: false }}><Kabuk etkin={b}>
    <div hidden={b !== "dwg"}><DwgSayfasi oku={oku} ornek={ornek} not="Deneme sürümü. Dosyan bu tarayıcıda okunur, bir yere gönderilmez. DWG okuyucu: LibreDWG (GPL-3.0)." /></div>
    {S && <S />}
  </Kabuk></OrtamSaglayici>;
}
createRoot(document.getElementById("kok")!).render(<Uygulama />);
