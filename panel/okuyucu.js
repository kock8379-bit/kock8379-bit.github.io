// Büyük çizimler sayfayı dondurmasın diye dosya burada, ayrı iş parçacığında okunur.
import { coz } from './motor.js';
import { statikOku } from './statik.js';
import { ekOku } from './ek.js';
import { mimariOku } from './mimari.js';
import { protaOku } from './prota.js';
/** Hiç kat tanınmadıysa kullanıcıya söylenecek neden. */
const nedenBul = c => { const y = c.katman.flatMap(k => k.yazi).map(t => t.s); if (!y.length) return 'Çizimde okunabilen yazı yok. Kat başlıkları ve eleman adları çizgiye çevrilmiş olabilir.'; const b = y.find(s => /KALIP\s+PLAN|KOLON\s+APL/i.test(s.replace(/İ/g, 'I'))); return b ? `“${b.trim().slice(0, 60)}” başlığını gördüm ama eleman etiketlerinin yazım düzeni tanıdıklarımdan farklı.` : 'Çizimde kalıp planı, kolon aplikasyon planı veya mahal listesi başlığı bulamadım.'; };
let lib = null;
export async function isle(b, ad, de) {
  de('Okuyucu hazırlanıyor'); lib ||= import('./lib/libredwg-web.js').then(async m => ({ m, l: await m.LibreDwg.create(new URL('./lib', import.meta.url).href) })); const { m, l } = await lib;
  de('Dosya açılıyor'); const d = l.dwg_read_data(b, /dxf$/i.test(ad) ? m.Dwg_File_Type.DXF : m.Dwg_File_Type.DWG); if (!d) throw Error('acilmadi'); const j = l.convert(d); l.dwg_free(d);
  de('Katmanlar ölçülüyor'); const c = coz(j); if (!c.katman.length) throw Error('bos');
  de('Kat planları aranıyor'); let s = { birim: null, plan: [] }; try { const pr = protaOku(c); if (pr?.plan.length) s = pr; else { s = statikOku(c); de('Temel, merdiven ve demir okunuyor'); if (s.birim) s.plan.push(...ekOku(c, s.birim, s.plan)); } de('Mahaller okunuyor'); const m = mimariOku(c); if (m) { s.plan.push(...m.plan); s.mim = { tablo: m.tablo, kapiAd: m.kapiAd, tutan: m.tutan, etiketli: m.etiketli }; s.birim ||= m.birim; } } catch (e) { console.error(e); } if (!s.plan.length) s.neden = nedenBul(c); return { c, s };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async e => { try { self.postMessage({ sonuc: await isle(e.data.b, e.data.ad, t => self.postMessage({ durum: t })) }); } catch (h) { self.postMessage({ hata: String(h?.message || h) }); } };
