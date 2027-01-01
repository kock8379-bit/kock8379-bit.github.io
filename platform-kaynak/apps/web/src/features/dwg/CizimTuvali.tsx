"use client";
import { planKutusu, type Nesne } from "@santiye/core";
import { useEffect, useMemo, useRef } from "react";

interface Gorunum { x: number; y: number; z: number }

/** Çizimi gösterir. Seçili katman sarı, metraja giren katmanlar koyu, diğerleri soluk. */
export function CizimTuvali({ nesneler, dahil, secili, sec, gizli }: { nesneler: Nesne[]; dahil: Set<string>; gizli: Set<string>; secili: string | null; sec: (k: string | null) => void }) {
  const tuval = useRef<HTMLCanvasElement>(null), gor = useRef<Gorunum | null>(null), ciz = useRef<() => void>(() => {});
  const kutu = useMemo(() => planKutusu(nesneler), [nesneler]);

  const sigdir = () => {
    const t = tuval.current;
    if (!t || !kutu) return;
    const w = kutu[2] - kutu[0] || 1, h = kutu[3] - kutu[1] || 1, z = 0.92 * Math.min(t.clientWidth / w, t.clientHeight / h);
    gor.current = { z, x: t.clientWidth / 2 - ((kutu[0] + kutu[2]) / 2) * z, y: t.clientHeight / 2 + ((kutu[1] + kutu[3]) / 2) * z };
    ciz.current();
  };

  ciz.current = () => {
    const t = tuval.current, g = gor.current;
    if (!t || !g) return;
    const o = devicePixelRatio || 1, W = t.clientWidth, H = t.clientHeight;
    if (t.width !== W * o || t.height !== H * o) { t.width = W * o; t.height = H * o; }
    const c = t.getContext("2d")!;
    c.setTransform(o, 0, 0, o, 0, 0);
    const stil = getComputedStyle(document.documentElement), renkAl = (ad: string) => stil.getPropertyValue(ad).trim();
    c.fillStyle = renkAl("--cizim-zemin"); c.fillRect(0, 0, W, H);
    const X = (x: number) => x * g.z + g.x, Y = (y: number) => g.y - y * g.z;
    const yol = (p: Nesne["noktalar"], kapali: boolean) => { p.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); if (kapali) c.closePath(); };
    const sinif = (n: Nesne) => (n.katman === secili ? 2 : dahil.has(n.katman) ? 1 : 0);
    const gorunur = nesneler.filter((n) => !gizli.has(n.katman) && X(n.kutu[2]) >= 0 && X(n.kutu[0]) <= W && Y(n.kutu[1]) >= 0 && Y(n.kutu[3]) <= H);
    for (const s of [0, 1, 2]) {
      const renk = renkAl(["--cizim-soluk", "--cizim-cizgi", "--sari"][s]!);
      const grup = gorunur.filter((n) => sinif(n) === s);
      c.fillStyle = renk; c.globalAlpha = s === 2 ? .25 : .08;
      for (const n of grup) if (n.tur === "tarama") { c.beginPath(); n.halkalar!.forEach((h) => yol(h, true)); c.fill("evenodd"); }
      c.globalAlpha = 1; c.strokeStyle = renk; c.lineWidth = s === 2 ? 2.2 : 1;
      c.beginPath();
      for (const n of grup) if (n.tur === "yol") yol(n.noktalar, n.kapali);
      c.stroke();
      c.fillStyle = renk;
      for (const n of grup) if (n.tur === "yazi") {
        const b = (n.boy ?? 0) * g.z;
        if (b < 6) continue;
        c.font = `${Math.min(b, 60)}px "Hanken Grotesk", sans-serif`;
        n.metin!.split("\n").forEach((m, i) => c.fillText(m, X(n.konum![0]), Y(n.konum![1]) + i * b * 1.3));
      }
    }
  };
  useEffect(() => { ciz.current(); });
  useEffect(() => {
    sigdir();
    const t = tuval.current!;
    let ilk = true;
    const ro = new ResizeObserver(() => { if (ilk) { ilk = false; return; } sigdir(); });
    ro.observe(t);
    const nk = new Map<number, [number, number]>();
    let bas: [number, number] | null = null, tasindi = false;
    const yer = (o: PointerEvent): [number, number] => { const r = t.getBoundingClientRect(); return [o.clientX - r.left, o.clientY - r.top]; };
    const yakinlas = (p: [number, number], k: number) => { const g = gor.current!; g.x = p[0] - (p[0] - g.x) * k; g.y = p[1] - (p[1] - g.y) * k; g.z *= k; ciz.current(); };
    const in_ = (o: PointerEvent) => { t.setPointerCapture(o.pointerId); nk.set(o.pointerId, yer(o)); if (nk.size === 1) { bas = yer(o); tasindi = false; } else tasindi = true; };
    const git = (o: PointerEvent) => {
      const e = nk.get(o.pointerId), g = gor.current;
      if (!e || !g) return;
      const y = yer(o);
      if (bas && Math.hypot(y[0] - bas[0], y[1] - bas[1]) > 6) tasindi = true;
      if (nk.size === 1) { if (tasindi) { g.x += y[0] - e[0]; g.y += y[1] - e[1]; ciz.current(); } }
      else {
        const d = [...nk].find(([i]) => i !== o.pointerId)![1], a = Math.hypot(e[0] - d[0], e[1] - d[1]), b = Math.hypot(y[0] - d[0], y[1] - d[1]);
        if (a > 5) yakinlas(d, b / a);
      }
      nk.set(o.pointerId, y);
    };
    const cik = (o: PointerEvent) => {
      if (o.type === "pointerup" && nk.size === 1 && !tasindi) tikla.current(yer(o));
      nk.delete(o.pointerId);
    };
    const teker = (o: WheelEvent) => { o.preventDefault(); const r = t.getBoundingClientRect(); yakinlas([o.clientX - r.left, o.clientY - r.top], Math.exp(-o.deltaY * 0.0015)); };
    t.addEventListener("pointerdown", in_); t.addEventListener("pointermove", git); t.addEventListener("pointerup", cik); t.addEventListener("pointercancel", cik);
    t.addEventListener("wheel", teker, { passive: false });
    return () => { ro.disconnect(); t.removeEventListener("pointerdown", in_); t.removeEventListener("pointermove", git); t.removeEventListener("pointerup", cik); t.removeEventListener("pointercancel", cik); t.removeEventListener("wheel", teker); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nesneler]);

  const tikla = useRef<(p: [number, number]) => void>(() => {});
  tikla.current = ([px, py]) => {
    const g = gor.current!, x = (px - g.x) / g.z, y = (g.y - py) / g.z, tol = 12 / g.z;
    let en: string | null = null, uz = tol;
    for (const n of nesneler) {
      if (n.tur !== "yol" || gizli.has(n.katman) || x < n.kutu[0] - tol || x > n.kutu[2] + tol || y < n.kutu[1] - tol || y > n.kutu[3] + tol) continue;
      const p = n.noktalar, s = n.kapali ? p.length : p.length - 1;
      for (let i = 0; i < s; i++) {
        const a = p[i]!, b = p[(i + 1) % p.length]!, dx = b[0] - a[0], dy = b[1] - a[1];
        const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
        if (d < uz) { uz = d; en = n.katman; }
      }
    }
    sec(en);
  };
  const buyut = (k: number) => { const t = tuval.current!, g = gor.current!; const p = [t.clientWidth / 2, t.clientHeight / 2] as const; g.x = p[0] - (p[0] - g.x) * k; g.y = p[1] - (p[1] - g.y) * k; g.z *= k; ciz.current(); };

  return (
    <div className="relative">
      <canvas ref={tuval} className="block rounded-kart h-[52vh] min-h-72 w-full touch-none lg:h-[600px]" aria-label="Çizim önizlemesi. Bir çizgiye dokununca katmanı seçilir." role="img" />
      <div className="absolute right-2 bottom-2 flex gap-1 text-sari-ustu">
        <button className="h-11 w-11 rounded-dugme bg-cizim-dugme text-xl" aria-label="Uzaklaştır" onClick={() => buyut(1 / 1.4)}>−</button>
        <button className="h-11 w-11 rounded-dugme bg-cizim-dugme text-xl" aria-label="Yakınlaştır" onClick={() => buyut(1.4)}>+</button>
        <button className="h-11 rounded-dugme bg-cizim-dugme px-3" onClick={sigdir}>Sığdır</button>
      </div>
    </div>
  );
}
