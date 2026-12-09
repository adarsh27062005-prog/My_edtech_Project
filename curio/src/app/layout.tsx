import type { Metadata, Viewport } from "next";
import { IM_Fell_English, Literata } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Curio: The Footprints Case",
  description: "Solve the case. Learn the story.",
};

export const viewport: Viewport = {
  themeColor: "#0d0c11",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Browser extensions (e.g. crxlauncher) add attributes to <html> before React loads.
    <html lang="en" className={`${fell.variable} ${literata.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full items-center justify-center">{children}</body>
    </html>
  );
}
