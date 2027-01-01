"use client";
import { ilerleme } from "../../components/ilerleme.ts";
import { cezaHakedisi, hakedisHesapla, kalemToplami, yerelTarih, type Ceza, type Sozlesme } from "@santiye/core";
import { kimlik, type Veri } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { para, sayi, tarihYaz } from "../../components/bicim.ts";
import { Alan, Bag, SantiyeGerek, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BosDurum, Cubuk, Kart, Rozet } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

type Degis = (f: (v: Veri) => Veri) => void;
export const TaseronSayfasi = () => <SantiyeGerek baslik="Taşeron" ikon="taseron">{({ v, santiye, degistir }) => {
  const sz = v.sozlesmeler.filter((s) => s.santiyeId === santiye.id && s.tur === "taseron");
  return <div className="kap py-8"><Ust ikon="taseron" baslik="Taşeron" deger={[`${sz.length}`, "ekip sözleşmeli"]} durum={{ n: sz.length, a: ilerleme(v, santiye.id, "taseron").oran / 100 }} /><p className="mt-4 text-sm text-soluk">Sözleşme ve birim fiyatlar Hakediş ekranından düzenlenir.</p>
    {sz.length === 0 ? <div className="mt-6"><BosDurum ikon="taseron" baslik="Taşeron sözleşmesi yok" metin="Hakediş ekranında sözleşme ekle ve türünü Taşeron seç."><Bag b="hakedis" className="dugme dugme-ana">Hakedişe git</Bag></BosDurum></div>
      : <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">{sz.map((s) => <TaseronKarti key={s.id} s={s} v={v} degistir={degistir} />)}</div>}</div>;
}}</SantiyeGerek>;

function TaseronKarti({ s, v, degistir }: { s: Sozlesme; v: Veri; degistir: Degis }) {
  const hl = v.hakedisler.filter((h) => h.sozlesmeId === s.id).sort((a, b) => a.no - b.no), hesap = hl.map((h, i) => ({ h, r: hakedisHesapla(h, s, v.kalemler, hl[i - 1]) }));
  const bedel = v.kalemler.reduce((t, k) => t + (k.id in s.fiyatlar ? kalemToplami(k.satirlar).net * s.fiyatlar[k.id]! : 0), 0), son = hesap[hesap.length - 1];
  const net = (d: string) => hesap.filter((x) => x.h.durum === d).reduce((t, x) => t + x.r.net, 0), taslak = hl.find((h) => h.durum === "taslak");
  const cezalar = v.cezalar.filter((c) => c.sozlesmeId === s.id).sort((a, b) => b.tarih.localeCompare(a.tarih)), bekleyen = cezalar.filter((c) => !cezaHakedisi(c, v.hakedisler));
  const isle = () => taslak && degistir((y) => ({ ...y, hakedisler: y.hakedisler.map((h) => (h.id === taslak.id ? { ...h, kesintiler: [...h.kesintiler, ...bekleyen.map((c) => ({ id: c.id, ad: `Ceza: ${c.ad}`, tutar: c.tutar }))] } : h)) }));
  const ozet: [string, string][] = [["Sözleşme bedeli", para(bedel)], ["Yapılan iş", para(son?.r.imalat ?? 0)], ["Ödenen net", para(net("odendi"))], ["Ödenecek net", para(net("onayli"))], ["Tutulan teminat", para(hesap.filter((x) => x.h.durum !== "taslak").reduce((t, x) => t + x.r.teminat, 0))]];
  return <Kart as="section" aria-label={s.taraf || "Adsız taşeron"}>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Baslik ikon="taseron">{s.taraf || "Adsız taşeron"}</Baslik>{taslak && <Rozet tur="sari">{taslak.no} nolu taslak</Rozet>}</div><p className="mt-2 text-soluk">{s.konu || "İşin konusu girilmedi"}{bedel > 0 && son && `, işin %${sayi((100 * son.r.imalat) / bedel, 1)} kadarı yapıldı`}</p>{bedel > 0 && <Cubuk oran={(100 * (son?.r.imalat ?? 0)) / bedel} className="mt-3 h-4" />}
    <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-cizgi py-4 sm:grid-cols-3 lg:grid-cols-5">{ozet.map(([a, d]) => <div key={a}><dt className="etiket">{a}</dt><dd className="font-medium tabular-nums">{d}</dd></div>)}</dl>
    <Baslik h="h3" className="mt-5" ikon="uyari" alt="Yaz, tek dokunuşla hakedişten düşülsün.">Cezalar</Baslik>
    <CezaFormu ekle={(c) => degistir((y) => ({ ...y, cezalar: [...y.cezalar, { ...c, id: kimlik(), sozlesmeId: s.id }] }))} />
    {cezalar.length > 0 && <ul className="mt-3 border-t border-cizgi">{cezalar.map((c) => { const h = cezaHakedisi(c, v.hakedisler); return <li key={c.id} className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 border-b border-cizgi py-1 last:border-0">
      <span className="min-w-40 flex-1">{c.ad}<span className="block text-sm text-soluk">{tarihYaz(c.tarih)}</span></span><span className="font-medium tabular-nums">{para(c.tutar)}</span>
      {h ? <Rozet>{h.no} nolu hakedişte</Rozet> : <><Rozet tur="sari">Bekliyor</Rozet><SilDugmesi ad="Sil" onay="Cezayı sil?" sil={() => degistir((y) => ({ ...y, cezalar: y.cezalar.filter((x) => x.id !== c.id) }))} /></>}</li>; })}</ul>}
    {bekleyen.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-3"><button className="dugme dugme-ana" disabled={!taslak} onClick={isle}>Bekleyenleri hakedişe işle</button>
      <span className="text-sm text-soluk">{taslak ? `${taslak.no} nolu taslağa kesinti olarak eklenir.` : "Önce Hakediş ekranında yeni hakediş aç."}</span></div>}
  </Kart>;
}
function CezaFormu({ ekle }: { ekle: (c: Omit<Ceza, "id" | "sozlesmeId">) => void }) {
  const [ad, setAd] = useState(""), [tarih, setTarih] = useState(() => yerelTarih()), [tutar, setTutar] = useState<number | null>(null);
  return <form className="mt-3 grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_11rem_9rem_auto]" onSubmit={(o: FormEvent) => { o.preventDefault(); if (ad.trim() && tutar) { ekle({ ad: ad.trim(), tarih, tutar }); setAd(""); setTutar(null); } }}>
    <Alan ad="Ceza nedeni"><input value={ad} placeholder="İSG, gecikme, hasar" onChange={(o) => setAd(o.target.value)} /></Alan><Alan ad="Tarih"><input type="date" required value={tarih} onChange={(o) => setTarih(o.target.value)} /></Alan>
    <Alan ad="Tutar (TL)"><SayiGirdi etiket="Ceza tutarı" deger={tutar} degis={setTutar} /></Alan><button className="dugme" disabled={!ad.trim() || !tutar}>Ceza ekle</button></form>;
}
