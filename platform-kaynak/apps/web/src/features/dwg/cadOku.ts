import type { CadCizim } from "@santiye/core";
import { dxfOku } from "@santiye/files";

/** DWG iki yoldan okunur: sunucu servisi veya tarayıcıdaki işçi (ikincisi GPL-3.0 kodu siteyle dağıtır). */
const SERVIS = process.env.NEXT_PUBLIC_DWG_SERVIS, ISCI = process.env.NEXT_PUBLIC_DWG_ISCI;
export const dwgAcilir = !!(SERVIS || ISCI);

export async function isciyleOku(d: File, kok: string): Promise<CadCizim> {
  const veri = await d.arrayBuffer(), isci = new Worker(`${kok}/isci.js`);
  try {
    return await new Promise<CadCizim>((tamam, red) => {
      isci.onmessage = (o: MessageEvent<{ cizim?: CadCizim; hata?: string }>) => (o.data.cizim ? tamam(o.data.cizim) : red(new Error(o.data.hata)));
      isci.onerror = () => red(new Error("Okuyucu başlatılamadı. Sayfayı yenileyip yeniden dene."));
      isci.postMessage({ ad: d.name, veri, kok }, [veri]);
    });
  } finally { isci.terminate(); }
}

export async function cadOku(dosya: File): Promise<CadCizim> {
  if (ISCI) return isciyleOku(dosya, new URL(ISCI, location.origin).href);
  if (/\.dxf$/i.test(dosya.name)) return dxfOku(await dosya.arrayBuffer());
  if (!SERVIS) throw new Error("DWG okuyucu henüz bağlı değil. AutoCAD'de DXF olarak kaydedip onu yükleyebilirsin.");
  let y: Response;
  try { y = await fetch(`${SERVIS}/oku`, { method: "POST", body: dosya }); } catch { throw new Error("DWG okuyucu servise ulaşılamadı. Bağlantını kontrol edip yeniden dene."); }
  const v = (await y.json()) as CadCizim & { hata?: string };
  if (!y.ok) throw new Error(v.hata ?? "Dosya okunamadı.");
  return v;
}
