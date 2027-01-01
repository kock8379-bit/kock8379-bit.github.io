/** Genel bakışın çizimi: biten katlar boyalı, kalanı kaba iskelet. oran 0-100. Aynı bilgi hep yanındaki yazıda da durur. */
const KAT = 8, H = 21, UST = 48, ALT = UST + KAT * H, X = 150, EN = 112;
const K = "#2b2b28";
const Bulut = ({ x, y, o = 1 }: { x: number; y: number; o?: number }) => <path transform={`translate(${x} ${y}) scale(${o})`} d="M8 18h40a9 9 0 0 0 0-18 8 8 0 0 0-5 2A13 13 0 0 0 18 4 8 8 0 0 0 8 18z" fill="#fff" opacity=".85" />;
const Isci = ({ x, r }: { x: number; r: string }) => <g transform={`translate(${x} ${ALT - 24})`}><path d="M2 13h3v11H2zM7 13h3v11H7z" fill="#2f4a6b" /><rect x="1" y="5" width="10" height="10" rx="2" fill={r} /><path d="M1 9h10" stroke="#fff" strokeWidth="1.5" /><circle cx="6" cy="2" r="3.2" fill="#e8b48c" /><path d="M1.5 1.500a4.5 4.5 0 0 1 9 0z" fill="#e5c428" /></g>;
export function Yapi({ oran, className = "", sade }: { oran: number; className?: string; /** Kart içindeki küçük boy: kamyon ve işçi çizilmez. */ sade?: boolean }) {
  const dolu = (Math.min(100, Math.max(0, oran)) / 100) * KAT * H, sinir = ALT - dolu;
  return <svg viewBox="0 0 400 250" className={className} aria-hidden="true" preserveAspectRatio="xMidYMax meet" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect x="-400" y="-400" width="1200" height="800" style={{ fill: "var(--gok)" }} /><circle cx="52" cy="46" r="20" fill="#f6d33c" /><circle cx="52" cy="46" r="29" fill="#f6d33c" opacity=".25" />
    <Bulut x={88} y={22} /><Bulut x={318} y={60} o={0.8} /><Bulut x={10} y={84} o={0.65} /><Bulut x={-130} y={40} /><Bulut x={470} y={34} />
    <path d="M-240 216v-60h28v-30h24v52h30v-28h26v66M-110 216v-84h26v30h30v-20h28v74M0 216v-62h26v-22h30v34h22v-20h26v70M276 216v-58h24v-26h28v40h22v-22h30v66M392 216v-70h34v-24h28v40h26v-26h24v36h30v-50h26v94M576 216v-64h30v-18h26v46h34v36" style={{ fill: "var(--ufuk)" }} />
    {Array.from({ length: KAT }, (_, i) => { const y = UST + i * H, bitti = y + H / 2 >= sinir; return <g key={i}>
      {y + H > sinir && <rect className="yapi-dolu" x={X} y={Math.max(y, sinir)} width={EN} height={y + H - Math.max(y, sinir)} fill="#e5c428" />}
      {[10, 34, 64, 88].map((x) => <rect key={x} x={X + x} y={y + 6} width="14" height="11" fill={bitti ? "#4a8fd8" : "#8f8b7e"} opacity={bitti ? 1 : 0.35} stroke={bitti ? "#fff" : "none"} strokeWidth="1.5" />)}
      <path d={`M${X - 5} ${y}h${EN + 10}`} stroke="#77736a" strokeWidth="4" /></g>; })}
    <path d={`M${X} ${UST}V${ALT}M${X + EN} ${UST}V${ALT}M${X + EN / 2} ${UST}V${ALT}`} stroke="#77736a" strokeWidth="4" /><path d={`M${X + 6} ${UST}v-11M${X + 28} ${UST}v-11M${X + 56} ${UST}v-11M${X + 84} ${UST}v-11M${X + 106} ${UST}v-11`} stroke="#b9503a" strokeWidth="2" />
    <g stroke="#d9692a" strokeWidth="2.5"><path d={`M304 ${ALT}V20M316 ${ALT}V20`} /><path d={Array.from({ length: 12 }, (_, i) => `M${i % 2 ? 316 : 304} ${ALT - i * 16}L${i % 2 ? 304 : 316} ${ALT - (i + 1) * 16}`).join("")} strokeWidth="1.5" /><path d="M150 20H372M310 2 300 20h20zM310 2 170 20M310 2l54 18" /></g>
    <rect x="348" y="20" width="22" height="15" rx="2" fill={K} /><rect x="298" y="20" width="14" height="13" rx="2" fill="#e5c428" stroke={K} strokeWidth="1.5" />
    <g className="vinc-kanca"><path d="M206 20v10" stroke={K} strokeWidth="1.5" /><path d="M194 30h24v5h-24z" fill="#b9503a" /></g>
    <path d={`M-400 ${ALT}h1200v300h-1200z`} style={{ fill: "var(--toprak)" }} /><path d={`M-400 ${ALT}h1200`} stroke="#8a6a45" strokeWidth="3" />
    {!sade && <><g transform={`translate(20 ${ALT - 34})`}><rect x="0" y="22" width="92" height="6" rx="2" fill={K} /><path d="M66 6h16l10 12v10H66z" fill="#2f6fb5" /><path d="M71 10h9l6 8H71z" fill="#cfe6f7" /><path d="M6 20 14 2h32l14 10v10H6z" fill="#f3f2ec" stroke={K} strokeWidth="1.5" /><path d="M16 3 26 21M32 3 44 21" stroke="#d9692a" strokeWidth="4" />{[16, 34, 78].map((x) => <g key={x}><circle cx={x} cy="28" r="7" fill={K} /><circle cx={x} cy="28" r="3" fill="#b0aea4" /></g>)}</g>
      <Isci x={126} r="#d9692a" /><Isci x={276} r="#2e8b62" /><path d={`M330 ${ALT}l4-8h34l4 8z`} fill="#b9503a" /><path d={`M336 ${ALT - 8}l3-7h24l3 7z`} fill="#d9692a" /></>}
  </svg>;
}
