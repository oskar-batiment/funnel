import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OSKA.R BATIMENT | Rénovation clé en main, 30 min offertes",
  description:
    "Bien acquis ou sous compromis : conception, travaux tous corps d'état, ameublement, livré clé en main. 30 min offertes pour cadrer votre projet.",
  openGraph: { title: "OSKA.R BATIMENT", locale: "fr_FR", siteName: "OSKA.R BATIMENT" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
