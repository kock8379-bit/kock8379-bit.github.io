/** 3D sahnelerin ortak altyapısı: parça üretme, günün ışığı, kamera, çevirme ve çizim döngüsü. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const kutu = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
export const mat = (c: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
export const ara = (a: number, b: number, t: number) => a + (b - a) * t, sik = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Günün ışığı: saat, gök üst, gök alt, güneş rengi, güneş gücü, ortam gücü, gece. */
const GUN: [number, string, string, string, number, number, number][] = [
  [0, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1], [5, "#1b2850", "#6a5f8c", "#9fb4ff", 0.7, 0.8, 1], [6.5, "#f6b998", "#fdebd3", "#ffc08a", 2.3, 1.5, 0], [8, "#b9def5", "#fdf3df", "#ffe3b8", 2.7, 1.7, 0],
  [12, "#9ed8fb", "#e9f6fd", "#fff6e2", 3, 1.9, 0], [16, "#b5dcf3", "#fdf0d4", "#ffe2ad", 2.8, 1.7, 0], [18, "#f7ba7c", "#fde6bf", "#ffb56b", 2.5, 1.4, 0], [19.3, "#5a4a86", "#e58f78", "#ff9a6b", 1.1, 1, 0.7], [20.5, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1], [24, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1]];
const r1 = new T.Color(), r2 = new T.Color();
const renk = (a: string, b: string, t: number) => r1.set(a).lerp(r2.set(b), t);
export function gun(s: number) { let i = 0; while (i < GUN.length - 2 && s > GUN[i + 1]![0]) i++; const a = GUN[i]!, b = GUN[i + 1]!, t = sik((s - a[0]) / (b[0] - a[0]));
  return { ust: `#${renk(a[1], b[1], t).getHexString()}`, alt: `#${renk(a[2], b[2], t).getHexString()}`, gunes: renk(a[3], b[3], t).getHex(), guc: ara(a[4], b[4], t), ortam: ara(a[5], b[5], t), gece: ara(a[6], b[6], t) }; }

/** Kafes çubuklar: vincin kulesi ve kolu. */
export function kafes(boy: number, en: number, adim: number) {
  const g: T.BufferGeometry[] = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.push(kutu(0.09, boy, 0.09, (x * en) / 2, boy / 2, (z * en) / 2));
  const c = Math.hypot(en, adim), a = Math.atan2(en, adim);
  for (let y = 0, k = 1; y < boy - adim / 2; y += adim, k = -k) { for (const s of [-1, 1]) { g.push(new T.BoxGeometry(0.05, c, 0.05).rotateZ(k * a).translate(0, y + adim / 2, (s * en) / 2), new T.BoxGeometry(0.05, c, 0.05).rotateX(k * a).translate((s * en) / 2, y + adim / 2, 0)); } }
  return mergeGeometries(g);
}

const malzemeler = () => ({ beton: mat("#c9c5ba"), sari: mat("#f0bf1a"), koyu: mat("#2b2b28"), beyaz: mat("#fbfaf5"), turuncu: mat("#e0702c"), mavi: mat("#2f6fb5"), yesil: mat("#5fae62"), govde: mat("#8a5f3c"), toprak: mat("#dfc593"), cim: mat("#8cc474"), asfalt: mat("#6d6c68"), kirmizi: mat("#d2432f"), cam: mat("#8fd0f0", { roughness: 0.25 }) });
export interface Kisi { g: T.Group; bac: T.Mesh[]; kollar: T.Mesh[] }
export interface Secenek { /** Kadrajın kayması, tuvalin kesri. Artı x sahneyi sağa, artı y aşağı iter. */ kadraj?: () => { x: number; y: number; olcek: number }; surukle?: boolean; gok?: HTMLElement }
/** boy, en: kadraja sığacak alan. orta: bakılan yükseklik. */
export function studyo(tuval: HTMLCanvasElement, { kadraj, surukle, gok }: Secenek, olcu: { boy: number; en: number; orta: number; egim?: number }) {
  const az = matchMedia("(prefers-reduced-motion: reduce)").matches, kucuk = innerWidth < 700;
  const r = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true, powerPreference: "low-power" });
  r.setPixelRatio(Math.min(devicePixelRatio, kucuk ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
  const s = new T.Scene(), kam = new T.PerspectiveCamera(24, 1, 1, 200), M = malzemeler(), atilacak: { dispose(): void }[] = [], yari = olcu.en * 0.55;
  const ekle = (g: T.BufferGeometry, m: T.Material, ust: T.Object3D = s, golge = true) => { const x = new T.Mesh(g, m); x.castShadow = golge; x.receiveShadow = true; ust.add(x); return x; };
  const ortam = new T.HemisphereLight("#ffffff", "#d9c6a0", 1.7), gunes = new T.DirectionalLight("#fff", 3); s.add(ortam, gunes, gunes.target);
  gunes.castShadow = true; gunes.shadow.mapSize.setScalar(kucuk ? 1024 : 2048); Object.assign(gunes.shadow.camera, { left: -yari, right: yari, top: yari, bottom: -yari, near: 1, far: 70 }); gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.04; gunes.shadow.radius = 4;
  const tenR = ["#eab58c", "#c98d62", "#f1c7a4"], yelek = ["#f0702a", "#a5cf3a", "#2f9fd6"], baretR = [M.sari, M.beyaz, M.mavi];
  const kisi = (i: number, ust: T.Object3D = s): Kisi => { const g = new T.Group(); ust.add(g); const bac = [-0.11, 0.11].map((x) => { const b = ekle(kutu(0.17, 0.46, 0.19, 0, -0.23, 0), mat("#33496b"), g); b.position.set(x, 0.48, 0); return b; }); ekle(kutu(0.48, 0.52, 0.3, 0, 0.74, 0), mat(yelek[i % 3]!), g); ekle(kutu(0.5, 0.07, 0.32, 0, 0.68, 0), M.beyaz, g, false);
    const kollar = [-0.31, 0.31].map((x) => { const k = ekle(kutu(0.13, 0.48, 0.15, 0, -0.2, 0), mat(yelek[i % 3]!), g); k.position.set(x, 0.96, 0); return k; }); ekle(new T.IcosahedronGeometry(0.2, 2).translate(0, 1.2, 0), mat(tenR[i % 3]!, { flatShading: false }), g); ekle(mergeGeometries([new T.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 1.24, 0), new T.CylinderGeometry(0.31, 0.31, 0.04, 12).toNonIndexed().translate(0, 1.24, 0.04)]), baretR[i % 3]!, g);
    return { g, bac, kollar }; };
  /** adim her karede çalışır, günün saatini ve bakış açısını döndürür. */
  const basla = (adim: (y: number, t: number) => { saat: number; aci: number }) => {
    let don = 0, donH = 0, en = 0, boy = 0, acik = true, kare = 0, son = 0, bitti = false, aralik = 30, yavas = 0, kademe = 0; const t0 = performance.now();
    const cerceve = (aci: number) => { const g = tuval.parentElement!, w = g.clientWidth, h = g.clientHeight; if (!w || !h) return; if (w !== en || h !== boy) { en = w; boy = h; r.setSize(w, h, false); }
      const k = kadraj?.() ?? { x: 0, y: 0, olcek: 1 }, a = w / h; kam.aspect = a; const tn = Math.tan((kam.fov * Math.PI) / 360), uz = Math.max(olcu.boy / (2 * tn), olcu.en / (2 * tn * a)) / k.olcek, el = olcu.egim ?? 0.43, ac = aci + don;
      kam.position.set(Math.sin(ac) * Math.cos(el) * uz, Math.sin(el) * uz + olcu.orta, Math.cos(ac) * Math.cos(el) * uz); kam.far = uz + 60; kam.lookAt(0, olcu.orta, 0); if (k.x || k.y) kam.setViewOffset(w, h, -k.x * w, -k.y * h, w, h); else kam.clearViewOffset(); kam.updateProjectionMatrix(); };
    /** Cihaz yetişemiyorsa önce çözünürlük, sonra gölge ve kare sayısı düşer; sayfa akıcı kalır. */
    const hafiflet = (sure: number) => { yavas = sure > aralik + 35 && sure < 2000 ? yavas + 1 : Math.max(0, yavas - 1); if (yavas < 12 || kademe > 1) return; yavas = 0; kademe++; if (kademe === 1) { r.setPixelRatio(1); en = 0; } else { aralik = 90; r.shadowMap.autoUpdate = false; } };
    const ciz = (simdi: number) => {
      if (bitti) return; kare = requestAnimationFrame(ciz); if (!acik || simdi - son < aralik) return; hafiflet(simdi - son); const dt = Math.min(0.1, (simdi - son) / 1000); son = simdi; const y = az ? 1 : 1 - Math.exp(-dt * 4.5); don = ara(don, donH, y);
      const { saat, aci } = adim(y, az ? 0 : (simdi - t0) / 1000), g = gun(saat); if (gok) gok.style.background = `linear-gradient(${g.ust}, ${g.alt})`;
      gunes.color.setHex(g.gunes); gunes.intensity = g.guc; ortam.intensity = g.ortam; const gp = ((sik(saat, 6, 19) - 6) / 13) * Math.PI; gunes.position.set(Math.cos(gp) * 22 * (1 - g.gece) + 12 * g.gece, 10 + Math.sin(gp) * 16, 15);
      cerceve(aci); r.render(s, kam);
    };
    const gz = new IntersectionObserver(([e]) => { acik = !!e?.isIntersecting; }); gz.observe(tuval);
    // Gölgelendiriciler arka planda derlenir, sayfa bu sırada donmaz.
    void r.compileAsync(s, kam).catch(() => {}).then(() => { if (!bitti) kare = requestAnimationFrame(ciz); });
    const dur = new AbortController(), o = { signal: dur.signal }; let bx = 0, tut = false; const birak = () => { tut = false; };
    if (surukle) { tuval.style.touchAction = "pan-y"; tuval.style.cursor = "grab"; tuval.addEventListener("pointerdown", (e) => { tut = true; bx = e.clientX; tuval.setPointerCapture(e.pointerId); }, o); tuval.addEventListener("pointermove", (e) => { if (tut) { donH -= (e.clientX - bx) * 0.008; bx = e.clientX; } }, o); tuval.addEventListener("pointerup", birak, o); tuval.addEventListener("pointercancel", birak, o); }
    return () => { bitti = true; cancelAnimationFrame(kare); gz.disconnect(); dur.abort(); s.traverse((n) => { if (n instanceof T.Mesh) { n.geometry.dispose(); (Array.isArray(n.material) ? n.material : [n.material]).forEach((m: T.Material) => m.dispose()); } }); atilacak.forEach((x) => x.dispose()); r.dispose();
      // Sayfalar arasında gezerken tarayıcının 3D sınırı dolmasın.
      setTimeout(() => { if (!tuval.isConnected) r.forceContextLoss(); }); };
  };
  return { s, M, ekle, kisi, basla, atilacak, az };
}
