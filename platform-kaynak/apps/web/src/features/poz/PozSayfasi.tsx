"use client";
import type { Birim, Disiplin } from "@santiye/core";
import { kimlik, pozYapistir, type Poz } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { Alan, Ust } from "../../components/Kabuk.tsx";
import { BosDurum, Kart } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";
import { useVeri } from "../../components/useVeri.ts";

export const BIRIMLER: Birim[] = ["m²", "m³", "m", "adet", "kg", "ton"];
const DISIPLIN: Record<Disiplin, string> = { kaba: "Kaba", ince: "İnce", elektrik: "Elektrik", mekanik: "Mekanik", diger: "Diğer" };

export function PozSayfasi() {
  const d = useVeri();
  const [ara, setAra] = useState(""), [dis, setDis] = useState<Disiplin | "">(""), [metin, setMetin] = useState(""), [mesaj, setMesaj] = useState(""), [acik, setAcik] = useState(false), [sinir, setSinir] = useState(50);
  if (!d) return <div className="min-h-96" />;
  const { v, degistir } = d, q = ara.toLocaleLowerCase("tr");
  const duzenle = (id: string, x: Partial<Poz>) => degistir((y) => ({ ...y, pozlar: y.pozlar.map((p) => (p.id === id ? { ...p, ...x } : p)) }));
  const liste = v.pozlar.filter((p) => (!dis || p.disiplin === dis) && (!q || `${p.pozNo} ${p.tanim}`.toLocaleLowerCase("tr").includes(q)));
  const pozEkle = <button className="dugme dugme-ana" onClick={() => { setAra(""); setDis(""); degistir((y) => ({ ...y, pozlar: [{ id: kimlik(), pozNo: "", tanim: "", birim: "m²", disiplin: "kaba", fiyat: null }, ...y.pozlar] })); }}>Poz ekle</button>;
  return (
    <div className="kap py-8">
      <Ust ikon="poz" baslik="Poz kütüphanesi"><button className="dugme" aria-expanded={acik} onClick={() => setAcik(!acik)}>Excel'den yapıştır</button>
        {v.pozlar.length > 0 && pozEkle}</Ust>
      <p className="mt-2 max-w-[65ch] text-soluk">Poz numaralarını ve birim fiyatları sen girersin. Hazır fiyat yüklü değildir.</p>
      {acik && <Kart as="form" className="mt-4" onSubmit={(o: FormEvent) => {
        o.preventDefault();
        const r = pozYapistir(metin), yeni = r.pozlar.filter((p, i) => r.pozlar.findLastIndex((x) => x.pozNo === p.pozNo) === i), m = new Map(yeni.map((p) => [p.pozNo, p])), var_ = new Set(v.pozlar.map((p) => p.pozNo));
        degistir((y) => ({ ...y, pozlar: [...y.pozlar.map((p) => { const n = m.get(p.pozNo); return n ? { ...p, ...n, disiplin: p.disiplin } : p; }), ...yeni.filter((p) => !var_.has(p.pozNo)).map((p) => ({ ...p, id: kimlik() }))] }));
        setMesaj(`${yeni.filter((p) => !var_.has(p.pozNo)).length} poz eklendi, ${yeni.filter((p) => var_.has(p.pozNo)).length} poz güncellendi${r.atlanan ? `, ${r.atlanan} satır okunamadı (başlık veya birim eksik)` : ""}.`);
        if (yeni.length) setMetin("");
      }}>
        <Alan ad="Sütun sırası: poz no, tanım, birim, birim fiyat"><textarea id="poz-metin" rows={6} value={metin} onChange={(o) => setMetin(o.target.value)} /></Alan>
        <button className="dugme dugme-ana mt-3" disabled={!metin.trim()}>Pozları al</button></Kart>}
      <p role="status" className="mt-2 min-h-6 text-sm">{mesaj}</p>
      {v.pozlar.length === 0 ? <BosDurum ikon="poz" baslik="Kütüphane boş" metin="Poz ekle veya elindeki listeyi Excel'den kopyalayıp yapıştır.">{pozEkle}</BosDurum> : <Kart className="pb-2 sm:pb-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]"><input id="poz-ara" type="search" aria-label="Poz ara" placeholder="Poz no veya tanım ara" value={ara} onChange={(o) => setAra(o.target.value)} />
          <select aria-label="Disiplin" value={dis} onChange={(o) => setDis(o.target.value as Disiplin | "")}><option value="">Tüm disiplinler</option>{Object.entries(DISIPLIN).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select></div>
        <ul className="mt-4 border-t border-cizgi">{liste.slice(0, sinir).map((p) => <li key={p.id} className="grid grid-cols-2 items-end gap-2 border-b border-cizgi py-2.5 last:border-0 lg:grid-cols-[9rem_minmax(0,1fr)_8rem_6rem_9rem_3rem]">
          <input aria-label="Poz no" placeholder="Poz no" value={p.pozNo} onChange={(o) => duzenle(p.id, { pozNo: o.target.value.trimStart() })} />
          <input className="order-first col-span-2 lg:order-none lg:col-span-1" aria-label="Tanım" placeholder="Tanım" value={p.tanim} onChange={(o) => duzenle(p.id, { tanim: o.target.value })} />
          <select aria-label="Disiplin" value={p.disiplin} onChange={(o) => duzenle(p.id, { disiplin: o.target.value as Disiplin })}>{Object.entries(DISIPLIN).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select>
          <select aria-label="Birim" value={p.birim} onChange={(o) => duzenle(p.id, { birim: o.target.value as Birim })}>{BIRIMLER.map((b) => <option key={b}>{b}</option>)}</select>
          <SayiGirdi etiket="Birim fiyat, TL" bosMetin="TL" deger={p.fiyat} degis={(f) => duzenle(p.id, { fiyat: f })} />
          <SilDugmesi ad="Sil" onay="Emin misin?" sil={() => degistir((y) => ({ ...y, pozlar: y.pozlar.filter((x) => x.id !== p.id) }))} /></li>)}</ul>
        {liste.length === 0 && <p className="py-6 text-soluk">Aramaya uyan poz yok.</p>}
        {liste.length > sinir && <button className="dugme my-4" onClick={() => setSinir(sinir + 100)}>Daha fazla göster ({liste.length - sinir})</button>}</Kart>}
    </div>
  );
}
