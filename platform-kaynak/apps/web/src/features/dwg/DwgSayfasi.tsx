"use client";
import {
  METRE, YONTEMLER, birimTahmin, icmal, metrajCikar, olc, planKutusu, varsayilanAyar,
  type Ayar, type BirimAdi, type BirimTahmini, type BoslukAyari, type CadCizim, type KatmanAyari, type Nesne, type Yontem,
} from "@santiye/core";
import { cizimdenAktar } from "@santiye/data";
import { useEffect, useMemo, useRef, useState } from "react";
import { miktar, sayi } from "../../components/bicim.ts";
import { Ikon } from "../../components/Ikon.tsx";
import { Bag, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BilgiNotu, Kart } from "../../components/Kart.tsx";
import { useVeri } from "../../components/useVeri.ts";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { CizimTuvali } from "./CizimTuvali.tsx";

/** kat: yalnızca örnek projenin çiziminde doludur. */
interface Acik { dosya: string; cizim: CadCizim; nesneler: Nesne[]; tahmin: BirimTahmini; kat?: string }
export interface KatPlani { ad: string; cizim: CadCizim }
interface Props { oku: (d: File) => Promise<CadCizim>; ornek?: () => Promise<File>; ornekProje?: () => Promise<KatPlani[]>; not?: string }
const ILK_KAT = "Zemin";

export function DwgSayfasi({ oku, ornek, ornekProje, not }: Props) {
  const veri = useVeri(), { git } = useOrtam();
  const [acikHam, setAcik] = useState<Acik | null>(null), [katlar, setKatlar] = useState<KatPlani[]>([]);
  const ornekte = !!veri?.ornekte, acik = acikHam?.kat && !ornekte ? null : acikHam;
  const [ayar, setAyar] = useState<Ayar | null>(null);
  const [durum, setDurum] = useState<"bos" | "okunuyor">("bos");
  const [hata, setHata] = useState<string | null>(null);
  const [secili, setSecili] = useState<string | null>(null);
  const [hepsi, setHepsi] = useState(false), [uzerinde, setUzerinde] = useState(false);
  const girdi = useRef<HTMLInputElement>(null);

  const yerlestir = (dosya: string, cizim: CadCizim, kat?: string) => {
    const { nesneler, kesildi } = olc(cizim);
    if (!nesneler.length) throw new Error("Model alanında çizim yok. Çizim kâğıt (layout) alanında olabilir.");
    const tahmin = birimTahmin(cizim, nesneler);
    let a = varsayilanAyar(cizim, nesneler, METRE[tahmin.oneri]);
    // Örnek projede ölçülecek çizgisi olmayan katmanlar baştan kapalı gelir; kullanıcının kendi çiziminde uyarı olarak görünür.
    if (kat) { const o = metrajCikar(cizim, nesneler, a).olcumler; a = { ...a, katmanlar: a.katmanlar.map((k) => (k.dahil && !o[k.ad]?.deger ? { ...k, dahil: false } : k)).sort((x, y) => Number(y.dahil) - Number(x.dahil)) }; }
    setAcik({ dosya, cizim, nesneler, tahmin, kat }); setAyar(a); setSecili(null);
    setHata(kesildi ? "Çizim çok büyük, tamamı açılamadı. Metraj eksik çıkar; gereksiz blokları silip yeniden yükle." : null);
  };
  const katAc = (k: KatPlani) => yerlestir(`Örnek proje, ${k.ad === "Çatı" ? "çatı planı" : `${k.ad.toLocaleLowerCase("tr")}${/kat/.test(k.ad) ? "" : " kat"} planı`}`, k.cizim, k.ad);

  const proje = useRef(ornekProje), kat = useRef(katAc), sira = useRef(0);
  useEffect(() => { kat.current = katAc; });
  useEffect(() => {
    if (!ornekte || !proje.current) return;
    const no = ++sira.current;
    setDurum("okunuyor");
    proje.current().then((l) => { if (no !== sira.current) return; setKatlar(l); kat.current(l.find((k) => k.ad === ILK_KAT) ?? l[0]!); setDurum("bos"); })
      .catch(() => { if (no === sira.current) { setHata("Örnek projenin çizimi yüklenemedi. Sayfayı yenileyip yeniden dene."); setDurum("bos"); } });
    return () => { sira.current++; setDurum("bos"); };
  }, [ornekte]);

  const ac = async (al: () => Promise<File> | File) => {
    sira.current++; setDurum("okunuyor"); setHata(null);
    try {
      const d = await al();
      if (!/\.(dwg|dxf)$/i.test(d.name)) throw new Error("Yalnızca .dwg ve .dxf dosyası açılır.");
      yerlestir(d.name, await oku(d));
    } catch (h) { setHata(h instanceof Error ? h.message : "Dosya okunamadı."); }
    setDurum("bos");
  };

  const sonuc = useMemo(() => (acik && ayar ? metrajCikar(acik.cizim, acik.nesneler, ayar) : null), [acik, ayar]);
  const dahil = useMemo(() => new Set(ayar?.katmanlar.filter((k) => k.dahil && k.yontem !== "yok").map((k) => k.ad)), [ayar]);
  const gizli = useMemo(() => new Set(ayar?.katmanlar.filter((k) => k.kapali && !k.dahil).map((k) => k.ad)), [ayar]);
  const yukle = (
    <input ref={girdi} id="dosya" type="file" accept=".dwg,.dxf" className="sr-only" tabIndex={-1} aria-hidden="true"
      onChange={(o) => { const d = o.target.files?.[0]; o.target.value = ""; if (d) void ac(() => d); }} />
  );
  const hataKutusu = hata && <BilgiNotu hata role="alert" className="mt-4">{hata}</BilgiNotu>;

  if (!acik || !ayar || !sonuc) return (
    <div className="kap py-8">
      <Ust ikon="cizim" baslik="DWG'den metraj" />
      <Kart className="kart-birak mt-6 grid min-h-80 place-content-center justify-items-center gap-5 text-center" data-uzerinde={uzerinde || undefined}
        onDragOver={(o) => { o.preventDefault(); setUzerinde(true); }} onDragLeave={(o) => { if (!o.currentTarget.contains(o.relatedTarget as Node | null)) setUzerinde(false); }}
        onDrop={(o) => { o.preventDefault(); setUzerinde(false); const d = o.dataTransfer.files[0]; if (d) void ac(() => d); }}>
        {durum === "okunuyor" ? <p role="status" className="text-lg">Çizim okunuyor…</p> : <>
          <span className="ikon-kutu mb-3 h-14 w-14"><Ikon ad="cizim" boy={30} /></span>
          <p className="text-xl font-medium">{uzerinde ? "Bırak, çizim açılsın" : "Çizimini buraya bırak, metrajı çıksın"}</p>
          <p className="-mt-3 text-soluk">DWG ve DXF dosyaları açılır.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button className="dugme dugme-ana" onClick={() => girdi.current?.click()}>Dosya seç</button>
            {ornek && <button className="dugme" onClick={() => void ac(ornek)}>Örnek planı aç</button>}
          </div></>}
      </Kart>
      {yukle}{hataKutusu}{not && <p className="mt-4 max-w-[70ch] text-sm text-soluk">{not}</p>}
    </div>
  );

  const birim = (Object.keys(METRE) as BirimAdi[]).find((b) => METRE[b] === ayar.olcek)!;
  const kutu = planKutusu(acik.nesneler.filter((n) => dahil.has(n.katman))) ?? planKutusu(acik.nesneler);
  const katmanDegis = (ad: string, d: Partial<KatmanAyari>) => setAyar({ ...ayar, katmanlar: ayar.katmanlar.map((k) => (k.ad === ad ? { ...k, ...d } : k)) });
  const boslukDegis = (blok: string, d: Partial<BoslukAyari>) => setAyar({ ...ayar, bosluklar: ayar.bosluklar.map((b) => (b.blok === blok ? { ...b, ...d } : b)) });
  const gorunen = ayar.katmanlar.filter((k) => hepsi || k.dahil || k.ad === secili);
  const satirlar = icmal(sonuc.kalemler);

  return (
    <>
      <div className="kap flex flex-wrap items-end justify-between gap-4 py-6">
        <div><h1 className="break-words">{acik.dosya}</h1>
          <p className="mt-1 text-soluk">{acik.nesneler.length.toLocaleString("tr-TR")} nesne, {ayar.katmanlar.length} katman{kutu && `, plan ${sayi((kutu[2] - kutu[0]) * ayar.olcek)} × ${sayi((kutu[3] - kutu[1]) * ayar.olcek)} m`}</p></div>
        <button className="dugme" disabled={durum === "okunuyor"} onClick={() => girdi.current?.click()}>{durum === "okunuyor" ? "Okunuyor…" : "Başka dosya aç"}</button>
        {yukle}
        {ornekte && katlar.length > 0 && <div className="min-w-0 basis-full">
          <nav className="flex flex-wrap gap-2" aria-label="Örnek projenin katları">{katlar.map((k) => <button key={k.ad} aria-pressed={k.ad === acik.kat} className={`min-h-11 flex-none rounded-dugme border px-4 ${k.ad === acik.kat ? "border-murekkep bg-murekkep text-yuzey" : "border-girdi bg-yuzey"}`} onClick={() => katAc(k)}>{k.ad}</button>)}</nav>
          {acik.kat && <p className="mt-3 max-w-[80ch] text-sm text-soluk">Örnek projenin gerçek mimari planı. Antet çıkarıldı; kapı yüksekliği 220 cm kabul edildi.</p>}
        </div>}
      </div>
      {hata && <div className="kap pb-4">{hataKutusu}</div>}

      <div className="kap"><Kart as="section" aria-label="Ölçek ve yükseklik">
        <div className="grid items-end gap-x-6 gap-y-4 sm:grid-cols-3">
          <label className="block"><span className="etiket">Çizim birimi</span>
            <select id="birim" value={birim} onChange={(o) => setAyar({ ...ayar, olcek: METRE[o.target.value as BirimAdi] })}>
              <option value="mm">Milimetre</option><option value="cm">Santimetre</option><option value="m">Metre</option>
            </select></label>
          <label className="block"><span className="etiket">Duvar / kolon yüksekliği (m)</span>
            <SayiGirdi olcu id="yukseklik" etiket="Duvar ve kolon yüksekliği, metre" deger={ayar.katYuksekligi} degis={(v) => v !== null && setAyar({ ...ayar, katYuksekligi: v })} /></label>
          <label className="block"><span className="etiket">Bundan küçük boşluğu düşme (m²)</span>
            <SayiGirdi olcu id="minha" etiket="Minha sınırı, metrekare" deger={ayar.minhaSiniri} degis={(v) => setAyar({ ...ayar, minhaSiniri: v ?? 0 })} /></label>
          <p className="text-sm sm:col-span-3">
            {acik.tahmin.dosyadaki && acik.tahmin.dosyadaki !== acik.tahmin.oneri && <strong className="font-medium">Dosyada {acik.tahmin.dosyadaki} yazıyor ama çizim {acik.tahmin.oneri} görünüyor. </strong>}
            {acik.tahmin.gerekce} Plan boyu yukarıdaki gibi değilse birimi değiştir.</p>
        </div>
      </Kart></div>

      <div className="kap grid items-start gap-4 py-4 sm:gap-5 sm:py-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <CizimTuvali nesneler={acik.nesneler} dahil={dahil} gizli={gizli} secili={secili} sec={setSecili} />
          <p className="mt-2 text-sm text-soluk">{secili ? <>Seçili katman: <strong className="font-medium text-murekkep">{secili}</strong></> : "Bir çizgiye dokun, katmanı sarı görünsün. Soluk çizgiler metraja girmez."}</p>
        </div>
        <Kart as="section" aria-labelledby="katman-baslik">
          <div className="flex items-center justify-between gap-3"><Baslik id="katman-baslik" ikon="katman">Katmanlar</Baslik>
            <button className="baglanti" onClick={() => setHepsi(!hepsi)}>{hepsi ? "Yalnız metraja girenler" : `Hepsini göster (${ayar.katmanlar.length})`}</button></div>
          <ul className="mt-2 border-t border-cizgi lg:max-h-[470px] lg:overflow-y-auto">
            {gorunen.map((k) => {
              const o = sonuc.olcumler[k.ad], kalin = k.yontem === "hacim" || k.yontem === "duvarTek";
              return (
                <li key={k.ad} className={`border-b border-cizgi py-3 ${k.ad === secili ? "bg-beton" : ""}`}>
                  <div className="flex items-center gap-1">
                    <label className="-my-1 -ml-3 grid h-11 w-11 flex-none cursor-pointer place-items-center"><input type="checkbox" checked={k.dahil && k.yontem !== "yok"} aria-label={`${k.ad} metraja girsin`} onChange={(e) => katmanDegis(k.ad, { dahil: e.target.checked, ...(e.target.checked && k.yontem === "yok" ? { yontem: "uzunluk" as Yontem } : {}) })} /></label>
                    <button className="min-h-11 flex-1 break-words text-left font-medium" aria-pressed={k.ad === secili} onClick={() => setSecili(k.ad === secili ? null : k.ad)}>{k.ad}{k.kapali && <span className="font-normal text-soluk"> (kapalı)</span>}</button>
                    <span className="whitespace-nowrap tabular-nums">{k.dahil && o ? miktar(o.deger, o.birim) : ""}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 pl-8">
                    <select className="max-w-64 grow basis-44" aria-label={`${k.ad} ölçüm yöntemi`} value={k.dahil ? k.yontem : "yok"} onChange={(e) => { const y = e.target.value as Yontem; katmanDegis(k.ad, { yontem: y, dahil: y !== "yok" }); }}>
                      {(Object.keys(YONTEMLER) as Yontem[]).map((y) => <option key={y} value={y}>{YONTEMLER[y].ad}</option>)}
                    </select>
                    {k.dahil && kalin && <label className="flex items-center gap-2 text-sm">Kalınlık (cm)<span className="w-20"><SayiGirdi olcu etiket={`${k.ad} kalınlığı, santimetre`} deger={k.kalinlik === null ? null : Math.round(k.kalinlik * 1000) / 10} degis={(v) => katmanDegis(k.ad, { kalinlik: v === null ? null : v / 100 })} /></span></label>}
                    {k.dahil && k.yontem.startsWith("duvar") && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={k.siva} onChange={(e) => katmanDegis(k.ad, { siva: e.target.checked })} />Sıva/boya da çıkar</label>}
                  </div>
                </li>);
            })}
          </ul>
          <label className="mt-3 flex min-h-11 items-center gap-3"><input id="blokici" type="checkbox" checked={ayar.blokIciOlc} onChange={(e) => setAyar({ ...ayar, blokIciOlc: e.target.checked })} />Blok içini de ölç (plan blok veya xref ise)</label>
        </Kart>
      </div>

      {sonuc.uyarilar.length > 0 && <div className="kap pb-4 sm:pb-5"><Kart as="section" className="pb-2 sm:pb-3" aria-labelledby="uyari-baslik">
        <Baslik id="uyari-baslik" ikon="uyari" alt="Metrajı aktarmadan önce bunları kontrol et.">Bir göz at</Baslik>
        <ul className="mt-2">
          {sonuc.uyarilar.map((u, i) => <li key={i} className="flex min-h-11 flex-wrap items-center gap-x-2 border-b border-cizgi py-1 last:border-0">
            <strong className={`font-medium ${u.seviye === "hata" ? "text-kirmizi" : u.seviye === "bilgi" ? "text-soluk" : ""}`}>{{ hata: "Eksik", dikkat: "Dikkat", bilgi: "Bilgi" }[u.seviye]}</strong>
            {u.katman && <button className="baglanti" onClick={() => setSecili(u.katman!)}>{u.katman}</button>}<span className="basis-64 grow">{u.metin}</span></li>)}
        </ul></Kart></div>}

      {ayar.bosluklar.length > 0 && <div className="kap pb-4 sm:pb-5"><Kart as="section" aria-labelledby="bosluk-baslik">
        <Baslik id="bosluk-baslik" ikon="cizim">Kapı ve pencere boşlukları</Baslik>
        <p className="mt-1 text-sm text-soluk">Ölçü blok adından okunur. Boş kalan ölçüyü gir, yoksa duvardan düşülmez.</p>
        <ul className="mt-3 grid gap-x-8 border-t border-cizgi sm:grid-cols-2">
          {ayar.bosluklar.map((b) => <li key={b.blok} className="grid grid-cols-[minmax(0,1fr)_5rem_5rem] items-end gap-3 border-b border-cizgi py-3">
            <div><div className="break-words font-medium">{b.blok}</div><label className="flex min-h-11 items-center gap-2 text-sm text-soluk"><input type="checkbox" checked={b.dus} onChange={(e) => boslukDegis(b.blok, { dus: e.target.checked })} />{b.adet} adet, duvardan düş</label></div>
            <label><span className="etiket">En (m)</span><SayiGirdi olcu etiket={`${b.blok} eni`} deger={b.en} degis={(v) => boslukDegis(b.blok, { en: v })} /></label>
            <label><span className="etiket">Yük. (m)</span><SayiGirdi olcu etiket={`${b.blok} yüksekliği`} deger={b.yukseklik} degis={(v) => boslukDegis(b.blok, { yukseklik: v })} /></label>
          </li>)}
        </ul></Kart></div>}

      <div className="kap pb-8">
        <Kart as="section" serit="sari" aria-labelledby="sonuc-baslik">
          <Baslik id="sonuc-baslik" ikon="metraj">Çıkan metraj</Baslik>
          {satirlar.length === 0 ? <p className="mt-3">Henüz kalem yok. Yukarıdan bir katman seçip ölçüm yöntemini belirle.</p> : <>
            <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse tabular-nums">
              <thead><tr className="border-b border-murekkep text-left text-sm"><th className="py-2 pr-3 font-medium">İmalat</th><th className="hidden px-3 text-right font-medium sm:table-cell">Brüt</th><th className="hidden px-3 text-right sm:table-cell font-medium">Minha</th><th className="pl-3 text-right font-medium">Net</th></tr></thead>
              <tbody>{satirlar.map((s, i) => <tr key={i} className="border-b border-cizgi"><td className="py-2.5 pr-3">{s.tanim}{s.minha > 0 && <span className="block text-sm text-soluk sm:hidden">{sayi(s.ilave)} − {sayi(s.minha)}</span>}</td><td className="hidden px-3 text-right sm:table-cell">{sayi(s.ilave, s.birim === "adet" ? 0 : 2)}</td><td className="hidden px-3 text-right sm:table-cell">{s.minha ? `−${sayi(s.minha)}` : ""}</td><td className="whitespace-nowrap pl-3 text-right font-medium">{miktar(s.net, s.birim)}</td></tr>)}</tbody>
            </table></div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              {veri?.santiye ? <button className="dugme dugme-ana" onClick={() => { const id = veri.santiye!.id; veri.degistir((v) => cizimdenAktar(v, id, acik.dosya, sonuc.kalemler)); git("metraj"); }}>{veri.santiye.ad} metrajına aktar</button>
                : <Bag b="santiyeler" className="dugme dugme-ana">Aktarmak için şantiye ekle</Bag>}
              <span className="max-w-[46ch] text-sm text-soluk">Bu çizimi daha önce aktardıysan eski satırları yenilenir, poz numaraları kalır.</span>
            </div></>}
        </Kart>
      </div>
    </>
  );
}
