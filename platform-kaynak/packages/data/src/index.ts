/** Veri erişimi. Ekranlar yalnızca bu dosyayı bilir; Supabase sürümü aynı arayüzle eklenecek. */
import { fotoAl, fotoKaydet } from "./foto.ts";
import type { Avans, Birim, Cari, Ceza, Disiplin, Hakedis, KasaHareketi, Malzeme, MesaiKurali, MetrajKalemi, Personel, PuantajKaydi, Sozlesme, StokHareketi, Talep } from "@santiye/core";

export interface Santiye { id: string; ad: string; isveren: string; il: string; baslangic: string; bitis: string; ornek?: boolean }
export interface Poz { id: string; pozNo: string; tanim: string; birim: Birim; disiplin: Disiplin; fiyat: number | null }
export type SantiyeKalemi = MetrajKalemi & { santiyeId: string };
/** Günde bir kayıt. Çalışan sayısı ve gelen malzeme burada tutulmaz, puantaj ve depodan okunur. */
export interface DefterGunu { id: string; santiyeId: string; tarih: string; hava: string; sicaklik: string; isler: string; notlar: string; fotolar: string[] }
export interface Veri {
  surum: 2;
  etkin: string | null;
  santiyeler: Santiye[];
  pozlar: Poz[];
  kalemler: SantiyeKalemi[];
  personel: Personel[];
  /** anahtar: personelId|YYYY-AA-GG */
  puantaj: Record<string, PuantajKaydi>;
  avanslar: Avans[];
  mesai: MesaiKurali;
  sozlesmeler: Sozlesme[];
  hakedisler: Hakedis[];
  cezalar: Ceza[];
  malzemeler: Malzeme[];
  stok: StokHareketi[];
  talepler: Talep[];
  cariler: Cari[];
  kasa: KasaHareketi[];
  defter: DefterGunu[];
}
export const bosVeri = (): Veri => ({ surum: 2, etkin: null, santiyeler: [], pozlar: [], kalemler: [], personel: [], puantaj: {}, avanslar: [], mesai: { gunlukSaat: 7.5, katsayi: 1.5 }, sozlesmeler: [], hakedisler: [],
  cezalar: [], malzemeler: [], stok: [], talepler: [], cariler: [], kasa: [], defter: [] });
export const kimlik = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const ANAHTAR = "santiye.veri.v2", ESKI = "santiye.metraj.v1";

export function veriCoz(metin: string): Veri {
  const v = JSON.parse(metin) as Partial<Veri>;
  if (v.surum !== 2 || !Array.isArray(v.santiyeler) || !Array.isArray(v.kalemler) || !Array.isArray(v.hakedisler)) throw new Error("Bu dosya bir şantiye yedeği değil.");
  return { ...bosVeri(), ...v };
}

function yukle(): Veri {
  try {
    const m = localStorage.getItem(ANAHTAR);
    if (m) return veriCoz(m);
    // İlk sürümde cetvel şantiyesiz saklanıyordu.
    const e = JSON.parse(localStorage.getItem(ESKI) ?? "[]") as MetrajKalemi[];
    if (e.length) return { ...bosVeri(), etkin: "ilk", santiyeler: [{ id: "ilk", ad: "İlk şantiye", isveren: "", il: "", baslangic: "", bitis: "" }], kalemler: e.map((k) => ({ ...k, santiyeId: "ilk" })) };
  } catch { /* bozuk veya erişilemeyen kayıt: boş başla */ }
  return bosVeri();
}

let veri: Veri | null = null, kayitHatasi = false;
const dinleyen = new Set<() => void>();
const duyur = () => dinleyen.forEach((f) => f());

export const depo = {
  al: (): Veri => (veri ??= yukle()),
  hata: () => kayitHatasi,
  degistir(f: (v: Veri) => Veri) {
    veri = f(depo.al());
    try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); kayitHatasi = false; } catch { kayitHatasi = true; }
    duyur();
  },
  dinle(f: () => void) {
    dinleyen.add(f);
    // Başka sekmede yapılan değişiklik üzerine eski veriyle yazılmasın.
    const s = (o: StorageEvent) => { if (o.key === ANAHTAR) { veri = null; f(); } };
    addEventListener("storage", s);
    return () => { dinleyen.delete(f); removeEventListener("storage", s); };
  },
};

/** Çizimden gelen kalemleri ekler. Aynı çizim yeniden aktarılırsa eskisi yenilenir, girilmiş poz no korunur. */
export function cizimdenAktar(v: Veri, santiyeId: string, dosya: string, yeni: MetrajKalemi[]): Veri {
  const on = `${santiyeId}/${dosya}/`, eski = new Map(v.kalemler.map((k) => [k.id, k]));
  return { ...v, kalemler: [...v.kalemler.filter((k) => !k.id.startsWith(on)),
    ...yeni.map((k) => { const id = on + k.id, e = eski.get(id); return { ...k, id, santiyeId, pozNo: e?.pozNo ?? k.pozNo, tanim: e?.pozNo ? e.tanim : k.tanim, satirlar: k.satirlar.map((s) => ({ ...s, id: id + s.id })) }; })] };
}

/** Şantiyeyi ve ona bağlı her şeyi siler. */
export function santiyeSil(v: Veri, id: string): Veri {
  const p = new Set(v.personel.filter((x) => x.santiyeId === id).map((x) => x.id)), s = new Set(v.sozlesmeler.filter((x) => x.santiyeId === id).map((x) => x.id));
  const m = new Set(v.malzemeler.filter((x) => x.santiyeId === id).map((x) => x.id)), kalan = <T extends { santiyeId: string }>(l: T[]) => l.filter((x) => x.santiyeId !== id);
  const santiyeler = v.santiyeler.filter((x) => x.id !== id);
  return { ...v, santiyeler, etkin: v.etkin === id ? santiyeler[0]?.id ?? null : v.etkin, kalemler: v.kalemler.filter((x) => x.santiyeId !== id), personel: v.personel.filter((x) => x.santiyeId !== id),
    puantaj: Object.fromEntries(Object.entries(v.puantaj).filter(([, k]) => !p.has(k.personelId))), avanslar: v.avanslar.filter((x) => !p.has(x.personelId)), sozlesmeler: v.sozlesmeler.filter((x) => !s.has(x.id)), hakedisler: v.hakedisler.filter((x) => !s.has(x.sozlesmeId)),
    cezalar: v.cezalar.filter((x) => !s.has(x.sozlesmeId)), malzemeler: kalan(v.malzemeler), stok: v.stok.filter((x) => !m.has(x.malzemeId)), talepler: kalan(v.talepler), kasa: kalan(v.kasa), defter: kalan(v.defter) };
}

const BIRIM: Record<string, Birim> = { m2: "m²", "m²": "m²", m3: "m³", "m³": "m³", m: "m", mt: "m", metre: "m", ad: "adet", adet: "adet", kg: "kg", ton: "ton", tn: "ton" };
/** "1.234,56", "1234.56", "1.234" biçimlerini okur. */
export function trSayi(m: string): number | null {
  let t = m.replace(/[^\d.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const v = parseFloat(t);
  return Number.isFinite(v) ? v : null;
}
/** Excel'den yapıştırılan satırlar: Poz no, tanım, birim, birim fiyat. */
export function pozYapistir(metin: string): { pozlar: Omit<Poz, "id">[]; atlanan: number } {
  const pozlar: Omit<Poz, "id">[] = [];
  let atlanan = 0;
  for (const s of metin.split(/\r?\n/)) {
    if (!s.trim()) continue;
    const [no = "", tanim = "", b = "", f = ""] = s.split(s.includes("\t") ? "\t" : ";").map((x) => x.trim().replace(/^"|"$/g, ""));
    const birim = BIRIM[b.toLocaleLowerCase("tr").replace(/\.$/, "")];
    if (!no || !tanim || !birim) { atlanan++; continue; }
    pozlar.push({ pozNo: no, tanim, birim, disiplin: "diger", fiyat: trSayi(f) });
  }
  return { pozlar, atlanan };
}
/** Yedek, defter fotoğraflarını da taşır. */
export async function yedekYaz(v: Veri): Promise<string> {
  const fotolar: Record<string, string> = {};
  for (const id of v.defter.flatMap((d) => d.fotolar)) {
    const b = await fotoAl(id); if (!b) continue;
    fotolar[id] = await new Promise<string>((t, h) => { const o = new FileReader(); o.onload = () => t(o.result as string); o.onerror = () => h(o.error); o.readAsDataURL(b); });
  }
  return JSON.stringify({ ...v, fotolar });
}
export async function yedekOku(metin: string): Promise<Veri> {
  const { fotolar, ...v } = veriCoz(metin) as Veri & { fotolar?: Record<string, string> };
  for (const [id, u] of Object.entries(fotolar ?? {})) if (u.startsWith("data:image/")) await fotoKaydet(id, await (await fetch(u)).blob());
  return v;
}

export { ornekVeri } from "./ornek.ts";
export { fotoAl, fotoKaydet, fotoSil } from "./foto.ts";
