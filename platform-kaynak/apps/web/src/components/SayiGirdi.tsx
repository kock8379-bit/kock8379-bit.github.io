"use client";
import { useEffect, useState } from "react";

const yaz = (v: number | null) => (v === null ? "" : String(v).replace(".", ","));

/** Türkçe ondalık virgül kabul eder; boş bırakılırsa null döner. */
export function SayiGirdi({ deger, degis, etiket, id, bosMetin }: { deger: number | null; degis: (v: number | null) => void; etiket: string; id?: string; bosMetin?: string }) {
  const [metin, setMetin] = useState(yaz(deger));
  useEffect(() => { setMetin((m) => (oku(m) === deger ? m : yaz(deger))); }, [deger]);
  return <input id={id} className="sayi" inputMode="decimal" aria-label={etiket} placeholder={bosMetin} value={metin}
    onChange={(o) => { const m = o.target.value; setMetin(m); const v = oku(m); if (v !== undefined) degis(v); }}
    onBlur={() => setMetin(yaz(deger))} />;
}
function oku(m: string): number | null | undefined {
  const t = m.trim().replace(",", ".");
  if (!t) return null;
  return /^\d+(\.\d*)?$/.test(t) ? parseFloat(t) : undefined;
}
