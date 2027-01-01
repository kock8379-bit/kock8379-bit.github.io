export const sayi = (v: number, hane = 2) => v.toLocaleString("tr-TR", { minimumFractionDigits: hane, maximumFractionDigits: hane });
export const miktar = (v: number, birim: string) => `${sayi(v, birim === "adet" ? 0 : 2)} ${birim}`;
export const para = (v: number) => `${sayi(v)} TL`;
export const tarihYaz = (t: string) => (t ? t.split("-").reverse().join(".") : "");
/** =, +, -, @ ile başlayan metin Excel'de formül sayılmasın. */
export const hucre = (m: string) => (/^[=+\-@]/.test(m) ? `'${m}` : m).replace(/[\t\r\n;]/g, " ");
export const trMetin = (v: number | null) => (v === null ? "" : String(v).replace(".", ","));
export function indir(ad: string, icerik: string, tur: string) {
  const u = URL.createObjectURL(new Blob([icerik], { type: tur })), a = document.createElement("a");
  a.href = u; a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
