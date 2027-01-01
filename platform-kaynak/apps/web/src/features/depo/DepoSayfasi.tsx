"use client";
import { depoDoluluk } from "../../components/ilerleme.ts";
import { stokOzeti, talepDurumu, teslimAlinan, yerelTarih, yuvarla, type Malzeme, type StokHareketi, type Talep, type TalepDurumu } from "@santiye/core";
import { kimlik, type Veri } from "@santiye/data";
import { useState, type FormEvent } from "react";
import { hucre, indir, para, tarihYaz, trMetin } from "../../components/bicim.ts";
import { Alan, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BilgiNotu, BosDurum, Cubuk, Kart, Rozet, Sekmeler } from "../../components/Kart.tsx";
import { SayiGirdi } from "../../components/SayiGirdi.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

type Degis = (f: (v: Veri) => Veri) => void;
const BIRIM = ["adet", "torba", "kg", "ton", "m", "m²", "m³", "paket", "litre"];
const DURUM: Record<TalepDurumu, string> = { talep: "Teklif bekliyor", teklif: "Karar bekliyor", siparis: "Sipariş verildi", kismi: "Kısmen geldi", tamam: "Tamamlandı", iptal: "İptal" };
const mik = (n: number, birim: string) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: 3 })} ${birim}`;

export function DepoSayfasi() {
  const [g, setG] = useState<"stok" | "talep">("stok"), { indirilebilir } = useOrtam();
  return <SantiyeGerek baslik="Depo ve satınalma" ikon="depo">{({ v, santiye, degistir }) => {
    const mal = v.malzemeler.filter((m) => m.santiyeId === santiye.id), ad = new Map(mal.map((m) => [m.id, m])), stok = v.stok.filter((h) => ad.has(h.malzemeId)).sort((a, b) => b.tarih.localeCompare(a.tarih));
    const csv = () => indir("stok-hareketleri.csv", "\ufeff" + [["Tarih", "Tür", "Malzeme", "Miktar", "Birim", "İrsaliye", "Açıklama"], ...stok.map((h) => { const m = ad.get(h.malzemeId)!; return [tarihYaz(h.tarih), h.tur === "giris" ? "Giriş" : "Çıkış", hucre(m.ad), trMetin(h.miktar), m.birim, hucre(h.irsaliyeNo), hucre(h.aciklama)]; })].map((r) => r.join(";")).join("\n"), "text/csv");
    return <div className="kap py-8"><Ust ikon="depo" baslik="Depo ve satınalma" deger={[`${mal.length}`, "çeşit malzeme"]} durum={{ n: mal.length, a: depoDoluluk(v, santiye.id) }}>{g === "stok" && indirilebilir && stok.length > 0 && <button className="dugme" onClick={csv}>CSV indir</button>}</Ust>
      <Sekmeler etiket="Görünüm" secili={g} sec={setG} liste={[["stok", "Stok"], ["talep", "Talep ve sipariş"]]} />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
        {g === "stok" && <MalzemeFormu ekle={(m) => degistir((y) => ({ ...y, malzemeler: [...y.malzemeler, { ...m, id: kimlik(), santiyeId: santiye.id }] }))} />}
        {mal.length === 0 ? <BosDurum ikon="depo" baslik="Malzeme yok" metin="Önce malzemeyi tanımla. Sonra irsaliyeyle giriş, kullanıldıkça çıkış yaz."><button className="dugme dugme-ana" onClick={() => { setG("stok"); requestAnimationFrame(() => document.getElementById("mz-ad")?.focus()); }}>İlk malzemeyi ekle</button></BosDurum>
          : g === "stok" ? <Stok mal={mal} stok={stok} v={v} degistir={degistir} /> : <Talepler mal={mal} v={v} santiyeId={santiye.id} degistir={degistir} />}
      </div></div>;
  }}</SantiyeGerek>;
}

function MalzemeFormu({ ekle }: { ekle: (m: Omit<Malzeme, "id" | "santiyeId">) => void }) {
  const [ad, setAd] = useState(""), [birim, setBirim] = useState("adet"), [kritik, setKritik] = useState<number | null>(null);
  return <Kart as="form" className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_8rem_12rem_auto]" onSubmit={(o: FormEvent) => { o.preventDefault(); if (!ad.trim()) return; ekle({ ad: ad.trim(), birim, kritik: kritik ?? 0 }); setAd(""); setKritik(null); }}>
    <Baslik ikon="arti" className="sm:col-span-full mb-1" alt="Bir kez tanımla, sonra giriş ve çıkışını yaz.">Yeni malzeme tanımla</Baslik>
    <Alan ad="Malzeme adı"><input id="mz-ad" value={ad} onChange={(o) => setAd(o.target.value)} /></Alan><Alan ad="Birim"><select value={birim} onChange={(o) => setBirim(o.target.value)}>{BIRIM.map((b) => <option key={b}>{b}</option>)}</select></Alan>
    <Alan ad="Bu miktara inince uyar"><SayiGirdi etiket="Uyarı miktarı" bosMetin="Uyarma" deger={kritik} degis={setKritik} /></Alan><button className="dugme dugme-ana" disabled={!ad.trim()}>Malzeme ekle</button></Kart>;
}

function Stok({ mal, stok, v, degistir }: { mal: Malzeme[]; stok: StokHareketi[]; v: Veri; degistir: Degis }) {
  const [tur, setTur] = useState<StokHareketi["tur"]>("cikis"), [mid, setMid] = useState(mal[0]!.id), [miktar, setMiktar] = useState<number | null>(null), [tarih, setTarih] = useState(() => yerelTarih()), [not, setNot] = useState(""), [sinir, setSinir] = useState(30), [hata, setHata] = useState("");
  const m = mal.find((x) => x.id === mid) ?? mal[0]!, kalan = stokOzeti(m.id, stok).kalan, fazla = tur === "cikis" && miktar !== null && miktar > kalan;
  const sil = (h: StokHareketi) => { const o = stokOzeti(h.malzemeId, stok.filter((x) => x.id !== h.id)); if (o.kalan < 0) { setHata("Bu giriş silinemez, gelen malzemenin bir kısmı kullanılmış. Önce çıkışı sil."); return; } setHata(""); degistir((y) => ({ ...y, stok: y.stok.filter((x) => x.id !== h.id) })); };
  return <><Kart as="section" aria-labelledby="st-b" className="pb-2 sm:pb-3"><Baslik id="st-b" ikon="depo">Depoda ne var?</Baslik><p className="mt-1 text-sm text-soluk">Çubuk, gelen malzemeden kalanı gösterir. Kırmızı çizgi uyarı sınırıdır.</p><ul className="mt-3 border-t border-cizgi">{mal.map((x) => { const o = stokOzeti(x.id, stok), az = x.kritik > 0 && o.kalan <= x.kritik, bos = !stok.some((h) => h.malzemeId === x.id) && !v.talepler.some((t) => t.malzemeId === x.id); return <li key={x.id} className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 border-b border-cizgi py-2 last:border-0">
      <span className="min-w-36 flex-1"><span className="font-medium">{x.ad}</span><span className="block text-sm text-soluk tabular-nums">Giren {mik(o.giris, x.birim)}, kullanılan {mik(o.cikis, x.birim)}</span>{o.giris > 0 && <Cubuk oran={(100 * o.kalan) / o.giris} isaret={x.kritik > 0 ? (100 * x.kritik) / o.giris : undefined} className="mt-1.5 h-2 max-w-md" />}</span>{az && <Rozet tur="sari">Azaldı</Rozet>}<strong className="text-lg font-medium tabular-nums">{mik(o.kalan, x.birim)}</strong>
      {bos && <SilDugmesi ad="Sil" onay="Malzemeyi sil?" sil={() => degistir((y) => ({ ...y, malzemeler: y.malzemeler.filter((k) => k.id !== x.id) }))} />}</li>; })}</ul></Kart>
    <Kart as="form" aria-label="Stok hareketi" onSubmit={(o: FormEvent) => { o.preventDefault(); if (!miktar || fazla) return; degistir((y) => ({ ...y, stok: [...y.stok, { id: kimlik(), malzemeId: m.id, tarih, tur, miktar, irsaliyeNo: tur === "giris" ? not.trim() : "", aciklama: tur === "cikis" ? not.trim() : "" }] })); setMiktar(null); setNot(""); }}>
      <Baslik ikon="giris" alt="Yaz ki stok hep doğru kalsın.">Malzeme geldi mi, gitti mi?</Baslik><div className="mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,1.5fr)_8rem_8rem_11rem_minmax(0,1.5fr)_auto]">
        <Alan ad="Malzeme" className="col-span-2 lg:col-span-1"><select value={m.id} onChange={(o) => setMid(o.target.value)}>{mal.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}</select></Alan><Alan ad="Hareket"><select value={tur} onChange={(o) => setTur(o.target.value as StokHareketi["tur"])}><option value="cikis">Çıkış</option><option value="giris">Giriş</option></select></Alan>
        <Alan ad={`Miktar (${m.birim})`}><SayiGirdi etiket="Miktar" deger={miktar} degis={setMiktar} /></Alan><Alan ad="Tarih" className="col-span-2 lg:col-span-1"><input type="date" required value={tarih} onChange={(o) => setTarih(o.target.value)} /></Alan>
        <Alan ad={tur === "giris" ? "İrsaliye no" : "Nerede kullanıldı"} className="col-span-2 lg:col-span-1"><input value={not} onChange={(o) => setNot(o.target.value)} /></Alan><button className="dugme dugme-ana col-span-2 lg:col-span-1" disabled={!miktar || fazla}>Kaydet</button></div>
      {fazla && <p role="alert" className="mt-3 text-sm text-kirmizi">Depoda {mik(kalan, m.birim)} var, daha fazlası çıkamaz.</p>}</Kart>
    {hata && <BilgiNotu hata role="alert">{hata}</BilgiNotu>}
    {stok.length > 0 && <Kart as="section" aria-labelledby="st-h" className="pb-2 sm:pb-3"><Baslik id="st-h" ikon="saat">Son giriş ve çıkışlar</Baslik><ul className="mt-3 border-t border-cizgi">{stok.slice(0, sinir).map((h) => { const x = mal.find((k) => k.id === h.malzemeId)!; return <li key={h.id} className="flex min-h-12 items-center gap-4 border-b border-cizgi py-1 last:border-0">
      <span className="min-w-0 flex-1">{x.ad}<span className="block text-sm break-words text-soluk">{[tarihYaz(h.tarih), h.irsaliyeNo && `irsaliye ${h.irsaliyeNo}`, h.aciklama].filter(Boolean).join(", ")}</span></span><span className="font-medium whitespace-nowrap tabular-nums">{h.tur === "giris" ? "+" : "−"}{mik(h.miktar, x.birim)}</span><SilDugmesi ad="Sil" onay="Emin misin?" sil={() => sil(h)} /></li>; })}</ul>
      {stok.length > sinir && <button className="dugme my-4" onClick={() => setSinir(sinir + 100)}>Daha fazla göster ({stok.length - sinir})</button>}</Kart>}</>;
}

function Talepler({ mal, v, santiyeId, degistir }: { mal: Malzeme[]; v: Veri; santiyeId: string; degistir: Degis }) {
  const [mid, setMid] = useState(mal[0]!.id), [miktar, setMiktar] = useState<number | null>(null), [gerekli, setGerekli] = useState(""), [not, setNot] = useState("");
  const liste = v.talepler.filter((t) => t.santiyeId === santiyeId).sort((a, b) => b.no - a.no), m = mal.find((x) => x.id === mid) ?? mal[0]!;
  return <><Kart as="form" aria-label="Yeni talep" onSubmit={(o: FormEvent) => { o.preventDefault(); if (!miktar) return; degistir((y) => ({ ...y, talepler: [...y.talepler, { id: kimlik(), santiyeId, no: Math.max(0, ...y.talepler.filter((t) => t.santiyeId === santiyeId).map((t) => t.no)) + 1, tarih: yerelTarih(), malzemeId: m.id, miktar, gerekli, aciklama: not.trim(), teklifler: [], secilen: null, iptal: false }] })); setMiktar(null); setNot(""); }}>
      <Baslik ikon="arti" alt="İste, teklifleri karşılaştır, en uygununa sipariş ver.">Sahaya ne lazım?</Baslik><div className="mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,1.5fr)_8rem_11rem_minmax(0,1.5fr)_auto]">
        <Alan ad="Malzeme" className="col-span-2 lg:col-span-1"><select value={m.id} onChange={(o) => setMid(o.target.value)}>{mal.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}</select></Alan><Alan ad={`Miktar (${m.birim})`}><SayiGirdi etiket="İstenen miktar" deger={miktar} degis={setMiktar} /></Alan>
        <Alan ad="Gereken tarih"><input type="date" value={gerekli} onChange={(o) => setGerekli(o.target.value)} /></Alan><Alan ad="Nerede kullanılacak" className="col-span-2 lg:col-span-1"><input value={not} onChange={(o) => setNot(o.target.value)} /></Alan><button className="dugme dugme-ana col-span-2 lg:col-span-1" disabled={!miktar}>Talep aç</button></div></Kart>
    <datalist id="firma-listesi">{v.cariler.map((c) => <option key={c.id} value={c.ad} />)}</datalist>
    {liste.length === 0 ? <p className="text-soluk">Henüz talep yok. Talep aç, teklifleri yaz, birini seçince sipariş olur.</p> : <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5 lg:grid-cols-2 lg:items-start">{liste.map((t) => <TalepKarti key={t.id} t={t} m={mal.find((x) => x.id === t.malzemeId)!} v={v} degistir={degistir} />)}</ul>}</>;
}

const ASAMA: Record<TalepDurumu, number> = { talep: 1, teklif: 2, siparis: 3, kismi: 3, tamam: 4, iptal: 0 };
/** Talebin yolculuğu: n'inci adıma gelindi. */
const Asama = ({ n }: { n: number }) => <ol className="mt-4 grid grid-cols-4 gap-1.5 text-[13px]" aria-label="Aşama">{["İstendi", "Teklif", "Sipariş", "Geldi"].map((a, i) => <li key={a} aria-current={i + 1 === n ? "step" : undefined} className={i < n ? "font-bold" : "text-soluk"}><span className={`mb-1 block h-2 rounded-full ${i < n ? "bg-(--renk)" : "bg-beton"}`} />{a}</li>)}</ol>;

function TalepKarti({ t, m, v, degistir }: { t: Talep; m: Malzeme; v: Veri; degistir: Degis }) {
  const [firma, setFirma] = useState(""), [fiyat, setFiyat] = useState<number | null>(null), [gelen, setGelen] = useState<number | null>(null), [irs, setIrs] = useState("");
  const d = (f: (t: Talep) => Talep) => degistir((y) => ({ ...y, talepler: y.talepler.map((x) => (x.id === t.id ? f(x) : x)) }));
  const durum = talepDurumu(t, v.stok), alinan = teslimAlinan(t.id, v.stok), sec = t.teklifler.find((x) => x.id === t.secilen), enDusuk = Math.min(...t.teklifler.map((x) => x.birimFiyat)), secimde = durum === "talep" || durum === "teklif";
  const faturali = v.kasa.some((k) => k.id === `fatura-${t.id}`), tutar = sec ? yuvarla(sec.birimFiyat * alinan) : 0;
  const fatura = () => sec && degistir((y) => { const var_ = y.cariler.find((c) => c.ad.toLocaleLowerCase("tr") === sec.firma.toLocaleLowerCase("tr")), id = var_?.id ?? kimlik();
    return { ...y, cariler: var_ ? y.cariler : [...y.cariler, { id, ad: sec.firma, tur: "tedarikci", telefon: "" }], kasa: [...y.kasa, { id: `fatura-${t.id}`, santiyeId: t.santiyeId, tarih: yerelTarih(), tur: "alis", cariId: id, hesap: "nakit", tutar, aciklama: `${t.no} nolu talep, ${m.ad}` }] }; });
  return <Kart as="li" serit={secimde ? "sari" : "soluk"}>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Baslik ikon="depo">{m.ad}</Baslik><Rozet tur={secimde ? "sari" : durum === "siparis" || durum === "kismi" ? "koyu" : undefined}>{DURUM[durum]}</Rozet></div>
    <p className="mt-1 text-soluk">{t.no} nolu talep, {mik(t.miktar, m.birim)}{t.gerekli && `, ${tarihYaz(t.gerekli)} tarihine kadar`}{t.aciklama && `, ${t.aciklama}`}</p>
    {!t.iptal && <Asama n={ASAMA[durum]} />}
    {secimde && <>{t.teklifler.length > 0 && <ul className="mt-3 border-t border-cizgi">{t.teklifler.map((q) => <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-cizgi py-2"><span className="min-w-36 flex-1">{q.firma}<span className="block text-sm text-soluk tabular-nums">{para(q.birimFiyat)}/{m.birim}, toplam {para(yuvarla(q.birimFiyat * t.miktar))}</span></span>{t.teklifler.length > 1 && q.birimFiyat === enDusuk && <Rozet>En düşük</Rozet>}
        <button className="dugme" onClick={() => d((x) => ({ ...x, secilen: q.id }))}>Sipariş ver</button><SilDugmesi ad="Sil" onay="Emin misin?" sil={() => d((x) => ({ ...x, teklifler: x.teklifler.filter((k) => k.id !== q.id) }))} /></li>)}</ul>}
      <form className="mt-4 grid grid-cols-[minmax(0,1fr)_8rem] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto]" onSubmit={(o) => { o.preventDefault(); if (firma.trim() && fiyat) { d((x) => ({ ...x, teklifler: [...x.teklifler, { id: kimlik(), firma: firma.trim(), birimFiyat: fiyat }] })); setFirma(""); setFiyat(null); } }}>
        <Alan ad="Firma"><input list="firma-listesi" value={firma} onChange={(o) => setFirma(o.target.value)} /></Alan><Alan ad="Birim fiyat (TL)"><SayiGirdi etiket="Teklif birim fiyatı, KDV dahil" bosMetin="KDV dahil" deger={fiyat} degis={setFiyat} /></Alan><button className="dugme col-span-2 sm:col-span-1" disabled={!firma.trim() || !fiyat}>Teklif ekle</button></form></>}
    {sec && !t.iptal && <p className="mt-3 border-t border-cizgi pt-3">{sec.firma}, {para(sec.birimFiyat)}/{m.birim}<span className="block text-sm text-soluk tabular-nums">Gelen {mik(alinan, m.birim)}, kalan {mik(Math.max(0, yuvarla(t.miktar - alinan, 3)), m.birim)}</span></p>}
    {(durum === "siparis" || durum === "kismi") && <form className="mt-4 grid grid-cols-2 items-end gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto]" onSubmit={(o) => { o.preventDefault(); if (!gelen) return; degistir((y) => ({ ...y, stok: [...y.stok, { id: kimlik(), malzemeId: m.id, tarih: yerelTarih(), tur: "giris", miktar: gelen, irsaliyeNo: irs.trim(), aciklama: `${t.no} nolu talep, ${sec!.firma}`, talepId: t.id }] })); setGelen(null); setIrs(""); }}>
      <Alan ad={`Gelen (${m.birim})`}><SayiGirdi etiket="Gelen miktar" deger={gelen} degis={setGelen} /></Alan><Alan ad="İrsaliye no"><input value={irs} onChange={(o) => setIrs(o.target.value)} /></Alan><button className="dugme dugme-ana col-span-2 sm:col-span-1" disabled={!gelen}>Depoya al</button></form>}
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
      {durum === "tamam" && (faturali ? <span className="text-sm text-soluk">Faturası kasaya işlendi.</span> : <button className="dugme" onClick={fatura}>{para(tutar)} faturayı kasaya işle</button>)}
      {durum === "siparis" && <button className="baglanti" onClick={() => d((x) => ({ ...x, secilen: null }))}>Siparişten vazgeç</button>}
      {t.iptal ? <button className="baglanti" onClick={() => d((x) => ({ ...x, iptal: false }))}>İptali geri al</button> : durum !== "tamam" && durum !== "kismi" && <button className="baglanti" onClick={() => d((x) => ({ ...x, iptal: true }))}>Talebi iptal et</button>}
      {alinan === 0 && <SilDugmesi ad="Sil" onay="Talebi kalıcı sil" sil={() => degistir((y) => ({ ...y, talepler: y.talepler.filter((x) => x.id !== t.id) }))} />}</div>
  </Kart>;
}
