import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const yazi = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], display: "swap" });
export const metadata: Metadata = { title: "Şantiye Platformu", description: "Metraj, puantaj ve hakediş" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function Duzen({ children }: { children: ReactNode }) {
  return <html lang="tr" className={yazi.className}><body>{children}</body></html>;
}
