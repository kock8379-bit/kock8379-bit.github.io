/** Puantaj: gün, mesai, yevmiye ve avans hesabı. */
import Decimal from "decimal.js";
import { yuvarla } from "./metraj.ts";

export interface Personel { id: string; santiyeId: string; ad: string; gorev: string; ekip: string; yevmiye: number; aktif: boolean }
/** Yevmiye kayda kopyalanır; sonraki zam geçmiş günleri değiştirmez. */
export interface PuantajKaydi { personelId: string; tarih: string; gun: 0 | 0.5 | 1; mesai: number; yevmiye: number }
export interface Avans { id: string; personelId: string; tarih: string; tutar: number }
export interface MesaiKurali { gunlukSaat: number; katsayi: number }

export interface PuantajOzeti { gun: number; mesai: number; gunTutari: number; mesaiTutari: number; brut: number; avans: number; kalan: number }

export function puantajOzeti(kayitlar: PuantajKaydi[], avanslar: Avans[], k: MesaiKurali): PuantajOzeti {
  let gun = new Decimal(0), mesai = new Decimal(0), gt = new Decimal(0), mt = new Decimal(0);
  for (const r of kayitlar) {
    gun = gun.plus(r.gun); mesai = mesai.plus(r.mesai);
    gt = gt.plus(new Decimal(r.yevmiye).times(r.gun));
    if (k.gunlukSaat > 0) mt = mt.plus(new Decimal(r.yevmiye).div(k.gunlukSaat).times(k.katsayi).times(r.mesai));
  }
  const av = avanslar.reduce((a, x) => a.plus(x.tutar), new Decimal(0));
  const gunTutari = yuvarla(gt), mesaiTutari = yuvarla(mt), brut = yuvarla(new Decimal(gunTutari).plus(mesaiTutari)), avans = yuvarla(av);
  return { gun: gun.toNumber(), mesai: mesai.toNumber(), gunTutari, mesaiTutari, brut, avans, kalan: yuvarla(new Decimal(brut).minus(avans)) };
}

export const ayGunleri = (ay: string): string[] => {
  const [y, a] = ay.split("-").map(Number) as [number, number];
  return Array.from({ length: new Date(y, a, 0).getDate() }, (_, i) => `${ay}-${String(i + 1).padStart(2, "0")}`);
};
export const yerelTarih = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
