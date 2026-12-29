import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME} · Toutes les photos de tes événements`,
  description: "Tes invités scannent, les photos s'affichent en direct.",
};
export const viewport: Viewport = { themeColor: "#f7f2e9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" className="antialiased">
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
