/** Maketin durumu. Köprünün üç aşaması 0-1 arasıdır: ayaklar, tabliye, yol ve korkuluk. */
export interface Hedef { saat: number; ayak: number; tabliye: number; bitis: number; kisi: number; kamyon: number; stok: number; plan: number; aci: number }
const sik = (x: number) => Math.min(1, Math.max(0, x));
/** Yapılan iş yüzdesinden köprünün hali: önce ayaklar, sonra tabliye, en son yol. Yakalar ancak işin sonunda birleşir. */
export const oranla = (oran: number) => ({ ayak: sik(oran / 30), tabliye: sik((oran - 20) / 72), bitis: sik((oran - 92) / 8) });
