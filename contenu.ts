export const base = process.env.NEXT_PUBLIC_ASSETS_BASE ?? "";

export const CONTENU_DEFAUT = {
  preuve: { chantiers: "", annees: "", note: "", avis: "", zone: "" },
  realisations: Array.from({ length: 7 }, (_, i) => ({ id: `r${i + 1}`, url: `/realisations/r${i + 1}.jpg`, legende: "" })),
  videos: Array.from({ length: 8 }, (_, i) => ({ id: `v${i + 1}`, url: `/landing-reels/reel-${i + 1}.mp4`, poster: `/landing-reels/reel-${i + 1}.jpg`, titre: "" })),
  temoignages: [] as { id: string; citation: string; auteur: string; detail?: string }[],
  faq: [
    { id: "f1", question: "Combien coûte une rénovation clé en main ?", reponse: "Chaque projet est chiffré sur mesure, par corps d'état, après visite du bien. L'appel découverte permet de valider une première fourchette." },
    { id: "f2", question: "Pouvez-vous chiffrer les travaux avant mon achat ?", reponse: "Oui. Dès que votre bien est sous compromis, nous le visitons et établissons un devis détaillé par corps d'état, que vous pouvez joindre à votre dossier bancaire." },
  ],
};
export type Contenu = typeof CONTENU_DEFAUT;
export const asset = (u: string) => (u.startsWith("http") ? u : `${base}${u}`);
