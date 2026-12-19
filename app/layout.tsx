import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";

const DESCRIPTION =
  "Bien acquis ou sous compromis : conception, travaux tous corps d'état, ameublement, livré clé en main. 30 min offertes pour cadrer votre projet.";

export const metadata: Metadata = {
  metadataBase: new URL("https://projet.oskarbatiment.fr"),
  title: "OSKA.R BATIMENT | Rénovation clé en main, 30 min offertes",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: "OSKA.R BATIMENT | Rénovation clé en main, 30 min offertes",
    description: DESCRIPTION,
    locale: "fr_FR",
    siteName: "OSKA.R BATIMENT",
    images: [{ url: "/hero-rdv.jpg", width: 1440, height: 960, alt: "OSKA.R BATIMENT, rénovation clé en main" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "OSKA.R BATIMENT | Rénovation clé en main, 30 min offertes",
    description: DESCRIPTION,
    images: ["/hero-rdv.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#001c43",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
