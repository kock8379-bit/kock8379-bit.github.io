"use client";
import { depo, type Santiye, type Veri } from "@santiye/data";
import { useSyncExternalStore } from "react";

/** Sunucuda ve ilk çizimde null döner; veri yalnızca tarayıcıdadır. */
export function useVeri(): { v: Veri; santiye: Santiye | null; degistir: (f: (v: Veri) => Veri) => void } | null {
  const v = useSyncExternalStore(depo.dinle, depo.al, () => null);
  return v && { v, santiye: v.santiyeler.find((s) => s.id === v.etkin) ?? null, degistir: depo.degistir };
}
export const useKayitHatasi = () => useSyncExternalStore(depo.dinle, depo.hata, () => false);
