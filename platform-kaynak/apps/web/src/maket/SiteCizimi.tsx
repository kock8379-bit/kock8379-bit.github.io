import { blokIs, cevreIs, KATLAR } from "./hedef.ts";
const RENK = ["var(--turuncu)", "var(--yesil)", "var(--sari)", "var(--mavi)"];
/** 3D açılamayan cihazda görünen düz site çizimi. */
export function SiteCizimi({ oran, className }: { oran: number; className?: string }) {
  const son = cevreIs(oran / 100);
  return <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" className={className}>
    <rect width="800" height="420" fill="#cde8fb" /><rect y="340" width="800" height="80" fill={son > 0.5 ? "#8cc474" : "#dfc593"} /><rect y="380" width="800" height="40" fill="#6d6c68" />
    {KATLAR.map((n, i) => { const p = blokIs(oran / 100, i), x = 130 + i * 142, kaba = Math.round(Math.min(1, p / 0.68) * n), ince = Math.round(Math.max(0, (p - 0.26) / 0.7) * n);
      return <g key={i}>{Array.from({ length: kaba }, (_, j) => { const y = 340 - (j + 1) * 34; return j < ince ? <g key={j}><rect className="site-dolu" x={x} y={y} width="112" height="34" fill="#f6f0e2" /><rect x={x + 40} y={y} width="32" height="34" fill={RENK[i]} />{[12, 48, 84].map((a) => <rect key={a} x={x + a} y={y + 9} width="16" height="16" fill="#8fd0f0" />)}</g> : <path key={j} className="site-dolu" d={`M${x} ${y + 3}h112M${x + 5} ${y}v34M${x + 56} ${y}v34M${x + 107} ${y}v34`} stroke="#a7a398" strokeWidth="6" />; })}</g>; })}
    {son > 0.5 && <rect x="330" y="350" width="150" height="18" rx="9" fill="#45b7e3" />}
  </svg>;
}
