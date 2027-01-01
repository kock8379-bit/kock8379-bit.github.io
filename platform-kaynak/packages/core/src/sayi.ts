/**
 * Elle yazılan sayıyı okur. Boş metin null, okunamayan metin undefined döner.
 * Virgül ondalıktır. Nokta, üçlü gruplarda binliktir (1.500 = 1500), öbür yerlerde ondalık sayılır (2.8 = 2,8).
 * `olcu` açıksa tek nokta hep ondalıktır: metre girilen kutuda 1.500 bir buçuk metredir.
 */
export function sayiOku(metin: string, olcu = false): number | null | undefined {
  const t = metin.trim();
  if (!t) return null;
  const binlik = olcu ? /^[1-9]\d{0,2}(\.\d{3})+,\d*$|^[1-9]\d{0,2}(\.\d{3}){2,}$/ : /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/;
  if (binlik.test(t)) return parseFloat(t.replace(/\./g, "").replace(",", "."));
  return /^\d+([.,]\d*)?$/.test(t) ? parseFloat(t.replace(",", ".")) : undefined;
}
