/** İnce çizgili, tek renk ikonlar. Hep süs olarak durur, anlamı yanındaki yazı taşır. */
const YOL = {
  kaba: "M3 6h18v12H3zM3 12h18M9 6v6M15 6v6M6 12v6M12 12v6M18 12v6",
  ince: "M4 4h14v5H4zM18 6h3v5h-9v4M10.5 15h3v6h-3z",
  elektrik: "M13 2 5 14h6l-1 8 9-13h-6z",
  mekanik: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM9.5 14.500A2.5 2.5 0 0 0 12 17",
  diger: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9",
  liste: "M4 6l1.5 1.500L8 5M4 12l1.5 1.500L8 11M4 18l1.5 1.500L8 17M11 6h9M11 12h9M11 18h9",
  kisi: "M5 20a7 7 0 0 1 14 0M8 9a4 4 0 0 0 8 0M7 9h10M8 8a4 4 0 0 1 8 0",
  giris: "M12 3v12M7 10l5 5 5-5M4 20h16",
  foto: "M4 7h4l1.5-3h5L16 7h4v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  saat: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  arti: "M12 5v14M5 12h14",
  katman: "M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  panel: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  vinc: "M7 21V4M11 21V4M4 21h10M3 7h18M7 4h4l9 3M18 7v5M16 12h4v3h-4zM7 11l4 4M7 15l4 4",
  santiye: "M4 21V9l8-5 8 5v12M2 21h20M9 21v-6h6v6M8 11h.01M12 11h.01M16 11h.01",
  metraj: "M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2",
  hakedis: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7M9 8h2",
  puantaj: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 13",
  poz: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6M9 11h4",
  cizim: "M6 3h9l4 4v14H6zM15 3v4h4M9 18v-7h7M9 14.5h3.5V18M9 18h7v-7",
  taseron: "M4 15a8 8 0 0 1 16 0M2.5 18.5h19V15h-19zM10 7.5V4h4v3.5",
  depo: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9",
  kasa: "M3 6h18v13H3zM3 10h18M15 14.5h3",
  defter: "M6 3h13v18H6zM6 3v18M10 8h5M10 12h5M3.5 7H6M3.5 12H6M3.5 17H6",
  bilgi: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01",
  uyari: "M12 4 2.5 20h19zM12 10v4M12 17h.01",
  menu: "M12 5h.01M12 12h.01M12 19h.01",
} as const;
export type IkonAdi = keyof typeof YOL;
export const Ikon = ({ ad, boy = 20, kalin = 1.5 }: { ad: IkonAdi; boy?: number; kalin?: number }) => (
  <svg width={boy} height={boy} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={kalin} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none"><path d={YOL[ad]} /></svg>);
