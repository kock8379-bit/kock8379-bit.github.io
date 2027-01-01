import { hakedisHesapla, kalemToplami } from "@santiye/core";
import type { Veri } from "@santiye/data";
/** İşveren sözleşmelerine göre yapılan iş ve toplam bedel, KDV hariç. Sözleşme yoksa var: false. */
export function ilerleme(v: Veri, santiyeId: string) {
  const sz = v.sozlesmeler.filter((s) => s.santiyeId === santiyeId && s.tur === "isveren"), kalem = v.kalemler.filter((k) => k.santiyeId === santiyeId);
  const bedel = sz.reduce((t, s) => t + kalem.reduce((a, k) => a + (k.id in s.fiyatlar ? kalemToplami(k.satirlar).net * s.fiyatlar[k.id]! : 0), 0), 0);
  const yapilan = sz.reduce((t, s) => { const h = v.hakedisler.filter((x) => x.sozlesmeId === s.id).sort((a, b) => a.no - b.no), x = h[h.length - 1]; return t + (x ? hakedisHesapla(x, s, v.kalemler, h[h.length - 2]).imalat : 0); }, 0);
  return { var: sz.length > 0, bedel, yapilan, oran: bedel ? (100 * yapilan) / bedel : 0 };
}
