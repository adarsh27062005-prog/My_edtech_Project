import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Curio",
  description: "Play the chapter. Learn the chapter.",
};

export const viewport: Viewport = {
  themeColor: "#0d0c11",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The two faces every page opens with. The rest load when something uses them.
  for (const f of ["im-fell-english-400", "literata-variable"]) preload(`/fonts/${f}-latin.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    // Browser extensions (e.g. crxlauncher) add attributes to <html> before React loads.
    <html lang="en" data-scroll-behavior="smooth" className="h-full" suppressHydrationWarning>
      <body className="flex min-h-full items-center justify-center">{children}</body>
    </html>
  );
}
