/** Süs çizimi: yapım halindeki bina ve vinç. oran verilirse (0-100) katlar alttan o kadar dolar. Aynı bilgi hep yanındaki yazıda da durur. */
const KAT = 8, H = 22, UST = 44, ALT = UST + KAT * H;
export function Yapi({ oran, className = "" }: { oran: number; className?: string }) {
  const dolu = (Math.min(100, Math.max(0, oran)) / 100) * KAT * H;
  return <svg viewBox="0 0 300 240" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {dolu > 0 && <rect className="yapi-dolu" x="70" y={ALT - dolu} width="120" height={dolu} fill="var(--yapi-dolgu, var(--yapi))" stroke="none" />}
    {Array.from({ length: KAT }, (_, i) => { const y = UST + i * H; return <g key={i}><path d={`M66 ${y}h128`} strokeWidth="2.5" />{[80, 104, 142, 166].map((x) => <rect key={x} x={x} y={y + 6} width="14" height="11" strokeWidth="1" />)}</g>; })}
    <path d={`M70 ${UST}V${ALT}M190 ${UST}V${ALT}M126 ${UST}V${ALT}M134 ${UST}V${ALT}`} /><path d="M82 44V34M102 44V34M126 44V34M134 44V34M158 44V34M178 44V34" strokeWidth="1" />
    <path d={`M16 ${ALT}H284`} strokeWidth="2.5" /><path d={`M24 ${ALT + 8}l6-8M48 ${ALT + 8}l6-8M72 ${ALT + 8}l6-8M96 ${ALT + 8}l6-8M120 ${ALT + 8}l6-8M144 ${ALT + 8}l6-8M168 ${ALT + 8}l6-8M192 ${ALT + 8}l6-8M216 ${ALT + 8}l6-8M240 ${ALT + 8}l6-8M264 ${ALT + 8}l6-8`} strokeWidth="1" />
    {/* Vinç */}
    <path d={`M232 ${ALT}V18M244 ${ALT}V18M224 ${ALT}h28`} /><path d={Array.from({ length: 11 }, (_, i) => `M${i % 2 ? 244 : 232} ${ALT - i * 18}L${i % 2 ? 232 : 244} ${ALT - (i + 1) * 18}`).join("")} strokeWidth="1" />
    <path d="M100 18H284M238 4 232 18h12zM238 4 110 18M238 4l42 14" /><rect x="266" y="18" width="16" height="12" fill="currentColor" /><path d="M150 18v10M144 28h12M150 28l-9 5M150 28l9 5" strokeWidth="1" />
    {/* Ölçü çizgisi */}
    <path d={`M48 ${UST}V${ALT}M43 ${UST}h10M43 ${ALT}h10`} strokeWidth="1" /></svg>;
}
