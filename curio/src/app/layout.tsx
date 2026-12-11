import type { Metadata, Viewport } from "next";
import { Hind, IM_Fell_English, Kalam, Literata, Rozha_One } from "next/font/google";
import "./globals.css";

const fell = IM_Fell_English({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-fell-english",
});

const literata = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-literata",
});

// The heist: a 1970s Bombay film-poster face for titles, an Indian sans for reading.
const rozha = Rozha_One({ weight: "400", subsets: ["latin"], variable: "--font-rozha" });
const hind = Hind({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-hind" });
// The heist notebook: a student's handwriting (Kalam, drawn by the Indian Type Foundry).
const kalam = Kalam({ weight: ["300", "400", "700"], subsets: ["latin"], variable: "--font-kalam" });

export const metadata: Metadata = {
  title: "Curio",
  description: "Play the chapter. Learn the chapter.",
};

export const viewport: Viewport = {
  themeColor: "#0d0c11",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Browser extensions (e.g. crxlauncher) add attributes to <html> before React loads.
    <html lang="en" data-scroll-behavior="smooth" className={`${fell.variable} ${literata.variable} ${rozha.variable} ${hind.variable} ${kalam.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full items-center justify-center">{children}</body>
    </html>
  );
}
