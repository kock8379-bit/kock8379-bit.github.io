/** Maketin durumu. is: sitenin tamamlanan kısmı, 0-1. */
export interface Hedef { saat: number; is: number; kisi: number; kamyon: number; stok: number; plan: number; aci: number }
const sik = (x: number) => Math.min(1, Math.max(0, x));
/** Blokların kat sayısı, soldan sağa A, B, C, D. */
export const KATLAR = [5, 7, 6, 4];
/** Bloklar sırayla başlar, %92'de hepsi biter. Bir bloğun tamamlanan kısmı, 0-1. */
export const blokIs = (is: number, i: number) => sik((is / 0.92 - i * 0.12) / 0.64);
/** Havuz, park ve yol işin sonunda açılır, 0-1. */
export const cevreIs = (is: number) => sik((is - 0.92) / 0.08);
