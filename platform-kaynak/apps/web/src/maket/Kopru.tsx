import { oranla } from "./hedef.ts";
/** 3D açılamayan cihazda görünen düz köprü çizimi. */
export function Kopru({ oran, className }: { oran: number; className?: string }) {
  const { ayak, tabliye, bitis } = oranla(oran), h = 190 * ayak;
  return <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" className={className}>
    <rect width="800" height="420" fill="#cde8fb" /><rect y="330" width="800" height="90" fill="var(--mavi)" /><path d="M0 262h150l22 158H0zM800 262H650l-22 158h172z" fill="var(--toprak)" /><path d="M0 254h152v14H0zM800 254H648v14h152z" fill="var(--yesil)" />
    {[270, 530].map((x) => <g key={x}><rect x={x - 26} y="322" width="52" height="24" rx="4" fill="#9a968b" /><rect x={x - 8} y={330 - h} width="16" height={h} fill="var(--sari)" />
      {[1, 2, 3, 4, 5, 6].filter((i) => i <= Math.round(tabliye * 6)).map((i) => <g key={i} stroke="#fff" strokeWidth="2.5"><path d={`M${x} ${136 + i * 9}L${x - i * 21.6} 256M${x} ${136 + i * 9}L${x + i * 21.6} 256`} /></g>)}
      <rect className="kopru-dolu" x={x - 130 * tabliye} y="254" width={260 * tabliye} height="13" fill="#6d6c68" /></g>)}
    {bitis > 0.9 && <><rect x="360" y="238" width="46" height="16" rx="5" fill="var(--turuncu)" /><rect x="450" y="238" width="40" height="16" rx="5" fill="#fff" /></>}
  </svg>;
}
