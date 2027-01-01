/** Maketin durumu. Katlar 0-5 arası, kesirli olabilir. */
export interface Hedef { saat: number; kat: number; duvar: number; boya: number; kisi: number; kamyon: number; stok: number; plan: number; aci: number }
export const KAT = 5;
/** Yapılan iş yüzdesinden maketin hali: iskelet önden gider, duvar ve boya arkadan gelir. */
export const oranla = (oran: number) => { const o = (Math.min(100, Math.max(0, oran)) / 100) * KAT; return { kat: o > 0 ? Math.min(KAT, o + 1.2) : 0, duvar: o, boya: o >= KAT ? KAT : Math.max(0, o - 0.6) }; };
