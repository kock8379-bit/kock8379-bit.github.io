"use client";
import { useEffect, useState } from "react";
/** İki adımlı silme: ilk basışta ne olacağını söyler. */
export function SilDugmesi({ ad, onay, sil }: { ad: string; onay: string; sil: () => void }) {
  const [s, setS] = useState(false);
  useEffect(() => { if (!s) return; const t = setTimeout(() => setS(false), 6000); return () => clearTimeout(t); }, [s]);
  return <button className="min-h-11 text-left text-kirmizi underline underline-offset-4" onClick={() => (s ? sil() : setS(true))}>{s ? onay : ad}</button>;
}
