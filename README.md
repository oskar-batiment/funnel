# projet.oskarbatiment.fr — tunnel de vente OSKA.R BATIMENT

Copie de la page /rendez-vous de la Suite : landing + formulaire en 4 étapes + choix du créneau de 30 min.

## Mise en route
1. `npm install`
2. Copier `.env.example` en `.env.local` et renseigner `SUPABASE_SERVICE_ROLE_KEY` (Supabase > Settings > API).
3. `npm run dev` puis ouvrir http://localhost:3000

## Base de données
Tables créées dans Supabase : `rdv_leads`, `rdv_reservations`, `rdv_contenu`, `rdv_visites` (RLS activée, accès par les routes API uniquement).
Contenu éditable (FAQ, témoignages, chiffres clés) : ligne unique de `rdv_contenu` (JSON, même structure que `lib/contenu.ts`).

## Images
Par défaut elles sont lues sur `NEXT_PUBLIC_ASSETS_BASE`. Pour être autonome, copier dans `public/` : `hero-rdv.jpg`, `logo-oskar.png`, `realisations/r1..r7.jpg`, `landing-reels/reel-1..8.jpg|mp4` et vider `NEXT_PUBLIC_ASSETS_BASE`.

## E-mails (optionnel)
`RESEND_API_KEY`, `MAIL_FROM`, `RDV_NOTIF_EMAIL` : confirmation au prospect et alerte interne. Sans clé, rien n'est envoyé.

## Google Agenda (optionnel)
Coller `google/agenda.gs` dans script.google.com, le déployer en application web (exécutée par vous, accès : tout le monde), puis renseigner `GOOGLE_SCRIPT_URL` et `GOOGLE_SCRIPT_SECRET`.

## Déploiement
Nouveau projet Vercel, ajouter les variables d'environnement, puis le domaine `projet.oskarbatiment.fr` (CNAME `projet` → `cname.vercel-dns.com`).
