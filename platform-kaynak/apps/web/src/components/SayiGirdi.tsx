"use client";
import { useEffect, useState } from "react";
import { sayiOku } from "@santiye/core";

const yaz = (v: number | null) => (v === null ? "" : String(v).replace(".", ","));

/** Kurallar sayiOku'da; metre girilen kutuda `olcu` verilir. Okunamayan metin kaydedilmez, kutu kırmızı kalır. */
export function SayiGirdi({ deger, degis, etiket, id, bosMetin, olcu }: { deger: number | null; degis: (v: number | null) => void; etiket: string; id?: string; bosMetin?: string; olcu?: boolean }) {
  const oku = (m: string) => sayiOku(m, olcu);
  const [metin, setMetin] = useState(yaz(deger));
  useEffect(() => { setMetin((m) => (oku(m) === deger ? m : yaz(deger))); }, [deger]);
  const bozuk = oku(metin) === undefined;
  return <input id={id} className="sayi" inputMode="decimal" aria-label={etiket} placeholder={bosMetin} value={metin} aria-invalid={bozuk || undefined}
    onChange={(o) => { const m = o.target.value; setMetin(m); const v = oku(m); if (v !== undefined) degis(v); }}
    onBlur={() => { if (!bozuk) setMetin(yaz(deger)); }} />;
}
