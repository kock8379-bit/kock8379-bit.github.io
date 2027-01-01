"use client";
import { ilerleme } from "../../components/ilerleme.ts";
import { hakedisHesapla, hakedisOnayla, kalemToplami, yerelTarih, type Hakedis, type Ilerleme, type Oranlar, type Sozlesme } from "@santiye/core";
import { kimlik, type Veri } from "@santiye/data";
import { useState } from "react";
import { hucre, indir, miktar, para, sayi, tarihYaz, trMetin } from "../../components/bicim.ts";
import { Alan, Bag, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BilgiNotu, BosDurum, Kart, Rozet } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

const DURUM = { taslak: "Taslak", onayli: "Onaylı", odendi: "Ödendi" };
const ORAN: [keyof Oranlar, string][] = [["kdv", "KDV (%)"], ["tevkifat", "KDV tevkifatı (onda)"], ["stopaj", "Stopaj (%)"], ["teminat", "Teminat (%)"], ["damga", "Damga vergisi (binde)"]];
type Degis = (f: (v: Veri) => Veri) => void;

export function HakedisSayfasi() {
  const [sec, setSec] = useState<string | null>(null), [hSec, setHSec] = useState<string | null>(null), [ayar, setAyar] = useState(false);
  return <SantiyeGerek baslik="Hakediş" ikon="hakedis">{({ v, santiye, degistir }) => {
    const sz = v.sozlesmeler.filter((s) => s.santiyeId === santiye.id), s = sz.find((x) => x.id === sec) ?? sz[0];
    const kalemler = v.kalemler.filter((k) => k.santiyeId === santiye.id);
    const ekle = () => { const id = kimlik(), f = new Map(v.pozlar.map((p) => [p.pozNo, p.fiyat]));
      degistir((y) => ({ ...y, sozlesmeler: [...y.sozlesmeler, { id, santiyeId: santiye.id, taraf: "", tur: "isveren", konu: "", oranlar: { kdv: 20, tevkifat: 0, stopaj: 0, teminat: 0, damga: 0 }, fiyatlar: Object.fromEntries(kalemler.map((k) => [k.id, f.get(k.pozNo) ?? 0])) }] }));
      setSec(id); setHSec(null); setAyar(true); };
    if (!s) return <div className="kap py-8"><Ust ikon="hakedis" baslik="Hakediş" /><div className="mt-6"><BosDurum ikon="hakedis" baslik="Sözleşme yok" metin="Hakediş bir sözleşmeye bağlıdır. İşveren veya taşeron sözleşmesini ekle; kalemler metraj cetvelinden gelir.">{kalemler.length ? <button className="dugme dugme-ana" onClick={ekle}>Sözleşme ekle</button> : <Bag b="metraj" className="dugme dugme-ana">Önce metraj gir</Bag>}</BosDurum></div></div>;
    const hl = v.hakedisler.filter((h) => h.sozlesmeId === s.id).sort((a, b) => a.no - b.no), h = hl.find((x) => x.id === hSec) ?? hl[hl.length - 1], son = hl[hl.length - 1];
    const il = ilerleme(v, santiye.id);
    const yeni = () => { const id = kimlik(); degistir((y) => ({ ...y, hakedisler: [...y.hakedisler, { id, sozlesmeId: s.id, no: (son?.no ?? 0) + 1, tarih: yerelTarih(), durum: "taslak", ilerleme: { ...son?.ilerleme }, fiyatFarki: son?.fiyatFarki ?? 0, kesintiler: [] }] })); setHSec(id); setAyar(false); };
    return (
      <div className="kap py-8">
        <Ust ikon="hakedis" baslik="Hakediş" {...(il.var ? { deger: [`%${sayi(il.oran, 0)}`, "iş yapıldı"] as [string, string] } : {})} durum={{ a: il.oran / 100 }}><button className="dugme" onClick={ekle}>Sözleşme ekle</button></Ust>
        <Kart className="mt-6 print:hidden"><div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <Alan ad="Sözleşme"><select id="soz" value={s.id} onChange={(o) => { setSec(o.target.value); setHSec(null); setAyar(false); }}>{sz.map((x) => <option key={x.id} value={x.id}>{x.taraf || "Adsız"}, {x.tur === "isveren" ? "işveren" : "taşeron"}{x.konu && `, ${x.konu}`}</option>)}</select></Alan>
          <button className="dugme" aria-expanded={ayar} onClick={() => setAyar(!ayar)}>{ayar ? "Sözleşmeyi kapat" : "Sözleşme ve fiyatlar"}</button>
          <button className={`dugme ${h ? "dugme-ana" : ""}`} disabled={son?.durum === "taslak"} onClick={yeni}>Yeni hakediş</button></div>
        {son?.durum === "taslak" && <p className="mt-3 text-sm text-soluk">Yeni hakediş için önce {son.no} nolu taslağı onayla.</p>}</Kart>
        {ayar && <SozlesmeAyari key={s.id} s={s} v={v} degistir={degistir} kilitli={hl.length > 0} />}
        {hl.length > 0 && <nav className="mt-5 flex gap-2 overflow-x-auto p-1 -m-1 print:hidden" aria-label="Hakedişler">{hl.map((x) => <button key={x.id} aria-pressed={x.id === h?.id} className={`min-h-11 flex-none rounded-dugme border px-4 ${x.id === h?.id ? "border-murekkep bg-murekkep text-yuzey" : "border-girdi bg-yuzey"}`} onClick={() => setHSec(x.id)}>{x.no} nolu, {DURUM[x.durum].toLocaleLowerCase("tr")}</button>)}</nav>}
        {h ? <HakedisDetay key={h.id} h={h} onceki={hl[hl.indexOf(h) - 1]} sonMu={h === son} s={s} v={v} degistir={degistir} santiye={santiye.ad} /> : <div className="mt-6"><BosDurum ikon="hakedis" baslik="Bu sözleşmede hakediş yok" metin="Önce birim fiyatları ve kesinti oranlarını kontrol et, sonra ilk hakedişi aç."><button className="dugme dugme-ana" onClick={yeni}>İlk hakedişi aç</button></BosDurum></div>}
      </div>);
  }}</SantiyeGerek>;
}

function SozlesmeAyari({ s, v, degistir, kilitli }: { s: Sozlesme; v: Veri; degistir: Degis; kilitli: boolean }) {
  const d = (x: Partial<Sozlesme>) => degistir((y) => ({ ...y, sozlesmeler: y.sozlesmeler.map((k) => (k.id === s.id ? { ...k, ...x } : k)) }));
  const poz = new Map(v.pozlar.map((p) => [p.pozNo, p.fiyat]));
  return <Kart as="section" className="mt-4 sm:mt-5 print:hidden" aria-label="Sözleşme">
    <div className="grid gap-4 sm:grid-cols-3"><Alan ad="Karşı taraf"><input id="so-taraf" value={s.taraf} onChange={(o) => d({ taraf: o.target.value })} /></Alan>
      <Alan ad="Tür"><select value={s.tur} onChange={(o) => d({ tur: o.target.value as Sozlesme["tur"] })}><option value="isveren">İşveren (biz alırız)</option><option value="taseron">Taşeron (biz öderiz)</option></select></Alan><Alan ad="İşin konusu"><input value={s.konu} onChange={(o) => d({ konu: o.target.value })} /></Alan></div>
    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">{ORAN.map(([k, a]) => <Alan key={k} ad={a}><SayiGirdi olcu etiket={a} deger={s.oranlar[k]} degis={(x) => d({ oranlar: { ...s.oranlar, [k]: Math.min(x ?? 0, k === "tevkifat" ? 10 : 100) } })} /></Alan>)}</div>
    <p className="mt-2 max-w-[75ch] text-sm text-soluk">Oranlar işe ve tarihe göre değişir. Sözleşmene uygun oranı mali müşavirinle doğrula. Değişiklik yalnızca taslak hakedişe yansır.</p>
    <Baslik className="mt-6" ikon="poz">Birim fiyatlar</Baslik>
    <ul className="mt-2">{v.kalemler.filter((k) => k.santiyeId === s.santiyeId).map((k) => { const var_ = k.id in s.fiyatlar; return <li key={k.id} className="grid grid-cols-[minmax(0,1fr)_8rem] items-center gap-3 border-b border-cizgi py-2">
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={var_} onChange={(o) => { const f = { ...s.fiyatlar }; if (o.target.checked) f[k.id] = poz.get(k.pozNo) ?? 0; else delete f[k.id]; d({ fiyatlar: f }); }} /><span>{k.tanim || "Adsız kalem"}<span className="block text-sm text-soluk">{[k.pozNo, miktar(kalemToplami(k.satirlar).net, k.birim)].filter(Boolean).join(", ")}</span></span></label>
      {var_ && <SayiGirdi etiket={`${k.tanim} birim fiyatı`} deger={s.fiyatlar[k.id]!} degis={(f) => d({ fiyatlar: { ...s.fiyatlar, [k.id]: f ?? 0 } })} />}</li>; })}</ul>
    <div className="mt-3"><SilDugmesi ad="Sözleşmeyi sil" onay={kilitli ? "Bütün hakedişleriyle kalıcı sil" : "Kalıcı sil"} sil={() => degistir((y) => ({ ...y, sozlesmeler: y.sozlesmeler.filter((x) => x.id !== s.id), hakedisler: y.hakedisler.filter((x) => x.sozlesmeId !== s.id), cezalar: y.cezalar.filter((x) => x.sozlesmeId !== s.id) }))} /></div>
  </Kart>;
}

function HakedisDetay({ h, onceki, sonMu, s, v, degistir, santiye }: { h: Hakedis; onceki?: Hakedis; sonMu: boolean; s: Sozlesme; v: Veri; degistir: Degis; santiye: string }) {
  const { indirilebilir } = useOrtam();
  const r = hakedisHesapla(h, s, v.kalemler, onceki), taslak = h.durum === "taslak";
  const d = (f: (h: Hakedis) => Hakedis) => degistir((y) => ({ ...y, hakedisler: y.hakedisler.map((x) => (x.id === h.id ? f(x) : x)) }));
  const il = (id: string, i: Ilerleme) => d((x) => ({ ...x, ilerleme: { ...x.ilerleme, [id]: i } }));
  const o = r.oranlar;
  const hesap: [string, number, ("t" | "k")?][] = [["Kümülatif imalat", r.imalat], ...(r.fiyatFarki ? [["Kümülatif fiyat farkı", r.fiyatFarki] as [string, number]] : []), ["Önceki hakedişler toplamı", -r.onceki], ["Bu hakediş", r.bu, "t"], [`KDV %${trMetin(o.kdv)}`, r.kdv], ["Tahakkuk", r.tahakkuk, "t"],
    ...([[`KDV tevkifatı ${trMetin(o.tevkifat)}/10`, r.tevkifat], [`Stopaj %${trMetin(o.stopaj)}`, r.stopaj], [`Teminat %${trMetin(o.teminat)}`, r.teminat], [`Damga vergisi binde ${trMetin(o.damga)}`, r.damga], ...h.kesintiler.map((k) => [k.ad || "Diğer kesinti", k.tutar])] as [string, number][]).filter((x) => x[1]).map(([a, t]) => [a, -t, "k"] as [string, number, "k"])];
  const csv = () => indir(`hakedis-${h.no}.csv`, "\ufeff" + [["Poz No", "İmalat", "Birim", "Metraj", "Önceki", "Bu hakediş", "Kümülatif", "Birim fiyat", "Kümülatif tutar"], ...r.satirlar.map((x) => [hucre(x.pozNo), hucre(x.tanim), x.birim, ...[x.metraj, x.onceki, x.bu, x.miktar, x.fiyat, x.tutar].map(trMetin)]), [], ...hesap.map(([a, t]) => [hucre(a), trMetin(t)]), ["Net ödenecek", trMetin(r.net)]].map((x) => x.join(";")).join("\n"), "text/csv");
  return <article className="mt-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl">{h.no} nolu hakediş</h2><Rozet tur={h.durum === "taslak" ? "sari" : h.durum === "onayli" ? "koyu" : undefined}>{DURUM[h.durum]}</Rozet></div><p className="mt-1 text-soluk">{santiye}, {s.taraf || "karşı taraf girilmedi"}{!taslak && `, ${tarihYaz(h.tarih)}`}</p></div>
      <div className="flex flex-wrap items-end gap-2 print:hidden">{taslak && <input type="date" aria-label="Hakediş tarihi" className="w-44!" value={h.tarih} onChange={(e) => e.target.value && d((x) => ({ ...x, tarih: e.target.value }))} />}
        {indirilebilir && <><button className="dugme" onClick={csv}>CSV indir</button><button className="dugme" onClick={() => print()}>Yazdır / PDF</button></>}</div></header>
    {r.uyarilar.length > 0 && <BilgiNotu hata className="mt-4 print:hidden"><ul className="grid gap-1">{r.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul></BilgiNotu>}
    <Kart as="section" className="mt-4 pb-2 sm:mt-5 sm:pb-3" aria-labelledby="yd"><Baslik h="h3" ikon="defter" id="yd">Yeşil Defter</Baslik>
      {taslak && <p className="mt-1 max-w-[75ch] text-sm text-soluk print:hidden">Bugüne kadar yapılan toplam işi gir, yalnız bu ayı değil. Yüzde seçersen miktar metrajla birlikte değişir.</p>}
      {r.satirlar.length === 0 && <p className="mt-3">Sözleşmede kalem yok. "Sözleşme ve fiyatlar" bölümünden kalem seç.</p>}
      <ul className="mt-3 border-t border-cizgi">{r.satirlar.map((x) => { const i = h.ilerleme[x.kalemId] ?? { tip: "yuzde", deger: 0 }; return (
        <li key={x.kalemId} className="grid items-center gap-x-6 gap-y-2 border-b border-cizgi py-2.5 last:border-0 lg:grid-cols-[minmax(0,1fr)_15rem_24rem] print:break-inside-avoid print:grid-cols-[minmax(0,1fr)_22rem]">
          <div><span className="font-medium">{x.tanim}</span><span className="block text-sm text-soluk tabular-nums">{[x.pozNo, `metraj ${miktar(x.metraj, x.birim)}`, `${para(x.fiyat)}/${x.birim}`].filter(Boolean).join(", ")}</span></div>
          {taslak ? <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 print:hidden"><SayiGirdi olcu={i.tip === "yuzde"} etiket={`${x.tanim}, yapılan toplam`} deger={i.deger} degis={(n) => il(x.kalemId, { tip: i.tip, deger: i.tip === "yuzde" ? Math.min(n ?? 0, 100) : n ?? 0 })} />
            <select aria-label={`${x.tanim}, giriş türü`} value={i.tip} onChange={(e) => il(x.kalemId, e.target.value === "yuzde" ? { tip: "yuzde", deger: x.metraj > 0 ? Math.min(100, Math.round((10000 * x.miktar) / x.metraj) / 100) : 0 } : { tip: "miktar", deger: x.miktar })}><option value="yuzde">%</option><option value="miktar">{x.birim}</option></select></div> : <span className="hidden lg:block print:hidden" />}
          <dl className="grid grid-cols-[1fr_1fr_1.4fr] gap-3 text-right tabular-nums"><div><dt className="text-sm text-soluk">Önceki</dt><dd>{sayi(x.onceki, x.birim === "adet" ? 0 : 2)}</dd></div><div><dt className="text-sm text-soluk">Bu hakediş</dt><dd className="font-medium">{sayi(x.bu, x.birim === "adet" ? 0 : 2)}</dd></div><div><dt className="text-sm text-soluk">Toplam tutar</dt><dd>{sayi(x.tutar)}</dd></div></dl>
        </li>); })}</ul></Kart>
    <div className="mt-4 grid items-start gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-2">
      <Kart as="section" className="print:hidden" aria-label="Fiyat farkı ve kesintiler">{taslak && <>
        <Baslik h="h3" ikon="kasa">Fiyat farkı ve kesintiler</Baslik>
        <Alan ad="Kümülatif fiyat farkı (TL)" className="mt-3 max-w-64"><SayiGirdi etiket="Kümülatif fiyat farkı" deger={h.fiyatFarki} degis={(n) => d((x) => ({ ...x, fiyatFarki: n ?? 0 }))} /></Alan>
        <ul className="mt-4 grid gap-2">{h.kesintiler.map((k) => <li key={k.id} className="grid grid-cols-[minmax(0,1fr)_8rem_2.75rem] gap-2"><input aria-label="Kesinti adı" placeholder="Ceza, avans, malzeme" value={k.ad} onChange={(e) => d((x) => ({ ...x, kesintiler: x.kesintiler.map((y) => (y.id === k.id ? { ...y, ad: e.target.value } : y)) }))} />
          <SayiGirdi etiket="Kesinti tutarı" bosMetin="TL" deger={k.tutar || null} degis={(n) => d((x) => ({ ...x, kesintiler: x.kesintiler.map((y) => (y.id === k.id ? { ...y, tutar: n ?? 0 } : y)) }))} /><button className="h-11 text-xl text-soluk" aria-label={`Kesintiyi sil: ${k.ad}`} onClick={() => d((x) => ({ ...x, kesintiler: x.kesintiler.filter((y) => y.id !== k.id) }))}>×</button></li>)}</ul>
        <button className="baglanti mt-2" onClick={() => d((x) => ({ ...x, kesintiler: [...x.kesintiler, { id: kimlik(), ad: "", tutar: 0 }] }))}>Kesinti ekle</button></>}
        {!taslak && <p className="text-soluk">Bu hakediş kilitli. Metraj, fiyat veya oran değişse de rakamları değişmez; fark sonraki hakedişe girer.</p>}</Kart>
      <Kart as="section" aria-labelledby="ic"><Baslik h="h3" ikon="hakedis" id="ic">Hakediş icmali</Baslik>
        <dl className="mt-3 tabular-nums">{hesap.map(([a, t, x], i) => <div key={i} className={`flex justify-between gap-4 py-1.5 ${x === "t" ? "border-y border-cizgi font-medium" : ""}`}><dt>{a}</dt><dd className="whitespace-nowrap">{sayi(t).replace("-", "−")}</dd></div>)}
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-murekkep pt-3"><dt>Net ödenecek</dt><dd className="text-3xl font-medium">{para(r.net)}</dd></div></dl>
        <div className="mt-5 flex flex-wrap items-center gap-4 print:hidden">
          {taslak && <><button className="dugme dugme-ana" disabled={!r.satirlar.length} onClick={() => d((x) => hakedisOnayla(x, s, v.kalemler, onceki))}>Onayla ve kilitle</button><SilDugmesi ad="Taslağı sil" onay="Kalıcı sil" sil={() => degistir((y) => ({ ...y, hakedisler: y.hakedisler.filter((x) => x.id !== h.id) }))} /></>}
          {h.durum === "onayli" && <><button className="dugme dugme-ana" onClick={() => d((x) => ({ ...x, durum: "odendi" }))}>Ödendi olarak işaretle</button>{sonMu && <SilDugmesi ad="Onayı geri al" onay="Kilidi aç, taslağa dön" sil={() => d(({ donuk: _, ...x }) => ({ ...x, durum: "taslak" }))} />}</>}
          {h.durum === "odendi" && <button className="baglanti" onClick={() => d((x) => ({ ...x, durum: "onayli" }))}>Ödenmedi olarak düzelt</button>}</div></Kart>
    </div></article>;
}
