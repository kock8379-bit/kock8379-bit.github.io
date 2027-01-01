"use client";
import { yerelTarih } from "@santiye/core";
import { kimlik, santiyeSil, veriCoz, type Santiye } from "@santiye/data";
import { useState } from "react";
import { indir } from "../../components/bicim.ts";
import { Alan, Bos, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";
import { useVeri } from "../../components/useVeri.ts";

export function SantiyeSayfasi() {
  const d = useVeri(), { git, indirilebilir } = useOrtam();
  const [ad, setAd] = useState(""), [isveren, setIsveren] = useState(""), [il, setIl] = useState(""), [mesaj, setMesaj] = useState("");
  if (!d) return <div className="min-h-96" />;
  const { v, degistir } = d;
  const duzenle = (id: string, x: Partial<Santiye>) => degistir((y) => ({ ...y, santiyeler: y.santiyeler.map((s) => (s.id === id ? { ...s, ...x } : s)) }));
  return (
    <div className="kap py-8">
      <Ust baslik="Şantiyeler" />
      <form className="mt-6 grid items-end gap-4 bg-beton p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_auto] sm:p-6" onSubmit={(o) => {
        o.preventDefault();
        if (!ad.trim()) return;
        const id = kimlik();
        degistir((y) => ({ ...y, etkin: id, santiyeler: [...y.santiyeler, { id, ad: ad.trim(), isveren: isveren.trim(), il: il.trim(), baslangic: "", bitis: "" }] }));
        setAd(""); setIsveren(""); setIl(""); setMesaj("Şantiye eklendi ve seçildi.");
      }}>
        <Alan ad="Şantiye adı"><input id="s-ad" required value={ad} onChange={(o) => setAd(o.target.value)} /></Alan>
        <Alan ad="İşveren"><input id="s-isveren" value={isveren} onChange={(o) => setIsveren(o.target.value)} /></Alan>
        <Alan ad="İl"><input id="s-il" value={il} onChange={(o) => setIl(o.target.value)} /></Alan>
        <button className="dugme dugme-ana">Şantiye ekle</button>
      </form>
      <p role="status" className="mt-2 min-h-6 text-sm">{mesaj}</p>
      {v.santiyeler.length === 0 ? <Bos baslik="Henüz şantiye yok" metin="Yukarıdan ilk şantiyeni ekle." /> : <ul className="mt-4 grid gap-6 lg:grid-cols-2">{v.santiyeler.map((s) => (
        <li key={s.id} className={`border p-4 sm:p-5 ${s.id === v.etkin ? "border-murekkep" : "border-cizgi"}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Alan ad="Şantiye adı" className="sm:col-span-2"><input value={s.ad} onChange={(o) => duzenle(s.id, { ad: o.target.value })} /></Alan>
            <Alan ad="İşveren"><input value={s.isveren} onChange={(o) => duzenle(s.id, { isveren: o.target.value })} /></Alan>
            <Alan ad="İl"><input value={s.il} onChange={(o) => duzenle(s.id, { il: o.target.value })} /></Alan>
            <Alan ad="Başlangıç"><input type="date" value={s.baslangic} onChange={(o) => duzenle(s.id, { baslangic: o.target.value })} /></Alan>
            <Alan ad="Bitiş"><input type="date" value={s.bitis} min={s.baslangic || undefined} onChange={(o) => duzenle(s.id, { bitis: o.target.value })} /></Alan>
          </div>
          <p className="mt-3 text-sm text-soluk">{v.kalemler.filter((k) => k.santiyeId === s.id).length} metraj kalemi, {v.personel.filter((k) => k.santiyeId === s.id).length} personel, {v.sozlesmeler.filter((k) => k.santiyeId === s.id).length} sözleşme</p>
          <div className="mt-2 flex flex-wrap items-center gap-5"><button className="dugme" onClick={() => { degistir((y) => ({ ...y, etkin: s.id })); git("panel"); }}>Bu şantiyeyi aç</button>
            <SilDugmesi ad="Sil" onay="Metraj, puantaj ve hakedişleriyle kalıcı sil" sil={() => degistir((y) => santiyeSil(y, s.id))} /></div>
        </li>))}</ul>}
      <section className="mt-12 border-t border-cizgi pt-6" aria-labelledby="yedek"><h2 id="yedek">Yedek</h2>
        <p className="mt-2 max-w-[65ch] text-soluk">Kayıtlar şimdilik yalnızca bu tarayıcıda durur. Tarayıcı verisi silinirse kaybolur. {indirilebilir ? "Düzenli yedek al." : "Bu deneme sayfasında yedek indirilemez, gerçek işini burada tutma."}</p>
        {indirilebilir && <div className="mt-4 flex flex-wrap gap-3"><button className="dugme" onClick={() => indir(`santiye-yedek-${yerelTarih()}.json`, JSON.stringify(v), "application/json")}>Yedek indir</button>
          <label className="dugme cursor-pointer focus-within:outline-3">Yedeği geri yükle (mevcut kayıtların yerine geçer)<input type="file" accept="application/json,.json" className="sr-only" onChange={async (o) => {
            const f = o.target.files?.[0]; o.target.value = ""; if (!f) return;
            try { const y = veriCoz(await f.text()); degistir(() => y); setMesaj("Yedek geri yüklendi."); } catch { setMesaj("Dosya okunamadı. Bu programdan alınmış bir yedek seç."); } scrollTo(0, 0);
          }} /></label></div>}
      </section>
    </div>
  );
}
