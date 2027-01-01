"use client";
import { icmal, kalemToplami, satirMiktari, yuvarla, type Birim, type MetrajKalemi, type MetrajSatiri } from "@santiye/core";
import { kimlik, type SantiyeKalemi } from "@santiye/data";
import { useState } from "react";
import { hucre, indir, miktar, sayi, trMetin as tr } from "../../components/bicim.ts";
import { Bag, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BosDurum, Kart } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { useVeri } from "../../components/useVeri.ts";

const BIRIMLER: Birim[] = ["m²", "m³", "m", "adet", "kg", "ton"];
const bosSatir = (tur: MetrajSatiri["tur"] = "ilave"): MetrajSatiri => ({ id: kimlik(), aciklama: "", tur, adet: 1, en: null, boy: null, yukseklik: null, kaynak: "elle" });
const OLCULER = [["adet", "Adet"], ["en", "En"], ["boy", "Boy"], ["yukseklik", "Yükseklik"]] as const;

function tablo(kalemler: MetrajKalemi[], ayrac: string) {
  const s = [["Poz No", "İmalat", "Açıklama", "Tür", "Adet", "En", "Boy", "Yükseklik", "Miktar", "Birim"]];
  for (const k of kalemler) {
    for (const r of k.satirlar) s.push([hucre(k.pozNo), hucre(k.tanim), hucre(r.aciklama), r.tur === "minha" ? "Minha" : "İlave", tr(r.adet), tr(r.en), tr(r.boy), tr(r.yukseklik), tr(satirMiktari(r)), k.birim]);
    s.push([hucre(k.pozNo), hucre(k.tanim), "TOPLAM", "", "", "", "", "", tr(kalemToplami(k.satirlar).net), k.birim]);
  }
  return s.map((r) => r.join(ayrac)).join("\n");
}

export const CetvelSayfasi = () => <SantiyeGerek baslik="Metraj cetveli" ikon="metraj">{({ santiye }) => <Cetvel key={santiye.id} santiyeId={santiye.id} />}</SantiyeGerek>;

function Cetvel({ santiyeId }: { santiyeId: string }) {
  const { v, degistir } = useVeri()!, { indirilebilir } = useOrtam();
  const [geri, setGeri] = useState<SantiyeKalemi[] | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [acik, setAcik] = useState<string | null>(null);
  const kalemler = v.kalemler.filter((k) => k.santiyeId === santiyeId);
  /** Kalem çoksa yalnızca dokunulanın satırları açılır, sayfa uzamaz. */
  const uzun = kalemler.length > 6;
  const kaydet = (y: SantiyeKalemi[], silme = false) => { setGeri(silme ? kalemler : null); setMesaj(""); degistir((x) => ({ ...x, kalemler: [...x.kalemler.filter((k) => k.santiyeId !== santiyeId), ...y] })); };
  /** Kütüphanedeki poz seçilince boş alanlar doldurulur. */
  const pozSec = (k: SantiyeKalemi, no: string) => { const p = v.pozlar.find((x) => x.pozNo === no && no); kalemDegis(k.id, { pozNo: no, ...(p ? { tanim: k.tanim || p.tanim, ...(k.satirlar.every((s) => satirMiktari(s) === 0 || k.birim === p.birim) ? { birim: p.birim } : {}) } : {}) }); };
  const kalemDegis = (id: string, d: Partial<SantiyeKalemi>, silme = false) => kaydet(kalemler.map((k) => (k.id === id ? { ...k, ...d } : k)), silme);
  const satirDegis = (k: SantiyeKalemi, id: string, d: Partial<MetrajSatiri>) => kalemDegis(k.id, { satirlar: k.satirlar.map((s) => (s.id === id ? { ...s, ...d } : s)) });
  const kopyala = async () => { try { await navigator.clipboard.writeText(tablo(kalemler, "\t")); setMesaj("Kopyalandı. Excel'de bir hücreye yapıştır."); } catch { setMesaj("Kopyalanamadı. Tarayıcı izin vermedi."); } };
  const yeniKalem = () => { const id = kimlik(); setAcik(id); kaydet([...kalemler, { id, santiyeId, pozNo: "", tanim: "", birim: "m²", disiplin: "diger", satirlar: [bosSatir()] }]); };

  const form = (k: SantiyeKalemi) => {
    const t = kalemToplami(k.satirlar);
    return (
      <Kart as="section" key={k.id} className={uzun ? "mb-4 border-0! p-0! shadow-none!" : "mt-4 pb-3 sm:mt-5 sm:pb-4"} aria-label={k.tanim || "Adsız kalem"}>
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_6rem_auto]">
          <input className="col-span-2 sm:col-span-1" aria-label="Poz no" placeholder="Poz no" value={k.pozNo} list="poz-listesi" onChange={(e) => pozSec(k, e.target.value)} />
          <input className="font-medium" aria-label="İmalat tanımı" placeholder="İmalat tanımı" value={k.tanim} onChange={(e) => kalemDegis(k.id, { tanim: e.target.value })} />
          <select aria-label="Birim" value={k.birim} onChange={(e) => kalemDegis(k.id, { birim: e.target.value as Birim })}>{BIRIMLER.map((b) => <option key={b}>{b}</option>)}</select>
          <button className="min-h-11 px-2 text-left text-kirmizi underline underline-offset-4" onClick={() => kaydet(kalemler.filter((x) => x.id !== k.id), true)}>Kalemi sil</button>
        </div>
        <ul className="-mx-3 mt-3 border-t border-cizgi sm:mx-0">
          {k.satirlar.map((s) => <li key={s.id} className={`grid grid-cols-4 items-end gap-2 border-b border-cizgi px-1 py-2.5 lg:grid-cols-[minmax(0,1fr)_7rem_repeat(4,6rem)_7rem_2.75rem] ${s.tur === "minha" ? "bg-beton" : ""}`}>
            <input className="col-span-3 lg:col-span-1" aria-label="Açıklama" placeholder="Açıklama" value={s.aciklama} onChange={(e) => satirDegis(k, s.id, { aciklama: e.target.value })} />
            <select className="px-0.5" aria-label="Satır türü" value={s.tur} onChange={(e) => satirDegis(k, s.id, { tur: e.target.value as MetrajSatiri["tur"] })}><option value="ilave">İlave</option><option value="minha">Minha</option></select>
            {OLCULER.map(([a, ad]) => <label key={a}><span className="block truncate text-sm text-soluk">{ad}</span><SayiGirdi olcu={a !== "adet"} etiket={ad} deger={s[a]} degis={(v) => satirDegis(k, s.id, { [a]: v })} /></label>)}
            <output className="col-span-3 flex h-11 items-center justify-end font-medium tabular-nums lg:col-span-1">{sayi(satirMiktari(s))}</output>
            <button className="h-11 text-xl text-soluk" aria-label={`Satırı sil: ${s.aciklama}`} onClick={() => kalemDegis(k.id, { satirlar: k.satirlar.filter((x) => x.id !== s.id) }, true)}>×</button>
          </li>)}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <div className="flex gap-4"><button className="baglanti" onClick={() => kalemDegis(k.id, { satirlar: [...k.satirlar, bosSatir()] })}>Satır ekle</button>
            <button className="baglanti" onClick={() => kalemDegis(k.id, { satirlar: [...k.satirlar, bosSatir("minha")] })}>Minha ekle</button></div>
          <p className="tabular-nums">{t.minha > 0 && <span className="mr-4 text-soluk">{sayi(t.ilave)} − {sayi(t.minha)}</span>}<strong className="text-lg font-medium">{miktar(yuvarla(t.net), k.birim)}</strong></p>
        </div>
      </Kart>);
  };

  return (
    <div className="kap py-8">
      <datalist id="poz-listesi">{v.pozlar.map((p) => <option key={p.id} value={p.pozNo}>{p.tanim}</option>)}</datalist>
      <Ust ikon="metraj" baslik="Metraj cetveli" deger={[`${kalemler.length}`, "kalem ölçüldü"]} durum={{ n: kalemler.length }}>
          {kalemler.length > 0 && <button className="dugme" onClick={() => void kopyala()}>Excel için kopyala</button>}
          {kalemler.length > 0 && indirilebilir && <button className="dugme" onClick={() => indir("metraj.csv", "\ufeff" + tablo(kalemler, ";"), "text/csv")}>CSV indir</button>}
          <button className={`dugme ${kalemler.length ? "dugme-ana" : ""}`} onClick={yeniKalem}>Kalem ekle</button>
      </Ust>
      <p role="status" className="mt-2 min-h-6 text-sm">{mesaj}{geri && <>Silindi. <button className="baglanti px-1" onClick={() => kaydet(geri)}>Geri al</button></>}</p>

      {kalemler.length === 0 ? <BosDurum ikon="metraj" baslik="Cetvel boş" metin="Çizimden metraj çıkar veya sağ üstten elle kalem ekle."><Bag b="dwg" className="dugme dugme-ana">DWG'den metraj çıkar</Bag></BosDurum> : <>
        <Kart as="section" aria-labelledby="icmal-baslik" className="pb-3 sm:pb-4">
          <Baslik id="icmal-baslik" ikon="liste" alt={uzun ? "Kaleme dokun, ölçüleri altında açılsın." : undefined}>İcmal</Baslik>
          <ul className="mt-2">{icmal(kalemler).map((s, i) => { const k = kalemler[i]!, ac = acik === k.id, ic = <><span className="min-w-0">{s.pozNo && <span className="mr-2 text-soluk">{s.pozNo}</span>}{s.tanim || "Adsız kalem"}</span><strong className="whitespace-nowrap font-medium tabular-nums">{miktar(s.net, s.birim)}{uzun && <span aria-hidden="true" className="ml-3 inline-block w-3 text-center text-soluk">{ac ? "−" : "+"}</span>}</strong></>;
            return <li key={k.id} className="border-b border-cizgi last:border-0">{uzun ? <><button className="flex min-h-11 w-full items-center justify-between gap-4 py-2 text-left" aria-expanded={ac} onClick={() => setAcik(ac ? null : k.id)}>{ic}</button>{ac && form(k)}</> : <div className="flex justify-between gap-4 py-2">{ic}</div>}</li>; })}</ul>
        </Kart>
        {!uzun && kalemler.map(form)}
      </>}
    </div>
  );
}
