"use client";
import { hakedisHesapla, kalemToplami, puantajOzeti, yerelTarih } from "@santiye/core";
import { ornekVeri } from "@santiye/data";
import { miktar, para, sayi } from "../../components/bicim.ts";
import { Bag } from "../../components/Kabuk.tsx";
import { useVeri } from "../../components/useVeri.ts";

export function PanelSayfasi() {
  const d = useVeri();
  if (!d) return <div className="min-h-96" />;
  if (!d.santiye) return (
    <div className="bg-sari text-[#141412]"><div className="kap grid min-h-[60vh] content-center gap-6 py-12">
      <h1 className="max-w-[16ch] sm:text-5xl">Çizimden hakedişe tek yerde</h1>
      <p className="max-w-[56ch] text-lg">DWG'den metraj çıkar, puantajı tut, hakedişi hazırla. Başlamak için şantiyeni ekle veya örnek şantiyeyi incele.</p>
      <div className="flex flex-wrap gap-3"><Bag b="santiyeler" className="dugme border-[#141412] bg-[#141412] text-white">Şantiye ekle</Bag>
        <button className="dugme border-[#141412]" onClick={() => d.degistir(() => ornekVeri())}>Örnek şantiyeyi aç</button></div>
    </div></div>);

  const { v, santiye } = d, sz = v.sozlesmeler.filter((s) => s.santiyeId === santiye.id);
  const son = sz.map((s) => {
    const h = v.hakedisler.filter((x) => x.sozlesmeId === s.id).sort((a, b) => a.no - b.no), x = h[h.length - 1];
    return { s, h: x, hepsi: h, r: x && hakedisHesapla(x, s, v.kalemler, h[h.length - 2]) };
  });
  const isv = son.filter((x) => x.s.tur === "isveren"), kalem = v.kalemler.filter((k) => k.santiyeId === santiye.id);
  const bedel = isv.reduce((t, { s }) => t + kalem.reduce((a, k) => a + (k.id in s.fiyatlar ? kalemToplami(k.satirlar).net * s.fiyatlar[k.id]! : 0), 0), 0);
  const yapilan = isv.reduce((t, x) => t + (x.r?.imalat ?? 0), 0);
  const bekleyen = (tur: string) => son.filter((x) => x.s.tur === tur).flatMap((x) => x.hepsi.map((h, i) => (h.durum === "onayli" ? hakedisHesapla(h, x.s, v.kalemler, x.hepsi[i - 1]).net : 0))).reduce((a, b) => a + b, 0);
  const bugun = yerelTarih(), ay = bugun.slice(0, 7), kisi = new Set(v.personel.filter((p) => p.santiyeId === santiye.id).map((p) => p.id));
  const kayit = Object.values(v.puantaj).filter((k) => kisi.has(k.personelId)), isc = puantajOzeti(kayit.filter((k) => k.tarih.startsWith(ay)), [], v.mesai);
  const bugunku = kayit.filter((k) => k.tarih === bugun), sahada = bugunku.filter((k) => k.gun > 0).length, aktif = v.personel.filter((p) => p.santiyeId === santiye.id && p.aktif).length;
  const satirlar = isv.flatMap((x) => x.r?.satirlar ?? []).filter((x) => x.metraj > 0);
  const isler = [
    ...(kalem.length ? [] : [["dwg", "Metraj henüz yok. Çizim yükle veya cetvele elle gir."]] as const),
    ...(kalem.some((k) => !k.pozNo) ? [["metraj", `${kalem.filter((k) => !k.pozNo).length} metraj kaleminin poz numarası boş.`]] as const : []),
    ...(aktif && bugunku.length < aktif ? [["puantaj", `Bugünün puantajında ${aktif - bugunku.length} kişi işaretlenmedi.`]] as const : []),
    ...son.filter((x) => x.h?.durum === "taslak").map((x) => ["hakedis", `${x.s.taraf}, ${x.h!.no} nolu hakediş taslak. Net ${para(x.r!.net)}.`] as const),
    ...(kalem.length && !sz.length ? [["hakedis", "Hakediş için sözleşme ekle."]] as const : []),
  ];
  const oran = bedel ? (100 * yapilan) / bedel : 0;

  return (
    <>
      <section className="bg-beton"><div className="kap py-8">
        <h1>{santiye.ad}</h1>
        <p className="mt-1 text-soluk">{[santiye.isveren, santiye.il].filter(Boolean).join(", ")}{santiye.ornek && ". Buradaki veriler örnektir, fiyatlar gerçek değildir."}</p>
        <div className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div><div className="text-sm text-soluk">Yapılan iş, KDV hariç</div><div className="text-4xl font-medium sm:text-5xl">{sayi(yapilan, 0)} TL</div>
            <div className="mt-3 h-3 bg-zemin" role="img" aria-label={`Sözleşme bedelinin yüzde ${sayi(oran, 1)} kadarı yapıldı`}><div className="h-full bg-murekkep" style={{ width: `${Math.min(100, oran)}%` }} /></div>
            <div className="mt-1 text-sm">{bedel ? `Metraja göre ${sayi(bedel, 0)} TL işin %${sayi(oran, 1)} kadarı` : "İşveren sözleşmesi eklenince ilerleme burada görünür."}</div></div>
          <div><div className="text-sm text-soluk">İşverenden beklenen</div><div className="text-2xl font-medium">{sayi(bekleyen("isveren"), 0)} TL</div><div className="mt-1 text-sm text-soluk">Taşerona ödenecek: {sayi(bekleyen("taseron"), 0)} TL. Onaylı, ödenmemiş hakedişler.</div></div>
          <div><div className="text-sm text-soluk">Bu ay işçilik</div><div className="text-2xl font-medium">{sayi(isc.brut, 0)} TL</div><div className="mt-1 text-sm text-soluk">{sayi(isc.gun, 1)} yevmiye. Bugün sahada {sahada} kişi.</div></div>
        </div></div></section>
      <div className="kap grid gap-10 py-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="ilerleme"><h2 id="ilerleme">İmalat ilerlemesi</h2>
          {satirlar.length ? <ul className="mt-3 grid gap-4">{satirlar.map((x) => { const y = (100 * x.miktar) / x.metraj; return (
            <li key={x.kalemId} title={`${x.tanim}: ${sayi(x.miktar)} / ${sayi(x.metraj)} ${x.birim}`}><div className="flex justify-between gap-4"><span>{x.tanim}</span><span className="whitespace-nowrap tabular-nums">%{sayi(y, 0)}</span></div>
              <div className="mt-1 h-2.5 bg-beton"><div className="h-full rounded-r bg-murekkep" style={{ width: `${Math.min(100, y)}%` }} /></div>
              <div className="mt-0.5 text-sm text-soluk tabular-nums">{sayi(x.miktar, x.birim === "adet" ? 0 : 2)} / {miktar(x.metraj, x.birim)}</div></li>); })}</ul> : <p className="mt-3 text-soluk">İşveren hakedişi hazırlandığında her imalatın ilerlemesi burada görünür.</p>}</section>
        <section aria-labelledby="isler"><h2 id="isler">Yapılacaklar</h2>
          <ul className="mt-3 border-t border-cizgi">{isler.length ? isler.map(([b, m], i) => <li key={i} className="border-b border-cizgi"><Bag b={b} className="flex min-h-14 items-center justify-between gap-4 py-2"><span>{m}</span><span aria-hidden="true">→</span></Bag></li>) : <li className="py-4 text-soluk">Bekleyen iş yok.</li>}</ul></section>
      </div>
    </>
  );
}
