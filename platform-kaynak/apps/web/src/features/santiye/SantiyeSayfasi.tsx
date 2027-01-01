"use client";
import { yerelTarih } from "@santiye/core";
import { fotoSil, kimlik, santiyeSil, yedekOku, yedekYaz, type Santiye, type Veri } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { indir, sayi, tarihYaz } from "../../components/bicim.ts";
import { Alan, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { ilerleme } from "../../components/ilerleme.ts";
import { Yapi } from "../../components/Yapi.tsx";
import { Baslik, BilgiNotu, BosDurum, Cubuk, Kart, Rozet } from "../../components/Kart.tsx";
import { Menu, MENU_OGESI } from "../../components/Menu.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";
import { ornekKapat, useVeri } from "../../components/useVeri.ts";

export function SantiyeSayfasi() {
  const d = useVeri(true), { git, indirilebilir } = useOrtam();
  const [ad, setAd] = useState(""), [isveren, setIsveren] = useState(""), [il, setIl] = useState(""), [mesaj, setMesaj] = useState("");
  if (!d) return <div className="min-h-96" />;
  const { v, degistir } = d;
  const duzenle = (id: string, x: Partial<Santiye>) => degistir((y) => ({ ...y, santiyeler: y.santiyeler.map((s) => (s.id === id ? { ...s, ...x } : s)) }));
  return (
    <div className="kap py-8">
      <Ust ikon="santiye" baslik="Şantiyeler" deger={[`${v.santiyeler.length}`, "şantiye"]} durum={{ n: v.santiyeler.length, liste: v.santiyeler.map((s) => ilerleme(v, s.id).oran / 100) }} />
      <Kart as="form" className="mt-6 grid items-end gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_auto]" onSubmit={(o: FormEvent) => {
        o.preventDefault();
        if (!ad.trim()) return;
        const id = kimlik(); ornekKapat();
        degistir((y) => ({ ...y, etkin: id, santiyeler: [...y.santiyeler, { id, ad: ad.trim(), isveren: isveren.trim(), il: il.trim(), baslangic: "", bitis: "" }] }));
        setAd(""); setIsveren(""); setIl(""); setMesaj("Şantiye eklendi ve seçildi.");
      }}>
        <Baslik ikon="arti" className="sm:col-span-full" alt="Adını yaz yeter, kalanını sonra tamamlarsın.">Yeni şantiyeni kur</Baslik>
        <Alan ad="Şantiye adı"><input id="s-ad" required value={ad} onChange={(o) => setAd(o.target.value)} /></Alan>
        <Alan ad="İşveren"><input id="s-isveren" value={isveren} onChange={(o) => setIsveren(o.target.value)} /></Alan>
        <Alan ad="İl"><input id="s-il" value={il} onChange={(o) => setIl(o.target.value)} /></Alan>
        <button className="dugme dugme-ana">Şantiye ekle</button>
      </Kart>
      <p role="status" className="mt-2 min-h-6 text-sm">{mesaj}</p>
      {v.santiyeler.length === 0 ? <BosDurum ikon="santiye" baslik="Henüz şantiye yok" metin="Şantiyeni ekle. Metraj, puantaj ve hakediş kayıtları ona bağlanır."><button className="dugme dugme-ana" onClick={() => document.getElementById("s-ad")?.focus()}>İlk şantiyeni ekle</button></BosDurum>
        : <ul className="mt-2 grid items-start gap-4 sm:gap-5 lg:grid-cols-2">{v.santiyeler.map((s) => <SantiyeKarti key={s.id} s={s} v={v} duzenle={(x) => duzenle(s.id, x)} ac={() => { ornekKapat(); degistir((y) => ({ ...y, etkin: s.id })); git("panel"); }} sil={() => { void fotoSil(v.defter.filter((g) => g.santiyeId === s.id).flatMap((g) => g.fotolar)).catch(() => {}); degistir((y) => santiyeSil(y, s.id)); }} />)}</ul>}
      <BilgiNotu baslik="Yedek" className="mt-8">
        <p>Kayıtlar şimdilik yalnızca bu tarayıcıda durur. Tarayıcı verisi silinirse kaybolur. {indirilebilir ? "Düzenli yedek al." : "Bu deneme sayfasında yedek indirilemez, gerçek işini burada tutma."}</p>
        {indirilebilir && <div className="mt-3 flex flex-wrap gap-3"><button className="dugme" onClick={() => void yedekYaz(v).then((m) => indir(`santiye-yedek-${yerelTarih()}.json`, m, "application/json"), () => { setMesaj("Yedek hazırlanamadı. Fotoğraflar okunamadı."); scrollTo(0, 0); })}>Yedek indir</button>
          <label className="dugme relative cursor-pointer py-2 focus-within:outline-3">Yedeği geri yükle (mevcut kayıtların yerine geçer)<input type="file" accept="application/json,.json" className="sr-only" onChange={async (o) => {
            const f = o.target.files?.[0]; o.target.value = ""; if (!f) return;
            try { const y = await yedekOku(await f.text()); ornekKapat(); degistir(() => y); setMesaj("Yedek geri yüklendi."); } catch { setMesaj("Dosya okunamadı. Bu programdan alınmış bir yedek seç."); } scrollTo(0, 0);
          }} /></label></div>}
      </BilgiNotu>
    </div>
  );
}

function SantiyeKarti({ s, v, duzenle, ac, sil }: { s: Santiye; v: Veri; duzenle: (x: Partial<Santiye>) => void; ac: () => void; sil: () => void }) {
  const [form, setForm] = useState(false), etkin = s.id === v.etkin, serit = etkin ? "sari" : "soluk";
  if (form) return <Kart as="li" serit={serit}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Alan ad="Şantiye adı" className="sm:col-span-2"><input autoFocus value={s.ad} onChange={(o) => duzenle({ ad: o.target.value })} /></Alan>
      <Alan ad="İşveren"><input value={s.isveren} onChange={(o) => duzenle({ isveren: o.target.value })} /></Alan>
      <Alan ad="İl"><input value={s.il} onChange={(o) => duzenle({ il: o.target.value })} /></Alan>
      <Alan ad="Başlangıç"><input type="date" value={s.baslangic} onChange={(o) => duzenle({ baslangic: o.target.value })} /></Alan>
      <Alan ad="Bitiş"><input type="date" value={s.bitis} min={s.baslangic || undefined} onChange={(o) => duzenle({ bitis: o.target.value })} /></Alan>
    </div>
    <button className="dugme mt-4" onClick={() => { setForm(false); requestAnimationFrame(() => document.getElementById(`ac-${s.id}`)?.focus()); }}>Düzenlemeyi bitir</button></Kart>;

  const ile = ilerleme(v, s.id);
  const soz = new Set(v.sozlesmeler.filter((k) => k.santiyeId === s.id).map((k) => k.id));
  const sayac: [string, number][] = [["Metraj kalemi", v.kalemler.filter((k) => k.santiyeId === s.id).length], ["Hakediş", v.hakedisler.filter((h) => soz.has(h.sozlesmeId)).length], ["Personel", v.personel.filter((p) => p.santiyeId === s.id).length]];
  const sure = s.baslangic && s.bitis ? `${tarihYaz(s.baslangic)} – ${tarihYaz(s.bitis)}` : s.baslangic ? `Başlangıç ${tarihYaz(s.baslangic)}` : s.bitis ? `Bitiş ${tarihYaz(s.bitis)}` : "";
  return <Kart as="li" serit={serit} tikla className="has-[[aria-expanded=true]]:z-20">
    <div className="-mx-5 -mt-5 mb-4 overflow-hidden rounded-t-kart sm:-mx-6 sm:-mt-6"><Yapi sade oran={ile.oran} className="h-40 w-full" /></div>
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 pt-2"><h2 className="min-w-0 leading-snug"><button id={`ac-${s.id}`} className="kart-ac text-left break-words" onClick={ac}>{s.ad || "Adsız şantiye"}</button></h2>
        {s.il && <Rozet>{s.il}</Rozet>}{etkin && <Rozet tur="sari">Seçili</Rozet>}</div>
      <div className="-mt-1 -mr-2"><Menu etiket={`${s.ad || "Adsız şantiye"} işlemleri`}>{(kapat) => <>
        <button type="button" role="menuitem" className={MENU_OGESI} onClick={() => { kapat(); setForm(true); }}>Düzenle</button>
        <SilDugmesi menude ad="Sil" onay="Bütün kayıtlarıyla kalıcı sil" sil={sil} /></>}</Menu></div>
    </div>
    <p className="mt-1 text-soluk">{[s.isveren || "İşveren girilmedi", sure].filter(Boolean).join(", ")}</p>
    {ile.bedel > 0 && <div className="renk-yesil mt-4"><div className="mb-1.5 flex justify-between text-sm"><span>Yapılan iş</span><strong className="tabular-nums">%{sayi(ile.oran, 0)}</strong></div><Cubuk oran={ile.oran} className="h-2.5" /></div>}
    <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-cizgi pt-4">{sayac.map(([a, n]) => <div key={a} className="flex flex-col-reverse justify-end"><dt className="text-sm leading-snug text-soluk">{a}</dt><dd className="text-xl font-medium tabular-nums">{n}</dd></div>)}</dl>
  </Kart>;
}
