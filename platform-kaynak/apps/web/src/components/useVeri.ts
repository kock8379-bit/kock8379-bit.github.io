"use client";
import { depo, fotoSil, ornekVeri, type Santiye, type Veri } from "@santiye/data";
import { useSyncExternalStore } from "react";

/** Örnek şantiye gerçek kayıtlara karışmaz. Yalnızca bu sekmede durur, çıkınca veya sekme kapanınca yok olur. */
const ANAHTAR = "santiye.ornek";
let ornek: Veri | null | undefined;
const dinleyen = new Set<() => void>();
const ornekAl = () => { if (ornek === undefined) { try { ornek = JSON.parse(sessionStorage.getItem(ANAHTAR) ?? "null") as Veri | null; } catch { ornek = null; } } return ornek; };
const ornekKoy = (v: Veri | null) => { ornek = v; try { if (v) sessionStorage.setItem(ANAHTAR, JSON.stringify(v)); else sessionStorage.removeItem(ANAHTAR); } catch { /* Sayfa açık kaldıkça bellekten çalışır. */ } dinleyen.forEach((f) => f()); };
const dinle = (f: () => void) => { dinleyen.add(f); const birak = depo.dinle(f); return () => { dinleyen.delete(f); birak(); }; };
const ornekDegistir = (f: (v: Veri) => Veri) => { const v = ornekAl(); if (v) ornekKoy(f(v)); };
export const ornekAc = () => ornekKoy(ornekVeri());
export const ornekKapat = () => { const v = ornekAl(); if (!v) return; const f = v.defter.flatMap((g) => g.fotolar); if (f.length) void fotoSil(f).catch(() => {}); ornekKoy(null); };

export interface VeriDurumu { v: Veri; santiye: Santiye | null; ornekte: boolean; degistir: (f: (v: Veri) => Veri) => void }
/** Sunucuda ve ilk çizimde null döner; veri yalnızca tarayıcıdadır. gercek: örnek açıkken bile kullanıcının kendi kayıtlarını verir. */
export function useVeri(gercek = false): VeriDurumu | null {
  const v = useSyncExternalStore(dinle, () => (gercek ? null : ornekAl()) ?? depo.al(), () => null);
  if (!v) return null;
  const ornekte = v === ornek;
  return { v, santiye: v.santiyeler.find((s) => s.id === v.etkin) ?? null, ornekte, degistir: ornekte ? ornekDegistir : depo.degistir };
}
export const useKayitHatasi = () => useSyncExternalStore(depo.dinle, depo.hata, () => false);
