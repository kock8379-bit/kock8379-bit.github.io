"use client";
import { ayGunleri, puantajOzeti, yerelTarih, type Personel, type PuantajKaydi } from "@santiye/core";
import { kimlik } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { hucre, indir, para, sayi, tarihYaz, trMetin } from "../../components/bicim.ts";
import { Alan, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BosDurum, Kart, Sekmeler } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

type Gorunum = "gun" | "ay" | "personel";
const GUN: [PuantajKaydi["gun"], string, string][] = [[1, "Tam", "1"], [0.5, "Yarım", "½"], [0, "Yok", "–"]];
const pazar = (t: string) => new Date(`${t}T12:00`).getDay() === 0;
const kaydir = (t: string, n: number) => { const d = new Date(`${t}T12:00`); d.setDate(d.getDate() + n); return yerelTarih(d); };

export function PuantajSayfasi() {
  const { indirilebilir } = useOrtam();
  const [g, setG] = useState<Gorunum>("gun"), [tarih, setTarih] = useState(() => yerelTarih());
  return <SantiyeGerek baslik="Puantaj" ikon="puantaj">{({ v, santiye, degistir }) => {
    const ay = tarih.slice(0, 7), kisiler = v.personel.filter((p) => p.santiyeId === santiye.id);
    const ayKayit = (p: string) => ayGunleri(ay).flatMap((t) => v.puantaj[`${p}|${t}`] ?? []), ayAvans = (p: string) => v.avanslar.filter((a) => a.personelId === p && a.tarih.startsWith(ay));
    const gorunen = kisiler.filter((p) => p.aktif || ayKayit(p.id).length || ayAvans(p.id).length);
    const isaretle = (p: Personel, t: string, x: Partial<Pick<PuantajKaydi, "gun" | "mesai">> | null) => degistir((y) => {
      const k = `${p.id}|${t}`, pu = { ...y.puantaj };
      if (x === null) delete pu[k]; else pu[k] = { ...(pu[k] ?? { gun: 1, mesai: 0, yevmiye: p.yevmiye }), ...x, personelId: p.id, tarih: t };
      return { ...y, puantaj: pu };
    });
    const duzenle = (id: string, x: Partial<Personel>) => degistir((y) => ({ ...y, personel: y.personel.map((p) => (p.id === id ? { ...p, ...x } : p)) }));
    const ozet = gorunen.map((p) => ({ p, o: puantajOzeti(ayKayit(p.id), ayAvans(p.id), v.mesai) }));
    const top = puantajOzeti(gorunen.flatMap((p) => ayKayit(p.id)), gorunen.flatMap((p) => ayAvans(p.id)), v.mesai);
    const sahada = kisiler.filter((p) => (v.puantaj[`${p.id}|${tarih}`]?.gun ?? 0) > 0).length;
    const isaretsiz = gorunen.filter((p) => p.aktif && !v.puantaj[`${p.id}|${tarih}`]);
    return (
      <div className="kap py-8">
        <Ust ikon="puantaj" baslik="Puantaj" deger={[`${sahada}`, tarih === yerelTarih() ? "kişi bugün sahada" : `kişi sahada, ${tarihYaz(tarih)}`]} durum={{ n: sahada }}>{indirilebilir && g === "ay" && <button className="dugme" onClick={() => indir(`puantaj-${ay}.csv`, "\ufeff" + [["Ad", "Görev", "Gün", "Mesai (saat)", "Gün tutarı", "Mesai tutarı", "Hakediş", "Avans", "Kalan"], ...ozet.map(({ p, o }) => [hucre(p.ad), hucre(p.gorev), ...[o.gun, o.mesai, o.gunTutari, o.mesaiTutari, o.brut, o.avans, o.kalan].map(trMetin)])].map((r) => r.join(";")).join("\n"), "text/csv")}>CSV indir</button>}</Ust>
        <Sekmeler etiket="Görünüm" secili={g} sec={setG} liste={[["gun", "Günlük"], ["ay", "Aylık"], ["personel", "Personel"]]} />

        {g !== "personel" && kisiler.length === 0 && <div className="mt-6"><BosDurum ikon="puantaj" baslik="Personel yok" metin="Puantaj tutmak için önce çalışanları ve yevmiyelerini ekle."><button className="dugme dugme-ana" onClick={() => setG("personel")}>Personel ekle</button></BosDurum></div>}

        {g === "gun" && kisiler.length > 0 && <Kart as="section" className="mt-5 pb-2 sm:pb-3" aria-label="Günlük puantaj">
          <div className="flex flex-wrap items-end gap-2"><button className="dugme w-11 px-0" aria-label="Önceki gün" onClick={() => setTarih(kaydir(tarih, -1))}>‹</button>
            <input id="p-tarih" type="date" aria-label="Tarih" className="w-44!" value={tarih} onChange={(o) => o.target.value && setTarih(o.target.value)} />
            <button className="dugme w-11 px-0" aria-label="Sonraki gün" onClick={() => setTarih(kaydir(tarih, 1))}>›</button>
            {isaretsiz.length > 0 && <button className="dugme dugme-ana" onClick={() => isaretsiz.forEach((p) => isaretle(p, tarih, { gun: 1 }))}>Kalan {isaretsiz.length} kişiyi tam gün yaz</button>}</div>
          <p className="mt-2 text-sm text-soluk">{new Date(`${tarih}T12:00`).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{pazar(tarih) && ". Hafta tatili ücreti otomatik eklenmez."}</p>
          <ul className="mt-4 border-t border-cizgi">{gorunen.filter((p) => p.aktif || v.puantaj[`${p.id}|${tarih}`]).map((p) => { const k = v.puantaj[`${p.id}|${tarih}`]; return (
            <li key={p.id} className="grid items-center gap-x-6 gap-y-2 border-b border-cizgi py-2.5 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto_9rem]">
              <div><div className="font-medium">{p.ad}</div><div className="text-sm text-soluk">{[p.gorev, p.ekip].filter(Boolean).join(", ")}</div></div>
              <div className="flex" role="group" aria-label={`${p.ad} çalışması`}>{GUN.map(([d, a]) => <button key={d} aria-pressed={k?.gun === d} className={`h-11 min-w-20 border border-girdi first:rounded-l-dugme last:rounded-r-dugme not-first:border-l-0 ${k?.gun === d ? (d === 0 ? "bg-murekkep text-yuzey" : "bg-sari font-medium text-sari-ustu") : ""}`} onClick={() => isaretle(p, tarih, k?.gun === d ? null : { gun: d, ...(d === 0 ? { mesai: 0 } : {}) })}>{a}</button>)}</div>
              <label className="flex items-center gap-2 text-sm">Mesai (saat)<span className="w-16"><SayiGirdi olcu etiket={`${p.ad} mesai saati`} deger={k?.mesai || null} degis={(m) => (m || k) && isaretle(p, tarih, { mesai: Math.min(m ?? 0, 24), ...(k ? {} : { gun: 1 }) })} /></span></label>
            </li>); })}</ul></Kart>}

        {g === "ay" && kisiler.length > 0 && <section className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5" aria-label="Aylık puantaj"><Kart>
          <input id="p-ay" type="month" aria-label="Ay" className="w-52!" value={ay} onChange={(o) => o.target.value && setTarih(`${o.target.value}-01`)} />
          <p className="mt-2 text-sm text-soluk">Hücreye dokun: tam gün, yarım gün, yok, boş. Köşedeki sayı mesai saatidir.</p>
          <div className="mt-4 overflow-x-auto"><table className="border-collapse text-sm tabular-nums"><thead><tr><th className="sticky left-0 z-10 min-w-28 bg-yuzey pr-3 text-left font-medium">Ad</th>{ayGunleri(ay).map((t) => <th key={t} className={`w-9 border border-cizgi font-normal ${pazar(t) ? "bg-beton" : ""}`}>{+t.slice(8)}</th>)}<th className="pl-3 text-right font-medium">Gün</th></tr></thead>
            <tbody>{ozet.map(({ p, o }) => <tr key={p.id}><th className="sticky left-0 z-10 bg-yuzey pr-3 text-left font-normal">{p.ad}</th>{ayGunleri(ay).map((t) => { const k = v.puantaj[`${p.id}|${t}`], i = k ? GUN.findIndex((x) => x[0] === k.gun) : -1; return (
              <td key={t} className={`border border-cizgi p-0 ${pazar(t) ? "bg-beton" : ""}`}><button className={`relative block h-11 w-9 -outline-offset-3 pointer-coarse:w-11 ${k?.gun ? "bg-sari text-sari-ustu" : ""}`} aria-label={`${p.ad}, ${+t.slice(8)}: ${i < 0 ? "boş" : GUN[i]![1]}${k?.mesai ? `, ${k.mesai} saat mesai` : ""}`} onClick={() => isaretle(p, t, i === 2 ? null : { gun: GUN[i + 1]![0], ...(i === 1 ? { mesai: 0 } : {}) })}>{i < 0 ? "" : GUN[i]![2]}{k?.mesai ? <sup className="absolute top-0.5 right-0.5 text-[11px] leading-none">{trMetin(k.mesai)}</sup> : null}</button></td>); })}<td className="pl-3 text-right font-medium">{sayi(o.gun, 1)}</td></tr>)}</tbody></table></div></Kart>
          <Kart className="pb-2 sm:pb-3"><Baslik ikon="kasa">Ay sonunda kime ne ödenecek?</Baslik>
          <ul className="mt-3 border-t border-cizgi">{ozet.map(({ p, o }) => <li key={p.id} className="border-b border-cizgi py-3"><div className="flex justify-between gap-4"><span className="font-medium">{p.ad}</span><strong className="whitespace-nowrap font-medium tabular-nums">{para(o.kalan)}</strong></div>
            <div className="text-sm text-soluk tabular-nums">{sayi(o.gun, 1)} gün {para(o.gunTutari)}{o.mesai > 0 && `, ${sayi(o.mesai, 1)} saat mesai ${para(o.mesaiTutari)}`}{o.avans > 0 && `, avans −${para(o.avans)}`}</div></li>)}
            <li className="flex justify-between gap-4 py-3 text-lg"><span>Toplam ödenecek</span><strong className="font-medium tabular-nums">{para(top.kalan)}</strong></li></ul></Kart>
          <Kart><Baslik ikon="kasa" alt="Verdiğin avansı yaz, ay sonunda düşülsün.">Avanslar</Baslik><AvansFormu kisiler={gorunen} ekle={(personelId, t, tutar) => degistir((y) => ({ ...y, avanslar: [...y.avanslar, { id: kimlik(), personelId, tarih: t, tutar }] }))} tarih={tarih} />
          <ul className="mt-3">{gorunen.flatMap((p) => ayAvans(p.id).map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-cizgi"><span>{a.tarih.split("-").reverse().join(".")} {p.ad}, {para(a.tutar)}</span><SilDugmesi ad="Sil" onay="Avansı sil?" sil={() => degistir((y) => ({ ...y, avanslar: y.avanslar.filter((x) => x.id !== a.id) }))} /></li>))}</ul></Kart>
          <p className="max-w-[70ch] text-sm text-soluk">Tutarlar anlaşılan yevmiyeye göredir. SGK primi, gelir vergisi ve hafta tatili ücreti hesaba katılmaz, resmi bordro yerine geçmez.</p></section>}

        {g === "personel" && <section className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5" aria-label="Personel">
          <PersonelFormu ekle={(x) => degistir((y) => ({ ...y, personel: [...y.personel, { ...x, id: kimlik(), santiyeId: santiye.id, aktif: true }] }))} />
          {kisiler.length > 0 && <Kart className="py-2 sm:py-3"><ul>{kisiler.map((p) => <li key={p.id} className="grid grid-cols-2 items-end gap-3 border-b border-cizgi py-4 last:border-0 lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_8rem_6rem_7rem]">
            <Alan ad="Ad"><input value={p.ad} onChange={(o) => duzenle(p.id, { ad: o.target.value })} /></Alan><Alan ad="Görev"><input value={p.gorev} onChange={(o) => duzenle(p.id, { gorev: o.target.value })} /></Alan><Alan ad="Ekip"><input value={p.ekip} onChange={(o) => duzenle(p.id, { ekip: o.target.value })} /></Alan>
            <Alan ad="Yevmiye (TL)"><SayiGirdi etiket={`${p.ad} yevmiyesi`} deger={p.yevmiye} degis={(y) => y !== null && duzenle(p.id, { yevmiye: y })} /></Alan>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={p.aktif} onChange={(o) => duzenle(p.id, { aktif: o.target.checked })} />Çalışıyor</label>
            <SilDugmesi ad="Sil" onay="Puantajıyla sil?" sil={() => degistir((y) => ({ ...y, personel: y.personel.filter((x) => x.id !== p.id), avanslar: y.avanslar.filter((x) => x.personelId !== p.id), puantaj: Object.fromEntries(Object.entries(y.puantaj).filter(([, k]) => k.personelId !== p.id)) }))} /></li>)}</ul></Kart>}
          <p className="text-sm text-soluk">Yevmiye değişikliği yalnızca bundan sonra işaretlenen günlere uygulanır.</p>
          <Kart><Baslik ikon="saat">Mesai nasıl hesaplansın?</Baslik><div className="mt-4 grid max-w-xl grid-cols-2 items-end gap-4"><Alan ad="Günlük çalışma (saat)"><SayiGirdi olcu id="gs" etiket="Günlük çalışma saati" deger={v.mesai.gunlukSaat} degis={(s) => s && degistir((y) => ({ ...y, mesai: { ...y.mesai, gunlukSaat: s } }))} /></Alan>
            <Alan ad="Mesai katsayısı"><SayiGirdi olcu id="mk" etiket="Mesai katsayısı" deger={v.mesai.katsayi} degis={(s) => s && degistir((y) => ({ ...y, mesai: { ...y.mesai, katsayi: s } }))} /></Alan></div></Kart></section>}
      </div>);
  }}</SantiyeGerek>;
}

function PersonelFormu({ ekle }: { ekle: (x: { ad: string; gorev: string; ekip: string; yevmiye: number }) => void }) {
  const [ad, setAd] = useState(""), [gorev, setGorev] = useState(""), [ekip, setEkip] = useState(""), [yev, setYev] = useState<number | null>(null);
  return <Kart as="form" className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_8rem_auto]" onSubmit={(o: FormEvent) => { o.preventDefault(); if (!ad.trim() || !yev) return; ekle({ ad: ad.trim(), gorev: gorev.trim(), ekip: ekip.trim(), yevmiye: yev }); setAd(""); setYev(null); document.getElementById("pe-ad")?.focus(); }}>
    <Alan ad="Ad"><input id="pe-ad" required value={ad} onChange={(o) => setAd(o.target.value)} /></Alan><Alan ad="Görev"><input id="pe-gorev" value={gorev} onChange={(o) => setGorev(o.target.value)} /></Alan><Alan ad="Ekip"><input id="pe-ekip" value={ekip} onChange={(o) => setEkip(o.target.value)} /></Alan>
    <Alan ad="Yevmiye (TL)"><SayiGirdi id="pe-yev" etiket="Yevmiye" deger={yev} degis={setYev} /></Alan><button className="dugme dugme-ana" disabled={!ad.trim() || !yev}>Ekle</button></Kart>;
}
function AvansFormu({ kisiler, ekle, tarih }: { kisiler: Personel[]; tarih: string; ekle: (p: string, t: string, tutar: number) => void }) {
  const [p, setP] = useState(""), [t, setT] = useState(tarih), [tutar, setTutar] = useState<number | null>(null);
  return <form className="mt-4 grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(o) => { o.preventDefault(); if (p && tutar && t) { ekle(p, t, tutar); setTutar(null); } }}>
    <Alan ad="Avans alan"><select id="av-p" value={p} onChange={(o) => setP(o.target.value)}><option value="">Seç</option>{kisiler.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}</select></Alan>
    <Alan ad="Tarih"><input id="av-t" type="date" value={t} onChange={(o) => setT(o.target.value)} /></Alan><Alan ad="Tutar (TL)"><SayiGirdi id="av-tu" etiket="Avans tutarı" deger={tutar} degis={setTutar} /></Alan><button className="dugme" disabled={!p || !tutar || !t}>Avans ekle</button></form>;
}
