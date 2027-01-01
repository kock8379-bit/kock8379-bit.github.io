"use client";
import { bagliHareketler, cariBakiye, hesapBakiye, kasaYonu, yerelTarih, type Cari, type HareketTuru, type KasaHareketi } from "@santiye/core";
import { kimlik } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { hucre, indir, para, sayi, tarihYaz, trMetin } from "../../components/bicim.ts";
import { Ikon } from "../../components/Ikon.tsx";
import { Alan, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BosDurum, Kart, Rozet, Sekmeler } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

const TUR: Record<HareketTuru, string> = { gider: "Gider (kasadan çıktı)", odeme: "Cariye ödeme", tahsilat: "Para girişi", alis: "Gelen fatura (borç)", satis: "Kesilen fatura (alacak)" };
const CARI: Record<Cari["tur"], string> = { tedarikci: "Tedarikçi", taseron: "Taşeron", isveren: "İşveren", diger: "Diğer" };
type Satir = KasaHareketi & { kaynak?: "puantaj" | "hakedis" };

export function KasaSayfasi() {
  const [g, setG] = useState<"hareket" | "cari">("hareket"), [sinir, setSinir] = useState(50), { indirilebilir } = useOrtam();
  return <SantiyeGerek baslik="Kasa ve cari" ikon="kasa">{({ v, santiye, degistir }) => {
    const ad = new Map(v.personel.filter((p) => p.santiyeId === santiye.id).map((p) => [p.id, p.ad])), cad = new Map(v.cariler.map((c) => [c.id, c.ad])), el = v.kasa.filter((k) => k.santiyeId === santiye.id);
    const hepsi: Satir[] = [...el, ...bagliHareketler(santiye.id, v.avanslar.filter((a) => ad.has(a.personelId)).map((a) => ({ ...a, ad: ad.get(a.personelId)! })), v.sozlesmeler.filter((s) => s.santiyeId === santiye.id), v.hakedisler, v.kalemler)].sort((a, b) => b.tarih.localeCompare(a.tarih));
    const bakiye = v.cariler.map((c) => cariBakiye(c.id, el)), borc = -bakiye.filter((b) => b < 0).reduce((a, b) => a + b, 0), alacak = bakiye.filter((b) => b > 0).reduce((a, b) => a + b, 0);
    const elde = hesapBakiye("nakit", hepsi) + hesapBakiye("banka", hepsi), giren = hepsi.filter((h) => kasaYonu(h.tur) > 0).reduce((a, h) => a + h.tutar, 0);
    const isaretli = (h: Satir) => `${kasaYonu(h.tur) > 0 ? "+" : kasaYonu(h.tur) < 0 ? "−" : ""}${para(h.tutar)}`;
    const csv = () => indir("kasa.csv", "\ufeff" + [["Tarih", "Tür", "Cari", "Hesap", "Açıklama", "Tutar"], ...hepsi.map((h) => [tarihYaz(h.tarih), TUR[h.tur], hucre(cad.get(h.cariId ?? "") ?? ""), kasaYonu(h.tur) ? (h.hesap === "nakit" ? "Nakit" : "Banka") : "", hucre(h.aciklama), trMetin(h.tutar)])].map((r) => r.join(";")).join("\n"), "text/csv");
    return <div className="kap py-8"><Ust ikon="kasa" baslik="Kasa ve cari" deger={[sayi(elde, 0), "TL elde, kasa ve banka"]} durum={{ a: giren > 0 ? Math.max(0, elde) / giren : 0 }}>{indirilebilir && hepsi.length > 0 && <button className="dugme" onClick={csv}>CSV indir</button>}</Ust>
      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">{([["Nakit kasa", hesapBakiye("nakit", hepsi), "kasa", "renk-yesil"], ["Banka", hesapBakiye("banka", hepsi), "santiye", "renk-mavi"], ["Carilere borcumuz", borc, "hakedis", "renk-turuncu"], ["Carilerden alacağımız", alacak, "giris", "renk-mor"]] as const).map(([a, t, ik, r]) => <Kart key={a} className={`kart-renk sm:p-5 ${r}`}><dt className="flex items-center gap-2.5 text-sm leading-tight font-bold"><span className="ikon-kutu h-10 w-10"><Ikon ad={ik} boy={22} /></span>{a}</dt><dd className={`mt-3 text-lg font-bold tabular-nums sm:text-2xl ${t < 0 ? "text-kirmizi" : ""}`}>{para(t).replace("-", "−")}</dd></Kart>)}</dl>
      <Sekmeler etiket="Görünüm" secili={g} sec={setG} liste={[["hareket", "Hareketler"], ["cari", "Cariler"]]} />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">{g === "hareket" ? <>
        <HareketFormu cariler={v.cariler} ekle={(h) => degistir((y) => ({ ...y, kasa: [...y.kasa, { ...h, id: kimlik(), santiyeId: santiye.id }] }))} />
        {hepsi.length === 0 ? <BosDurum ikon="kasa" baslik="Hareket yok" metin="Yukarıdan ilk gideri, ödemeyi veya faturayı yaz. Avanslar ve ödenen hakedişler buraya kendiliğinden gelir." />
          : <Kart as="section" aria-labelledby="ks-h" className="pb-2 sm:pb-3"><Baslik id="ks-h" ikon="liste">Paranın izi</Baslik><p className="mt-1 text-sm text-soluk">Avanslar nakitten, ödenen hakedişler bankadan sayılır ve hakediş tarihiyle görünür. Bunları ayrıca yazma.</p>
            <ul className="mt-3 border-t border-cizgi">{hepsi.slice(0, sinir).map((h) => <li key={h.id} className="flex min-h-14 items-center gap-x-4 border-b border-cizgi py-2 last:border-0"><span className="min-w-0 flex-1 break-words">{h.aciklama || TUR[h.tur]}<span className="block text-sm text-soluk">{[tarihYaz(h.tarih), h.aciklama && TUR[h.tur], cad.get(h.cariId ?? ""), kasaYonu(h.tur) !== 0 && (h.hesap === "nakit" ? "nakit" : "banka")].filter(Boolean).join(", ")}</span></span>
              <span className="flex flex-col items-end gap-x-4 sm:flex-row sm:items-center"><span className={`font-medium whitespace-nowrap tabular-nums ${kasaYonu(h.tur) ? "" : "text-soluk"}`}>{isaretli(h)}</span>{h.kaynak ? <Rozet>{h.kaynak === "puantaj" ? "Puantajdan" : "Hakedişten"}</Rozet> : <SilDugmesi ad="Sil" onay="Emin misin?" sil={() => degistir((y) => ({ ...y, kasa: y.kasa.filter((x) => x.id !== h.id) }))} />}</span></li>)}</ul>
            {hepsi.length > sinir && <button className="dugme my-4" onClick={() => setSinir(sinir + 100)}>Daha fazla göster ({hepsi.length - sinir})</button>}</Kart>}</>
        : <><CariFormu ekle={(c) => degistir((y) => ({ ...y, cariler: [...y.cariler, { ...c, id: kimlik() }] }))} />
          {v.cariler.length === 0 ? <BosDurum ikon="kasa" baslik="Cari yok" metin="Alışveriş yaptığın firmayı ekle. Fatura ve ödeme yazdıkça borcu burada görürsün." /> : <Kart as="section" aria-labelledby="ks-c" className="pb-2 sm:pb-3"><Baslik id="ks-c" ikon="kisi">Kiminle ne hesabımız var?</Baslik><p className="mt-1 text-sm text-soluk">Bakiyeler yalnızca bu şantiyenindir. Sözleşmeli hakedişler cariye girmez, Hakediş ve Taşeron ekranında izlenir.</p>
            <ul className="mt-3 border-t border-cizgi">{v.cariler.map((c, i) => { const b = bakiye[i]!; return <li key={c.id} className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 border-b border-cizgi py-2 last:border-0"><span className="min-w-36 flex-1 font-medium">{c.ad}<span className="block text-sm font-normal text-soluk">{[CARI[c.tur], c.telefon].filter(Boolean).join(", ")}</span></span>
              <span className="text-right"><span className="font-medium tabular-nums">{para(Math.abs(b))}</span><span className="block text-sm text-soluk">{b < 0 ? "borcumuz" : b > 0 ? "alacağımız" : "hesap kapalı"}</span></span>{!v.kasa.some((k) => k.cariId === c.id) && <SilDugmesi ad="Sil" onay="Cariyi sil?" sil={() => degistir((y) => ({ ...y, cariler: y.cariler.filter((x) => x.id !== c.id) }))} />}</li>; })}</ul></Kart>}</>}
      </div></div>;
  }}</SantiyeGerek>;
}

function HareketFormu({ cariler, ekle }: { cariler: Cari[]; ekle: (h: Omit<KasaHareketi, "id" | "santiyeId">) => void }) {
  const [tur, setTur] = useState<HareketTuru>("gider"), [cari, setCari] = useState(""), [tarih, setTarih] = useState(() => yerelTarih()), [hesap, setHesap] = useState<"nakit" | "banka">("nakit"), [tutar, setTutar] = useState<number | null>(null), [not, setNot] = useState("");
  const gerek = tur === "alis" || tur === "satis" || tur === "odeme", uygun = !!tutar && !!tarih && (!gerek || !!cari);
  return <Kart as="form" aria-label="Yeni hareket" onSubmit={(o: FormEvent) => { o.preventDefault(); if (!uygun) return; ekle({ tur, cariId: tur === "gider" ? null : cari || null, tarih, hesap, tutar: tutar!, aciklama: not.trim() }); setTutar(null); setNot(""); }}>
    <Baslik ikon="arti" alt="Küçük büyük deme, hepsini yaz.">Para girdi mi, çıktı mı?</Baslik><div className="mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-3">
      <Alan ad="Tür" className="col-span-2 sm:col-span-1"><select value={tur} onChange={(o) => setTur(o.target.value as HareketTuru)}>{Object.entries(TUR).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select></Alan>
      {tur !== "gider" && <Alan ad={gerek ? "Cari" : "Cari (isteğe bağlı)"} className="col-span-2 sm:col-span-1"><select value={cari} onChange={(o) => setCari(o.target.value)}><option value="">{cariler.length ? "Seç" : "Önce Cariler'den ekle"}</option>{cariler.map((c) => <option key={c.id} value={c.id}>{c.ad}</option>)}</select></Alan>}
      {kasaYonu(tur) !== 0 && <Alan ad="Hesap"><select value={hesap} onChange={(o) => setHesap(o.target.value as "nakit" | "banka")}><option value="nakit">Nakit</option><option value="banka">Banka</option></select></Alan>}
      <Alan ad="Tutar (TL, KDV dahil)"><SayiGirdi etiket="Tutar, KDV dahil" deger={tutar} degis={setTutar} /></Alan><Alan ad="Tarih"><input type="date" required value={tarih} onChange={(o) => setTarih(o.target.value)} /></Alan><Alan ad="Açıklama" className="col-span-2 sm:col-span-1"><input value={not} placeholder="Yemek, akaryakıt, nakliye" onChange={(o) => setNot(o.target.value)} /></Alan></div>
    <button className="dugme dugme-ana mt-4 w-full sm:w-auto" disabled={!uygun}>Kaydet</button></Kart>;
}
function CariFormu({ ekle }: { ekle: (c: Omit<Cari, "id">) => void }) {
  const [ad, setAd] = useState(""), [tur, setTur] = useState<Cari["tur"]>("tedarikci"), [tel, setTel] = useState("");
  return <Kart as="form" className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(o: FormEvent) => { o.preventDefault(); if (ad.trim()) { ekle({ ad: ad.trim(), tur, telefon: tel.trim() }); setAd(""); setTel(""); } }}>
    <Baslik ikon="arti" className="sm:col-span-full mb-1" alt="Alışveriş yaptığın firmayı bir kez ekle.">Yeni cari ekle</Baslik>
    <Alan ad="Firma veya kişi"><input value={ad} onChange={(o) => setAd(o.target.value)} /></Alan><Alan ad="Tür"><select value={tur} onChange={(o) => setTur(o.target.value as Cari["tur"])}>{Object.entries(CARI).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select></Alan><Alan ad="Telefon"><input type="tel" value={tel} onChange={(o) => setTel(o.target.value)} /></Alan><button className="dugme dugme-ana" disabled={!ad.trim()}>Cari ekle</button></Kart>;
}
