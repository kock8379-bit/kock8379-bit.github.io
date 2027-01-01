"use client";
import { useEffect, useState } from "react";
import { MENU_OGESI } from "./Menu.tsx";
/** İki adımlı silme: ilk basışta ne olacağını söyler. */
export function SilDugmesi({ ad, onay, sil, menude }: { ad: string; onay: string; sil: () => void; menude?: boolean }) {
  const [s, setS] = useState(false);
  useEffect(() => { if (!s) return; const t = setTimeout(() => setS(false), 6000); return () => clearTimeout(t); }, [s]);
  return <button type="button" role={menude ? "menuitem" : undefined} className={`text-kirmizi ${menude ? MENU_OGESI : "min-h-11 min-w-11 text-left underline underline-offset-4"}`} onClick={() => (s ? sil() : setS(true))}>{s ? onay : ad}</button>;
}
