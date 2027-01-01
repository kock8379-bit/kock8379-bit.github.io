"use client";
import { yerelTarih } from "@santiye/core";
import { fotoAl, fotoKaydet, fotoSil, kimlik, type DefterGunu } from "@santiye/data";
import { useEffect, useState } from "react";
import { tarihYaz } from "../../components/bicim.ts";
import { Alan, SantiyeGerek, useOrtam, Ust } from "../../components/Kabuk.tsx";
import { Baslik, BilgiNotu, Kart } from "../../components/Kart.tsx";
import { SilDugmesi } from "../../components/SilDugmesi.tsx";

const HAVA = ["Açık", "Parçalı bulutlu", "Bulutlu", "Yağmurlu", "Karlı", "Rüzgârlı", "Sisli"];
const kaydir = (t: string, n: number) => { const d = new Date(`${t}T12:00`); d.setDate(d.getDate() + n); return yerelTarih(d); };

/** Telefon fotoğrafı birkaç MB'tır; uzun kenar 1600 piksele indirilir. */
async function kucult(f: File): Promise<Blob> {
  const g = await createImageBitmap(f), o = Math.min(1, 1600 / Math.max(g.width, g.height)), t = document.createElement("canvas");
  t.width = Math.round(g.width * o); t.height = Math.round(g.height * o); t.getContext("2d")!.drawImage(g, 0, 0, t.width, t.height); g.close();
  return new Promise((tamam, hata) => t.toBlob((b) => (b ? tamam(b) : hata(new Error("Fotoğraf çevrilemedi."))), "image/jpeg", 0.8));
}

export function DefterSayfasi() {
  const [tarih, setTarih] = useState(() => yerelTarih()), [hata, setHata] = useState(""), [yukleniyor, setYukleniyor] = useState(false), { indirilebilir } = useOrtam();
  return <SantiyeGerek baslik="Şantiye defteri" ikon="defter">{({ v, santiye, degistir }) => {
    const gunler = v.defter.filter((g) => g.santiyeId === santiye.id).sort((a, b) => b.tarih.localeCompare(a.tarih)), g = gunler.find((x) => x.tarih === tarih);
    const d = (f: (g: DefterGunu) => DefterGunu) => degistir((y) => { const e = y.defter.find((x) => x.santiyeId === santiye.id && x.tarih === tarih), t = f(e ?? { id: kimlik(), santiyeId: santiye.id, tarih, hava: "", sicaklik: "", isler: "", notlar: "", fotolar: [] }); return { ...y, defter: e ? y.defter.map((x) => (x.id === e.id ? t : x)) : [...y.defter, t] }; });
    const ekip = new Map<string, number>(); for (const p of v.personel) if (p.santiyeId === santiye.id && (v.puantaj[`${p.id}|${tarih}`]?.gun ?? 0) > 0) ekip.set(p.ekip || "Ekipsiz", (ekip.get(p.ekip || "Ekipsiz") ?? 0) + 1);
    const kisi = [...ekip.values()].reduce((a, b) => a + b, 0), mal = new Map(v.malzemeler.filter((m) => m.santiyeId === santiye.id).map((m) => [m.id, m])), gelen = v.stok.filter((h) => h.tur === "giris" && h.tarih === tarih && mal.has(h.malzemeId));
    const yukle = async (l: File[]) => { setYukleniyor(true); setHata(""); let n = 0;
      for (const f of l) try { const id = kimlik(); await fotoKaydet(id, await kucult(f)); d((x) => ({ ...x, fotolar: [...x.fotolar, id] })); } catch { n++; }
      if (n) setHata(`${n} fotoğraf eklenemedi. Dosya biçimi desteklenmiyor veya cihazda yer yok.`); setYukleniyor(false); };
    return <div className="kap py-8"><Ust ikon="defter" baslik="Şantiye defteri" deger={[`${gunler.length}`, "gün yazıldı"]} durum={{ a: g ? 1 : 0, hava: g?.hava ?? "" }}>{indirilebilir && g && <button className="dugme" onClick={() => print()}>Yazdır / PDF</button>}</Ust><p className="mt-1 hidden print:block">{santiye.ad}</p>
      <div className="mt-5 flex flex-wrap items-end gap-2 print:hidden"><button className="dugme w-11 px-0" aria-label="Önceki gün" onClick={() => setTarih(kaydir(tarih, -1))}>‹</button><input type="date" aria-label="Defter tarihi" className="w-44!" value={tarih} onChange={(o) => o.target.value && setTarih(o.target.value)} /><button className="dugme w-11 px-0" aria-label="Sonraki gün" onClick={() => setTarih(kaydir(tarih, 1))}>›</button></div>
      <p className="mt-2 text-sm text-soluk">{new Date(`${tarih}T12:00`).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. <span className="print:hidden">Yazdıkça kaydedilir.</span></p>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Kart as="section" aria-label="Gün kaydı" className="grid gap-4"><div className="grid grid-cols-2 gap-4"><Alan ad="Hava"><select value={g?.hava ?? ""} onChange={(o) => d((x) => ({ ...x, hava: o.target.value }))}><option value="">Seç</option>{HAVA.map((h) => <option key={h}>{h}</option>)}</select></Alan><Alan ad="Sıcaklık (°C)"><input type="number" value={g?.sicaklik ?? ""} onChange={(o) => d((x) => ({ ...x, sicaklik: o.target.value }))} /></Alan></div>
          <Alan ad="Yapılan işler"><textarea rows={5} className="field-sizing-content min-h-32" value={g?.isler ?? ""} onChange={(o) => d((x) => ({ ...x, isler: o.target.value }))} /></Alan><Alan ad="Notlar, aksaklıklar, gelen gidenler"><textarea rows={3} className="field-sizing-content min-h-24" value={g?.notlar ?? ""} onChange={(o) => d((x) => ({ ...x, notlar: o.target.value }))} /></Alan></Kart>
        <Kart as="section" aria-labelledby="df-o"><Baslik id="df-o" ikon="kisi">O gün sahada</Baslik><dl className="mt-3 grid gap-4"><div><dt className="etiket">Çalışan (puantajdan)</dt><dd>{kisi ? `${kisi} kişi: ${[...ekip].map(([a, n]) => `${a} ${n}`).join(", ")}` : "Bu gün için puantaj yok."}</dd></div>
          <div><dt className="etiket">Gelen malzeme (depodan)</dt><dd>{gelen.length ? <ul>{gelen.map((h) => <li key={h.id}>{mal.get(h.malzemeId)!.ad}, {h.miktar.toLocaleString("tr-TR")} {mal.get(h.malzemeId)!.birim}{h.irsaliyeNo && `, irsaliye ${h.irsaliyeNo}`}</li>)}</ul> : "Giriş yok."}</dd></div></dl></Kart>
        <Kart as="section" aria-labelledby="df-f" className="lg:col-span-2"><div className="flex flex-wrap items-center justify-between gap-3"><Baslik id="df-f" ikon="foto">Sahadan kareler</Baslik><label className="dugme relative cursor-pointer focus-within:outline-3 print:hidden">{yukleniyor ? "Ekleniyor…" : "Fotoğraf ekle"}<input type="file" accept="image/*" multiple disabled={yukleniyor} className="sr-only" onChange={(o) => { const l = [...(o.target.files ?? [])]; o.target.value = ""; if (l.length) void yukle(l); }} /></label></div>
          {hata && <BilgiNotu hata role="alert" className="mt-4">{hata}</BilgiNotu>}
          {g?.fotolar.length ? <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{g.fotolar.map((id, i) => <Foto key={id} id={id} ad={`${tarihYaz(tarih)}, ${i + 1}. fotoğraf`} sil={() => { d((x) => ({ ...x, fotolar: x.fotolar.filter((k) => k !== id) })); void fotoSil([id]).catch(() => {}); }} />)}</ul> : <p className="mt-3 text-soluk">Telefonda kamerayla çekip ekleyebilirsin. Fotoğraf bu cihazda kalır.</p>}</Kart>
      </div>
      {g && <div className="mt-3 print:hidden"><SilDugmesi ad="Bu günün kaydını sil" onay="Yazıları ve fotoğraflarıyla kalıcı sil" sil={() => { void fotoSil(g.fotolar).catch(() => {}); degistir((y) => ({ ...y, defter: y.defter.filter((x) => x.id !== g.id) })); }} /></div>}
      {gunler.length > 0 && <Kart as="section" aria-labelledby="df-g" className="mt-5 pb-2 sm:pb-3 print:hidden"><Baslik id="df-g" ikon="defter">Defterin diğer sayfaları</Baslik><ul className="mt-3 border-t border-cizgi">{gunler.map((x) => <li key={x.id} className="border-b border-cizgi last:border-0"><button className="flex min-h-12 w-full items-center gap-4 py-2 text-left" aria-current={x.tarih === tarih ? "date" : undefined} onClick={() => { setTarih(x.tarih); scrollTo(0, 0); }}><span className={`whitespace-nowrap tabular-nums ${x.tarih === tarih ? "font-bold" : ""}`}>{tarihYaz(x.tarih)}</span><span className="min-w-0 flex-1 truncate text-soluk">{x.isler || x.notlar || "Yazı yok"}</span>{x.fotolar.length > 0 && <span className="text-sm whitespace-nowrap text-soluk">{x.fotolar.length} foto</span>}</button></li>)}</ul></Kart>}
    </div>;
  }}</SantiyeGerek>;
}

function Foto({ id, ad, sil }: { id: string; ad: string; sil: () => void }) {
  const [u, setU] = useState<string | null | undefined>(undefined);
  useEffect(() => { let url = "", bitti = false; fotoAl(id).then((b) => { if (bitti) return; if (b) url = URL.createObjectURL(b); setU(url || null); }, () => setU(null)); return () => { bitti = true; if (url) URL.revokeObjectURL(url); }; }, [id]);
  return <li>{u ? <a href={u} target="_blank" rel="noreferrer"><img src={u} alt={ad} className="aspect-[4/3] w-full rounded-dugme bg-beton object-cover" /></a> : <div className="grid aspect-[4/3] place-items-center rounded-dugme bg-beton p-2 text-center text-sm text-soluk">{u === null ? "Fotoğraf bu cihazda yok" : ""}</div>}<div className="print:hidden"><SilDugmesi ad="Sil" onay="Emin misin?" sil={sil} /></div></li>;
}
