import { LibreDwg, type LibreDwgEx } from "@mlightcad/libredwg-web";
import { dxfOku } from "@santiye/files";
import { dwgOku } from "@santiye/dwg-okuyucu";

let k: Promise<LibreDwgEx> | null = null;
self.onmessage = async (o: MessageEvent<{ ad: string; veri: ArrayBuffer; kok: string }>) => {
  try {
    const { ad, veri, kok } = o.data;
    if (/\.dxf$/i.test(ad)) return self.postMessage({ cizim: dxfOku(veri) });
    k ??= LibreDwg.create(kok);
    let kut: LibreDwgEx;
    try { kut = await k; } catch { k = null; throw new Error("DWG okuyucu yüklenemedi. Sayfayı yenileyip yeniden dene."); }
    self.postMessage({ cizim: dwgOku(kut, veri) });
  } catch (h) { self.postMessage({ hata: h instanceof Error ? h.message : "Dosya okunamadı." }); }
};
