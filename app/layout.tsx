import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import { APP_NAME } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME} · Toutes les photos de ta soirée`,
  description: "Tes invités scannent, les photos s'affichent en direct.",
};
export const viewport: Viewport = { themeColor: "#fff8ee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="antialiased">
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
