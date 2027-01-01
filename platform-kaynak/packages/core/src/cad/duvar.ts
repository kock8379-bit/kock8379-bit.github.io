/** Çift çizgi duvarlarda kalınlık ve eksen uzunluğu. Bütün ölçüler metredir. */
import type { Nokta } from "./tipler.ts";

export interface Parca { a: Nokta; b: Nokta; boy: number; yon: number; ofset: number; t0: number; t1: number }

export function parcala(yollar: Nokta[][]): Parca[] {
  const out: Parca[] = [];
  for (const y of yollar) for (let i = 0; i + 1 < y.length; i++) {
    let a = y[i]!, b = y[i + 1]!;
    const boy = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (boy < 0.03) continue;
    let yon = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (yon < -1e-4) { yon += Math.PI; [a, b] = [b, a]; }
    if (yon > Math.PI - 1e-3) { yon -= Math.PI; [a, b] = [b, a]; }
    const c = Math.cos(yon), s = Math.sin(yon);
    out.push({ a, b, boy, yon, ofset: -a[0] * s + a[1] * c, t0: a[0] * c + a[1] * s, t1: b[0] * c + b[1] * s });
  }
  return out;
}

const birlesikBoy = (ar: [number, number][]) => {
  ar.sort((p, q) => p[0] - q[0]);
  let top = 0, son = -Infinity;
  for (const [p, q] of ar) { if (q <= son) continue; top += q - Math.max(p, son); son = q; }
  return top;
};

export interface DuvarOlcumu { kalinliklar: { kalinlik: number; boy: number }[]; toplamCizgi: number; eslesen: number }

/**
 * Paralel iki çizgi arasındaki mesafe kalınlıktır. Eksen boyu iki yüzün ortalamasıdır:
 * dış köşede bir yüz uzun, diğeri kısa kalır; ortalama köşeyi bir kez sayar.
 */
export function duvarOlc(parcalar: Parca[], enAz = 0.05, enCok = 0.6): DuvarOlcumu {
  const P = [...parcalar].sort((a, b) => a.yon - b.yon || a.ofset - b.ofset);
  const gruplar: Parca[][] = [];
  for (const p of P) {
    const g = gruplar[gruplar.length - 1];
    if (g && p.yon - g[g.length - 1]!.yon < 0.002) g.push(p); else gruplar.push([p]);
  }
  const top = new Map<number, number>();
  let eslesen = 0;
  for (const g of gruplar) {
    g.sort((a, b) => a.ofset - b.ofset);
    const adaylar: { i: number; j: number; d: number; o: [number, number] }[] = [];
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const d = g[j]!.ofset - g[i]!.ofset;
      if (d > enCok) break;
      if (d < enAz - 0.002) continue;
      const o: [number, number] = [Math.max(g[i]!.t0, g[j]!.t0), Math.min(g[i]!.t1, g[j]!.t1)];
      if (o[1] - o[0] > 0.03) adaylar.push({ i, j, d, o });
    }
    // En yakın çift önce: duvarın karşı yüzü, komşu duvarın yüzünden yakındır.
    adaylar.sort((a, b) => a.d - b.d);
    const dolu = g.map(() => [] as [number, number][]);
    const kal = g.map(() => 0);
    for (const { i, j, d, o } of adaylar) {
      const k = Math.round(d * 200) / 200;
      if ((kal[i] && kal[i] !== k) || (kal[j] && kal[j] !== k)) continue;
      kal[i] = kal[j] = k;
      dolu[i]!.push([...o]); dolu[j]!.push([...o]);
    }
    g.forEach((p, i) => {
      if (!kal[i]) return;
      const b = Math.min(p.boy, birlesikBoy(dolu[i]!) + 2 * kal[i]!);
      eslesen += p.boy;
      top.set(kal[i]!, (top.get(kal[i]!) ?? 0) + b / 2);
    });
  }
  return {
    kalinliklar: [...top].map(([kalinlik, boy]) => ({ kalinlik, boy })).sort((a, b) => b.boy - a.boy),
    toplamCizgi: parcalar.reduce((a, p) => a + p.boy, 0), eslesen,
  };
}

const noktaParca = (p: Nokta, s: Parca) => {
  const c = Math.cos(s.yon), n = Math.sin(s.yon), t = p[0] * c + p[1] * n, of = -p[0] * n + p[1] * c;
  const dt = t < s.t0 ? s.t0 - t : t > s.t1 ? t - s.t1 : 0;
  return Math.hypot(dt, of - s.ofset);
};

/** Boşluğa en yakın duvar parçası ve duvar çizgisinin boşlukta kesilip kesilmediği. */
export function boslukKonumu(kutu: [number, number, number, number], konum: Nokta, en: number, parcalar: Parca[]) {
  const orta: Nokta = [(kutu[0] + kutu[2]) / 2, (kutu[1] + kutu[3]) / 2];
  let en1: Parca | null = null, uz = Infinity;
  for (const s of parcalar) {
    const d = Math.min(noktaParca(konum, s), noktaParca(orta, s) + 0.05);
    if (d < uz - 1e-6) { uz = d; en1 = s; }
  }
  if (!en1) return null;
  // Köşede dik duvara da yakın olabilir: yönü, kutunun boşluk enine uyan kenarından doğrula.
  const c = Math.cos(en1.yon), n = Math.sin(en1.yon);
  const t = ([[kutu[0], kutu[1]], [kutu[2], kutu[1]], [kutu[0], kutu[3]], [kutu[2], kutu[3]]] as Nokta[]).map((p) => p[0] * c + p[1] * n);
  const m = (Math.min(...t) + Math.max(...t)) / 2, yari = en / 2;
  const ortu: [number, number][] = [];
  for (const s of parcalar) {
    if (Math.abs(s.yon - en1.yon) > 0.01 || Math.abs(s.ofset - en1.ofset) > 0.45) continue;
    const o: [number, number] = [Math.max(s.t0, m - yari), Math.min(s.t1, m + yari)];
    if (o[1] > o[0]) ortu.push(o);
  }
  return { uzaklik: uz, kesik: birlesikBoy(ortu) < 0.5 * en };
}
