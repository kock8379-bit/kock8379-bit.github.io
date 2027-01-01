"use client";
import { cezaHakedisi, hakedisHesapla, puantajOzeti, stokOzeti, talepDurumu, yerelTarih, type Disiplin } from "@santiye/core";
import { ornekVeri } from "@santiye/data";
import { miktar, para, sayi } from "../../components/bicim.ts";
import { Ikon } from "../../components/Ikon.tsx";
import { ilerleme } from "../../components/ilerleme.ts";
import { Bag, BOLUM_IKON, BOLUM_RENK } from "../../components/Kabuk.tsx";
import { Yapi } from "../../components/Yapi.tsx";
import { GunGrafik } from "./GunGrafik.tsx";
import { Baslik, Cubuk, Kart, KpiIzgara, KpiKarti } from "../../components/Kart.tsx";
import { useVeri } from "../../components/useVeri.ts";

const DIS: Record<Disiplin, [string, string]> = { kaba: ["Kaba inşaat", "renk-turuncu"], ince: ["İnce işler", "renk-mor"], elektrik: ["Elektrik", "renk-mavi"], mekanik: ["Mekanik", "renk-yesil"], diger: ["Diğer", "renk-sari"] };

export function PanelSayfasi() {
  const d = useVeri();
  if (!d) return <div className="min-h-96" />;
  if (!d.santiye) return (
    <div className="kap grid grid-cols-[minmax(0,1fr)] gap-4 py-6 sm:gap-5 sm:py-8">
      <section className="hero grid grid-cols-[minmax(0,1fr)] items-center gap-8 px-5 py-10 sm:px-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_420px]"><div className="grid gap-5">
        <h1 className="max-w-[16ch] font-bold sm:text-5xl">Şantiyen cebinde, işin yolunda</h1>
        <p className="max-w-[56ch] text-lg">Çizimden metrajı çıkar, ekibini takip et, hakedişini dakikalar içinde hazırla. Şantiyeni ekle, hemen başlayalım.</p>
        <div className="mt-2 flex flex-wrap gap-3"><Bag b="santiyeler" className="dugme dugme-ana">Şantiye ekle</Bag>
          <button className="dugme" onClick={() => d.degistir(() => ornekVeri())}>Örnek şantiyeyi aç</button></div></div>
        <Yapi oran={62} className="aspect-[8/5] w-full rounded-kart" />
      </section>
      <KpiIzgara>
        <KpiKarti b="santiyeler" ad="Şantiye" deger={null} not="Henüz şantiye yok" />
        <KpiKarti b="metraj" ad="Metraj kalemi" deger={null} not="Henüz metraj yok" />
        <KpiKarti b="hakedis" ad="Taslak hakediş" deger={null} not="Henüz hakediş yok" />
        <KpiKarti b="puantaj" ad="Bu ay işçilik" deger={null} not="Henüz puantaj yok" />
      </KpiIzgara>
    </div>);

  const { v, santiye } = d, sz = v.sozlesmeler.filter((s) => s.santiyeId === santiye.id);
  const son = sz.map((s) => {
    const h = v.hakedisler.filter((x) => x.sozlesmeId === s.id).sort((a, b) => a.no - b.no), x = h[h.length - 1];
    return { s, h: x, hepsi: h, r: x && hakedisHesapla(x, s, v.kalemler, h[h.length - 2]) };
  });
  const isv = son.filter((x) => x.s.tur === "isveren"), kalem = v.kalemler.filter((k) => k.santiyeId === santiye.id);
  const { bedel, yapilan, oran } = ilerleme(v, santiye.id);
  const bekleyen = (tur: string) => son.filter((x) => x.s.tur === tur).flatMap((x) => x.hepsi.map((h, i) => (h.durum === "onayli" ? hakedisHesapla(h, x.s, v.kalemler, x.hepsi[i - 1]).net : 0))).reduce((a, b) => a + b, 0);
  const bugun = yerelTarih(), ay = bugun.slice(0, 7), kisi = new Set(v.personel.filter((p) => p.santiyeId === santiye.id).map((p) => p.id));
  const kayit = Object.values(v.puantaj).filter((k) => kisi.has(k.personelId)), isc = puantajOzeti(kayit.filter((k) => k.tarih.startsWith(ay)), [], v.mesai);
  const bugunku = kayit.filter((k) => k.tarih === bugun), sahada = bugunku.filter((k) => k.gun > 0).length, aktif = v.personel.filter((p) => p.santiyeId === santiye.id && p.aktif).length;
  const satirlar = isv.flatMap((x) => x.r?.satirlar ?? []).filter((x) => x.metraj > 0);
  const acikTalep = v.talepler.filter((t) => t.santiyeId === santiye.id && ["talep", "teklif"].includes(talepDurumu(t, v.stok))).length;
  const bekleyenCeza = v.cezalar.filter((c) => sz.some((s) => s.id === c.sozlesmeId) && !cezaHakedisi(c, v.hakedisler)).length;
  const isler = [
    ...(kalem.length ? [] : [["dwg", "Metraj henüz yok. Çizim yükle veya cetvele elle gir."]] as const),
    ...(kalem.some((k) => !k.pozNo) ? [["metraj", `${kalem.filter((k) => !k.pozNo).length} metraj kaleminin poz numarası boş.`]] as const : []),
    ...(aktif && bugunku.length < aktif ? [["puantaj", `Bugünün puantajında ${aktif - bugunku.length} kişi işaretlenmedi.`]] as const : []),
    ...son.filter((x) => x.h?.durum === "taslak").map((x) => ["hakedis", `${x.s.taraf}, ${x.h!.no} nolu hakediş taslak. Net ${para(x.r!.net)}.`] as const),
    ...v.malzemeler.filter((m) => m.santiyeId === santiye.id && m.kritik > 0 && stokOzeti(m.id, v.stok).kalan <= m.kritik).map((m) => ["depo", `${m.ad} azaldı, ${sayi(stokOzeti(m.id, v.stok).kalan)} ${m.birim} kaldı.`] as const),
    ...(acikTalep ? [["depo", `${acikTalep} malzeme talebi sipariş bekliyor.`]] as const : []),
    ...(bekleyenCeza ? [["taseron", `${bekleyenCeza} taşeron cezası hakedişe işlenmedi.`]] as const : []),
    ...(kalem.length && !v.defter.some((g) => g.santiyeId === santiye.id && g.tarih === bugun) ? [["defter", "Bugünün şantiye defteri boş."]] as const : []),
    ...(kalem.length && !sz.length ? [["hakedis", "Hakediş için sözleşme ekle."]] as const : []),
  ];
  const saat = new Date().getHours(), selam = saat < 5 ? "İyi geceler" : saat < 12 ? "Günaydın" : saat < 18 ? "İyi günler" : "İyi akşamlar", disiplin = new Map(kalem.map((k) => [k.id, k.disiplin]));
  const buAy = kayit.filter((k) => k.tarih.startsWith(ay)), hepsi = son.flatMap((x) => x.hepsi), taslak = hepsi.filter((h) => h.durum === "taslak").length;

  return (
    <div className="kap grid grid-cols-[minmax(0,1fr)] gap-4 py-6 sm:gap-5 sm:py-8">
      <Kart as="section" aria-labelledby="ozet" className="grid grid-cols-[minmax(0,1fr)] overflow-hidden p-0! lg:grid-cols-[minmax(0,1fr)_400px]"><Yapi oran={oran} className="h-52 w-full sm:h-64 lg:order-2 lg:h-full lg:min-h-72" /><div className="kart-renk renk-sari p-5 sm:p-8">
        <p className="text-lg font-medium">{selam}, {sahada ? `bugün ${sahada} kişi sahada` : "hayırlı işler"} 👷</p><h1 id="ozet" className="mt-1 font-bold">{santiye.ad}</h1>
        <p className="mt-1 text-soluk">{[santiye.isveren, santiye.il].filter(Boolean).join(", ")}{santiye.ornek && ". Buradaki veriler örnektir, fiyatlar gerçek değildir."}</p>
        <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div><div className="etiket">Yapılan iş, KDV hariç</div><div className="text-4xl font-bold tabular-nums sm:text-5xl">{isv.length ? `${sayi(yapilan, 0)} TL` : "–"}</div>
            {bedel > 0 && <div className="renk-yesil"><Cubuk oran={oran} className="mt-3 h-4" /></div>}
            <div className="mt-2 text-sm text-soluk">{bedel ? `${sayi(bedel, 0)} TL'lik işin %${sayi(oran, 1)} kadarı tamam.` : "İşveren sözleşmesi eklenince ilerleme burada görünür."}</div></div>
          <dl className="grid grid-cols-2 content-start gap-4 border-t border-cizgi pt-5 md:grid-cols-1 md:border-t-0 md:border-l md:pt-0 md:pl-8">
            {([["İşverenden beklenen", "isveren"], ["Taşerona ödenecek", "taseron"]] as const).map(([a, tur]) => <div key={tur}><dt className="etiket">{a}</dt><dd className="text-xl font-medium tabular-nums sm:text-2xl">{sz.some((x) => x.tur === tur) ? `${sayi(bekleyen(tur), 0)} TL` : "–"}</dd></div>)}
            <p className="col-span-full text-sm text-soluk">Onaylı, ödenmemiş hakedişler.</p></dl>
        </div></div></Kart>
      <KpiIzgara>
        <KpiKarti b="santiyeler" ad="Şantiye" deger={`${v.santiyeler.length}`} not="Kayıtlı şantiye" />
        <KpiKarti b="metraj" ad="Metraj kalemi" deger={kalem.length ? `${kalem.length}` : null} not={kalem.length ? "Bu şantiyede" : "Henüz metraj yok"} />
        <KpiKarti b="hakedis" ad="Taslak hakediş" deger={hepsi.length ? `${taslak}` : null} not={hepsi.length ? "Onay bekliyor" : "Henüz hakediş yok"} />
        <KpiKarti b="puantaj" ad="Bu ay işçilik" deger={buAy.length ? `${sayi(isc.brut, 0)} TL` : null} not={buAy.length ? `${sayi(isc.gun, 1)} yevmiye. Bugün sahada ${sahada} kişi.` : "Bu ay puantaj yok"} />
      </KpiIzgara>
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Kart as="section" aria-labelledby="ilerleme"><Baslik ikon="metraj" id="ilerleme" alt="Her imalatın ne kadarı bitti, tek bakışta gör.">İşler nasıl gidiyor?</Baslik>
          {satirlar.length ? <ul className="mt-4 grid gap-4">{satirlar.map((x) => { const y = (100 * x.miktar) / x.metraj, ds = disiplin.get(x.kalemId) ?? "diger"; return (
            <li key={x.kalemId} className={`flex items-center gap-3 ${DIS[ds][1]}`} title={`${x.tanim}: ${sayi(x.miktar)} / ${sayi(x.metraj)} ${x.birim}`}><span className="grid h-11 w-11 flex-none place-items-center rounded-dugme bg-(--renk-acik)"><Ikon ad={ds} boy={24} /></span><div className="min-w-0 flex-1"><div className="flex justify-between gap-4"><span>{x.tanim}</span><span className="font-medium whitespace-nowrap tabular-nums">%{sayi(y, 0)}</span></div>
              <Cubuk oran={y} className="mt-1.5 h-2.5" />
              <div className="mt-1 text-sm text-soluk tabular-nums">{sayi(x.miktar, x.birim === "adet" ? 0 : 2)} / {miktar(x.metraj, x.birim)}, {DIS[ds][0].toLocaleLowerCase("tr")}</div></div></li>); })}</ul> : <p className="mt-3 text-soluk">İşveren hakedişi hazırlandığında her imalatın ilerlemesi burada görünür.</p>}</Kart>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5"><Kart as="section" aria-labelledby="isler"><div className="renk-turuncu"><Baslik ikon="liste" id="isler" alt="Satıra dokun, ilgili ekran açılsın.">Seni bekleyen işler</Baslik></div>
          <ul className="mt-2">{isler.length ? isler.map(([b, m], i) => <li key={i} className="border-b border-cizgi last:border-0"><Bag b={b} className="flex min-h-14 items-center justify-between gap-4 py-2"><span className="flex min-w-0 items-center gap-3"><span className={`ikon-kutu h-9 w-9 ${BOLUM_RENK[b]}`}><Ikon ad={BOLUM_IKON[b]} /></span><span>{m}</span></span><span aria-hidden="true">→</span></Bag></li>) : <li className="py-3 text-soluk">Her şey yolunda, bekleyen iş yok. Kolay gelsin!</li>}</ul></Kart>
          {kayit.length > 0 && <GunGrafik kayit={kayit} bugun={bugun} />}</div>
      </div>
    </div>
  );
}
