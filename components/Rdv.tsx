"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONTENU_DEFAUT, asset, type Contenu } from "@/lib/contenu";

const MOTIFS = [
  { cle: "visio", nom: "Rendez-vous en visio (30 min)" },
  { cle: "telephone", nom: "Appel téléphonique (30 min)" },
];
const STATUTS = [
  { cle: "proprietaire", nom: "Je suis propriétaire", sous: "Le bien est à moi" },
  { cle: "sous_compromis", nom: "Sous compromis", sous: "La signature approche" },
  { cle: "en_recherche", nom: "Je cherche encore", sous: "Pas de bien en vue" },
];
const TYPES = ["Rénovation complète", "Division", "Colocation", "Location courte durée", "Autre"];
const SURFACES = ["< 50 m²", "50 à 100 m²", "100 à 200 m²", "> 200 m²"];
const BUDGETS = ["< 50 k€", "50 à 150 k€", "150 à 300 k€", "> 300 k€", "Je ne sais pas encore"];
const DEMARRAGES = ["Dès que possible", "Sous 3 mois", "Sous 6 mois", "Plus tard"];
const ETAPES = [
  { n: 1, titre: "Appel découverte", texte: "30 min pour comprendre votre bien, acquis ou sous compromis, votre projet et votre budget." },
  { n: 2, titre: "Visite et conception", texte: "Visite du bien, plans d'aménagement et devis détaillé par corps d'état." },
  { n: 3, titre: "Travaux", texte: "Nos équipes gèrent tous les corps d'état. Vous suivez l'avancement à distance." },
  { n: 4, titre: "Livraison clé en main", texte: "Bien rénové et meublé, remis prêt à habiter ou à louer." },
];
const GARANTIES = [
  "30 min offertes, visio ou téléphone",
  "Sans engagement",
  "Un interlocuteur unique",
  "Chiffrage possible avant achat",
  "Garantie décennale",
];

const doux = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

const RE_TEL = /^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/;
const RE_MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const formatJour = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

function canal(): string {
  const p = new URLSearchParams(window.location.search);
  const src = p.get("utm_source");
  if (src) {
    const med = p.get("utm_medium");
    return med ? `${src}-${med}` : src;
  }
  try {
    const ref = document.referrer;
    if (ref) {
      const h = new URL(ref).hostname.replace(/^www\./, "");
      if (h && !h.includes(window.location.hostname)) return h;
    }
  } catch {}
  return "direct";
}

function push(event: string, data: Record<string, unknown> = {}) {
  try {
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer ?? [];
    w.dataLayer.push({ event, ...data });
  } catch {}
}

const VIDE = {
  prenom: "", nom_famille: "", telephone: "", email: "", consentement: false,
  statut_bien: "", projet_type: [] as string[], ville: "", surface: "", budget: "", demarrage: "", precisions: "",
};
type Form = typeof VIDE;

function Reel({ video, poster, titre, n }: { video: string; poster: string; titre: string; n: number }) {
  const [on, setOn] = useState(false);
  return (
    <div className="reel-card">
      {on ? (
        <video src={asset(video)} poster={asset(poster)} controls autoPlay playsInline preload="metadata" width={480} height={853} aria-label={titre || `Vidéo de chantier ${n}`} className="reel-video" />
      ) : (
        <button type="button" onClick={() => { setOn(true); push("video_play", { titre }); }} className="reel-play" aria-label={titre ? `Lire la vidéo : ${titre}` : `Lire la vidéo de chantier ${n}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(poster)} alt="" width={480} height={853} loading="lazy" decoding="async" className="reel-img" />
          <span className="reel-icon" aria-hidden="true">▶</span>
          {titre && <span className="reel-titre">{titre}</span>}
        </button>
      )}
    </div>
  );
}

const champ = "champ-rdv w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3.5 text-[15px] text-white placeholder-white/40 outline-none transition focus:border-white/40 focus:bg-white/[0.16]";
const label = "mb-1.5 block text-[13px] font-semibold text-white/80";
const bouton = "titre rounded-xl bg-rouge px-6 py-3.5 text-center text-[13px] uppercase tracking-wide text-white shadow-[0_16px_34px_-14px_rgba(246,0,25,0.7)] transition hover:brightness-110 disabled:opacity-60";
const choix = "flex w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-4 text-left text-white transition hover:border-white/50 hover:bg-white/[0.12]";
const puce = (on: boolean) =>
  `rounded-xl border px-3.5 py-2.5 text-[13.5px] font-medium transition ${on ? "border-rouge bg-rouge text-white" : "border-white/15 bg-white/[0.06] text-white/85 hover:border-white/50"}`;

export default function Rdv() {
  const [contenu, setContenu] = useState<Contenu>(CONTENU_DEFAUT);
  const [etape, setEtape] = useState(1);
  const [f, setF] = useState<Form>(VIDE);
  const [err, setErr] = useState<Record<string, string>>({});
  const [leadId, setLeadId] = useState("");
  const [motif, setMotif] = useState("");
  const [jours, setJours] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [creneaux, setCreneaux] = useState<string[] | null>(null);
  const [heure, setHeure] = useState("");
  const [busy, setBusy] = useState(false);
  const [erreurResa, setErreurResa] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);
  const [enRecherche, setEnRecherche] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [demarre, setDemarre] = useState(false);

  const utm = useRef<Record<string, string>>({});
  const humain = useRef(false);
  const piege = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const galerieRef = useRef<HTMLElement>(null);
  const carteRef = useRef<HTMLDivElement>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const premier = useRef(true);

  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    fetch("/api/landing/contenu", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setContenu(d)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { humain.current = true; }, 3000);
    try {
      if (window.self === window.top) {
        fetch("/api/analytics/collecte", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ canal: canal() }), keepalive: true }).catch(() => {});
      }
    } catch {}
    const p = new URLSearchParams(window.location.search);
    const u: Record<string, string> = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) if (p.get(k)) u[k] = p.get(k)!;
    u.referrer = document.referrer || "";
    u.appareil = window.innerWidth < 768 ? "mobile" : "ordinateur";
    utm.current = u;
    const r = setTimeout(() => {
      try {
        const s = sessionStorage.getItem("rdv_form");
        if (s) setF({ ...VIDE, ...JSON.parse(s) });
        const l = sessionStorage.getItem("rdv_lead");
        if (l) setLeadId(l);
      } catch {}
    }, 0);
    return () => { clearTimeout(r); clearTimeout(t); };
  }, []);

  useEffect(() => { try { sessionStorage.setItem("rdv_form", JSON.stringify(f)); } catch {} }, [f]);

  useEffect(() => {
    let vivant = true;
    fetch("/api/rdv/creneaux").then((r) => r.json()).then((d) => vivant && setJours(d.jours ?? [])).catch(() => {});
    return () => { vivant = false; };
  }, []);

  useEffect(() => {
    if (!date) return;
    let vivant = true;
    fetch(`/api/rdv/creneaux?date=${date}`).then((r) => r.json()).then((d) => vivant && setCreneaux(d.creneaux ?? [])).catch(() => vivant && setCreneaux([]));
    return () => { vivant = false; };
  }, [date]);

  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, [confirme, enRecherche]);

  // Déplace le focus vers le titre de la nouvelle étape (lecteurs d'écran et clavier)
  useEffect(() => {
    if (premier.current) { premier.current = false; return; }
    carteRef.current?.querySelector<HTMLElement>("[data-titre-etape]")?.focus({ preventScroll: true });
  }, [etape, motif, date]);

  useEffect(() => { if (confirme || enRecherche) finRef.current?.focus(); }, [confirme, enRecherche]);

  // Après un échec de validation, place le focus sur le premier champ invalide
  useEffect(() => {
    if (Object.keys(err).length === 0) return;
    carteRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [err]);

  const envoyer = (corps: Record<string, unknown>) =>
    fetch("/api/rdv/reserver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...utm.current, canal: canal(), ...corps }),
    }).then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }));

  const cta = useCallback((section: string) => {
    push("cta_click", { section });
    formRef.current?.scrollIntoView({ behavior: doux(), block: "start" });
    setTimeout(() => {
      const i = formRef.current?.querySelector<HTMLInputElement>("input:not([type=checkbox]):not([tabindex='-1'])");
      i?.focus({ preventScroll: true });
    }, 420);
  }, []);

  const debut = () => { if (!demarre) { setDemarre(true); push("form_start"); } };

  const etape1 = async () => {
    if (busy) return;
    const e: Record<string, string> = {};
    if (f.prenom.trim().length < 2) e.prenom = "Indiquez votre prénom.";
    if (f.nom_famille.trim().length < 2) e.nom_famille = "Indiquez votre nom.";
    if (!RE_TEL.test(f.telephone.trim())) e.telephone = "Numéro de téléphone français attendu.";
    if (!RE_MAIL.test(f.email.trim())) e.email = "Adresse e-mail invalide.";
    if (!f.consentement) e.consentement = "Merci de cocher cette case pour continuer.";
    setErr(e);
    if (Object.keys(e).length > 0) return;
    if (piege.current?.value || !humain.current) return;
    setErreurResa(null);
    setBusy(true);
    try {
      const { ok, d } = await envoyer({
        action: "partiel", prenom: f.prenom, nom_famille: f.nom_famille, telephone: f.telephone, email: f.email,
        consentement: f.consentement ? "oui" : "",
      });
      if (ok && d.personId) {
        setLeadId(d.personId);
        try { sessionStorage.setItem("rdv_lead", d.personId); } catch {}
      }
      push("lead_created");
    } catch {} finally {
      setBusy(false);
      setEtape(2);
    }
  };

  const qualif = (extra: Record<string, unknown>, statut: string) =>
    envoyer({ action: "qualif", personId: leadId, prenom: f.prenom, nom_famille: f.nom_famille, telephone: f.telephone, email: f.email, statut_formulaire: statut, ...extra })
      .catch(() => ({ ok: false, d: {} }));

  const choisirStatut = async (s: string) => {
    set("statut_bien")(s);
    push("form_step_2", { statut_bien: s });
    qualif({ statut_bien: s }, s === "en_recherche" ? "en_recherche" : "etape_2");
    if (s === "en_recherche") { setEnRecherche(true); push("lead_en_recherche"); return; }
    setEtape(3);
  };

  const etape3 = () => {
    const e: Record<string, string> = {};
    if (f.projet_type.length === 0) e.projet_type = "Choisissez au moins un type de projet.";
    if (f.ville.trim().length < 2) e.ville = "Indiquez la ville ou le code postal.";
    setErr(e);
    if (Object.keys(e).length > 0) return;
    push("form_step_3");
    qualif({ statut_bien: f.statut_bien, projet_type: f.projet_type.join(", "), ville: f.ville, surface: f.surface }, "etape_3");
    setEtape(4);
  };

  const etape4 = () => {
    const e: Record<string, string> = {};
    if (!f.budget) e.budget = "Choisissez un budget, même approximatif.";
    if (!f.demarrage) e.demarrage = "Choisissez un démarrage.";
    setErr(e);
    if (Object.keys(e).length > 0) return;
    push("form_step_4");
    qualif({
      statut_bien: f.statut_bien, projet_type: f.projet_type.join(", "), ville: f.ville, surface: f.surface,
      budget: f.budget, demarrage: f.demarrage, precisions: f.precisions,
    }, "etape_3");
    setEtape(5);
  };

  const reserver = async (h: string) => {
    if (busy) return;
    setHeure(h);
    setBusy(true);
    setErreurResa(null);
    try {
      const { ok, d } = await envoyer({
        personId: leadId, motif, date, heure: h, prenom: f.prenom, nom_famille: f.nom_famille, telephone: f.telephone,
        email: f.email, ville: f.ville, statut_bien: f.statut_bien, projet_type: f.projet_type.join(", "), surface: f.surface,
        budget: f.budget, demarrage: f.demarrage, precisions: f.precisions, consentement: f.consentement ? "oui" : "",
      });
      if (!ok || !d.ok) throw new Error(d.erreur ?? "Réservation impossible.");
      push("form_complete");
      push("rdv_booked", { date, heure: h });
      try { sessionStorage.removeItem("rdv_form"); sessionStorage.removeItem("rdv_lead"); } catch {}
      setConfirme(true);
    } catch (e) {
      setErreurResa(e instanceof Error ? e.message : "Réservation impossible.");
    } finally {
      setBusy(false);
    }
  };

  const erreur = (k: string) => err[k] && <p id={`err-${k}`} role="alert" className="mt-1.5 text-[12.5px] font-medium text-rose-300">{err[k]}</p>;
  const inv = (k: string) => (err[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});

  const preuve = contenu.preuve;
  const aPreuve = !!(preuve.chantiers || preuve.annees || preuve.note || preuve.zone);
  const realisations = useMemo(() => contenu.realisations.filter((r) => r.url), [contenu.realisations]);
  const videos = useMemo(() => contenu.videos.filter((v) => v.url), [contenu.videos]);

  return (
    <main className="bg-marine text-white">
      <section className="relative min-h-dvh w-full overflow-hidden" id="rdv">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" src={asset("/hero-rdv.jpg")} width={1440} height={960} fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/80 to-[#071a3c]/95" />
        <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 0%, transparent 30%, rgba(6,16,36,0.55) 100%)" }} />
        <div className="absolute -left-24 -top-16 h-[440px] w-[440px]" style={{ background: "radial-gradient(circle, rgba(246,0,25,0.28) 0%, transparent 70%)" }} />
        <div className="relative mx-auto flex min-h-dvh max-w-2xl flex-col items-center px-5 py-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/logo-oskar.png")} alt="OSKA.R BATIMENT" width={150} height={64} decoding="async" className="mb-8 h-14 w-auto brightness-0 invert sm:mb-12" />

          {confirme ? (
            <div ref={finRef} tabIndex={-1} role="status" className="my-auto w-full rounded-3xl border border-white/15 bg-white/10 p-8 text-center outline-none backdrop-blur-xl">
              <h1 className="titre text-3xl uppercase tracking-tight text-white">Votre rendez-vous est confirmé</h1>
              <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
                {f.prenom ? `${f.prenom}, votre` : "Votre"} rendez-vous est réservé le <strong className="text-white">{formatJour(date)}</strong> à <strong className="text-white">{heure}</strong> ({motif.includes("téléph") ? "par téléphone" : "en visio"}). Vous recevez un e-mail de confirmation.
              </p>
            </div>
          ) : enRecherche ? (
            <div ref={finRef} tabIndex={-1} role="status" className="my-auto w-full rounded-3xl border border-white/15 bg-white/10 p-8 text-center outline-none backdrop-blur-xl">
              <h1 className="titre text-2xl uppercase tracking-tight text-white sm:text-3xl">On se reparle dès que vous avez un bien en vue</h1>
              <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
                Nous intervenons une fois le bien trouvé. Revenez vers nous avant de faire votre offre : nous chiffrons les travaux pour sécuriser votre achat. Vos coordonnées sont bien enregistrées.
              </p>
              <button type="button" onClick={() => galerieRef.current?.scrollIntoView({ behavior: doux() })} className="mt-6 rounded-xl border border-white/25 px-5 py-3 text-[13px] font-semibold text-white/85 transition hover:border-white/60">
                Voir nos réalisations
              </button>
            </div>
          ) : (
            <div className="my-auto w-full" ref={formRef}>
              <h1 className="titre text-center text-[30px] uppercase leading-[1.12] tracking-tight text-white sm:text-[40px]">
                Vous avez trouvé le bien.<br /><span className="text-rouge">On s&apos;occupe du reste.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-md text-center text-[15px] leading-normal text-white/70">
                Bien acquis ou sous compromis : conception, travaux tous corps d&apos;état, ameublement, livré clé en main. 30 min offertes pour cadrer votre projet, votre budget et vos délais.
              </p>

              <div ref={carteRef} className="mt-6 rounded-3xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-xl sm:p-7">
                <div className="mb-5 flex items-center gap-2" role="progressbar" aria-label="Progression du formulaire" aria-valuemin={1} aria-valuemax={4} aria-valuenow={Math.min(etape, 4)} aria-valuetext={etape <= 4 ? `Étape ${etape} sur 4` : "Choix du créneau"}>
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} aria-hidden="true" className={`h-1.5 flex-1 rounded-full transition ${n <= etape ? "bg-rouge" : "bg-white/15"}`} />
                  ))}
                  <span className="ml-2 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-white/65">
                    {etape <= 4 ? `Étape ${etape}/4` : "Votre créneau"}
                  </span>
                </div>
                <input ref={piege} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" name="site_web" className="piege-rdv" />

                {etape === 1 && (
                  <form className="grid gap-3 sm:grid-cols-2" noValidate aria-labelledby="titre-etape-1" onSubmit={(e) => { e.preventDefault(); void etape1(); }}>
                    <h2 id="titre-etape-1" data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white sm:col-span-2">Commençons par vous</h2>
                    <div><label htmlFor="f-prenom" className={label}>Prénom</label>
                      <input id="f-prenom" name="prenom" className={champ} value={f.prenom} onChange={(e) => set("prenom")(e.target.value)} onFocus={debut} autoComplete="given-name" enterKeyHint="next" placeholder="Camille" required {...inv("prenom")} />{erreur("prenom")}</div>
                    <div><label htmlFor="f-nom" className={label}>Nom</label>
                      <input id="f-nom" name="nom" className={champ} value={f.nom_famille} onChange={(e) => set("nom_famille")(e.target.value)} onFocus={debut} autoComplete="family-name" enterKeyHint="next" placeholder="Durand" required {...inv("nom_famille")} />{erreur("nom_famille")}</div>
                    <div><label htmlFor="f-tel" className={label}>Téléphone</label>
                      <input id="f-tel" name="telephone" className={champ} value={f.telephone} onChange={(e) => set("telephone")(e.target.value)} onFocus={debut} type="tel" autoComplete="tel" enterKeyHint="next" placeholder="06 12 34 56 78" required {...inv("telephone")} />{erreur("telephone")}</div>
                    <div><label htmlFor="f-email" className={label}>E-mail</label>
                      <input id="f-email" name="email" className={champ} value={f.email} onChange={(e) => set("email")(e.target.value)} onFocus={debut} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="done" placeholder="vous@email.fr" required {...inv("email")} />{erreur("email")}</div>
                    <label htmlFor="f-consentement" className="flex cursor-pointer items-start gap-3 py-1 sm:col-span-2">
                      <input id="f-consentement" name="consentement" type="checkbox" checked={f.consentement} onChange={(e) => set("consentement")(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-rouge" required {...inv("consentement")} />
                      <span className="text-[13px] leading-snug text-white/70">J&apos;accepte qu&apos;OSKA.R me recontacte au sujet de mon projet.</span>
                    </label>
                    {err.consentement && <p id="err-consentement" role="alert" className="text-[12.5px] font-medium text-rose-300 sm:col-span-2">{err.consentement}</p>}
                    <button type="submit" disabled={busy} className={`${bouton} sm:col-span-2`}>{busy ? "…" : "Continuer →"}</button>
                    <p className="text-center text-[12px] text-white/60 sm:col-span-2">Vos coordonnées restent confidentielles. Aucun démarchage.</p>
                  </form>
                )}

                {etape === 2 && (
                  <div>
                    <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white">Où en êtes-vous avec le bien ?</h2>
                    <div className="mt-4 space-y-2.5">
                      {STATUTS.map((s) => (
                        <button key={s.cle} type="button" onClick={() => void choisirStatut(s.cle)} className={choix}>
                          <span><span className="block font-medium">{s.nom}</span><span className="block text-[12.5px] text-white/65">{s.sous}</span></span>
                          <span className="text-rouge">→</span>
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={() => setEtape(1)} className="mt-5 py-2 text-sm text-white/70 hover:text-white">← Retour</button>
                  </div>
                )}

                {etape === 3 && (
                  <div>
                    {f.statut_bien === "sous_compromis" && (
                      <p className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-[13.5px] leading-snug text-emerald-100">
                        Bonne nouvelle : nous chiffrons vos travaux avant la signature. Devis utilisable pour votre dossier bancaire.
                      </p>
                    )}
                    <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white">Parlez-nous de votre projet</h2>
                    <p id="l-type" className={`${label} mt-4`}>Type de projet</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby="l-type">
                      {TYPES.map((t) => {
                        const on = f.projet_type.includes(t);
                        return <button key={t} type="button" aria-pressed={on} onClick={() => set("projet_type")(on ? f.projet_type.filter((x) => x !== t) : [...f.projet_type, t])} className={puce(on)}>{t}</button>;
                      })}
                    </div>
                    {erreur("projet_type")}
                    <div className="mt-4"><label htmlFor="f-ville" className={label}>Ville ou code postal</label>
                      <input id="f-ville" name="ville" className={champ} value={f.ville} onChange={(e) => set("ville")(e.target.value)} placeholder="Morangis, 91420" autoComplete="address-level2" required {...inv("ville")} />{erreur("ville")}</div>
                    <p id="l-surface" className={`${label} mt-4`}>Surface approximative <span className="font-normal text-white/60">(facultatif)</span></p>
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby="l-surface">
                      {SURFACES.map((s) => <button key={s} type="button" aria-pressed={f.surface === s} onClick={() => set("surface")(f.surface === s ? "" : s)} className={puce(f.surface === s)}>{s}</button>)}
                    </div>
                    <button type="button" onClick={etape3} className={`${bouton} mt-5 w-full`}>Continuer →</button>
                    <button type="button" onClick={() => setEtape(2)} className="mt-4 py-2 text-sm text-white/70 hover:text-white">← Retour</button>
                  </div>
                )}

                {etape === 4 && (
                  <div>
                    <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white">Budget et calendrier</h2>
                    <p id="l-budget" className={`${label} mt-4`}>Budget travaux estimé</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby="l-budget">
                      {BUDGETS.map((b) => <button key={b} type="button" aria-pressed={f.budget === b} onClick={() => set("budget")(b)} className={puce(f.budget === b)}>{b}</button>)}
                    </div>
                    {erreur("budget")}
                    <p id="l-demarrage" className={`${label} mt-4`}>Démarrage souhaité</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby="l-demarrage">
                      {DEMARRAGES.map((d) => <button key={d} type="button" aria-pressed={f.demarrage === d} onClick={() => set("demarrage")(d)} className={puce(f.demarrage === d)}>{d}</button>)}
                    </div>
                    {erreur("demarrage")}
                    <div className="mt-4"><label htmlFor="f-precisions" className={label}>Précisions <span className="font-normal text-white/60">(facultatif)</span></label>
                      <textarea id="f-precisions" name="precisions" className={`${champ} min-h-[88px] resize-none leading-relaxed`} rows={3} value={f.precisions} onChange={(e) => set("precisions")(e.target.value)} placeholder="Lien de l'annonce, état du bien, contraintes…" /></div>
                    <button type="button" onClick={etape4} className={`${bouton} mt-5 w-full`}>Réserver mes 30 min offertes</button>
                    <button type="button" onClick={() => setEtape(3)} className="mt-4 py-2 text-sm text-white/70 hover:text-white">← Retour</button>
                  </div>
                )}

                {etape === 5 && (
                  <div>
                    {!motif ? (
                      <>
                        <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white">Comment préférez-vous échanger ?</h2>
                        <div className="mt-4 space-y-2.5">
                          {MOTIFS.map((m) => (
                            <button key={m.cle} type="button" onClick={() => setMotif(m.nom)} className={choix}>
                              <span className="font-medium">{m.nom}</span><span className="text-rouge">→</span>
                            </button>
                          ))}
                        </div>
                        <button type="button" onClick={() => setEtape(4)} className="mt-5 py-2 text-sm text-white/70 hover:text-white">← Retour</button>
                      </>
                    ) : !date ? (
                      <>
                        <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm uppercase tracking-tight text-white">Choisissez un jour</h2>
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {jours.length === 0 ? <p className="text-sm text-white/65">Chargement…</p> : jours.map((j) => (
                            <button key={j} type="button" onClick={() => { setCreneaux(null); setDate(j); setHeure(""); }} className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-3 text-sm font-medium capitalize text-white transition hover:border-white/50 hover:bg-white/[0.12]">
                              {new Date(`${j}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}
                            </button>
                          ))}
                        </div>
                        <button type="button" onClick={() => setMotif("")} className="mt-5 py-2 text-sm text-white/70 hover:text-white">← Retour</button>
                      </>
                    ) : (
                      <>
                        <h2 data-titre-etape tabIndex={-1} className="titre etape-titre text-sm capitalize tracking-tight text-white">{formatJour(date)}</h2>
                        <p className="text-sm text-white/65">Choisissez une heure</p>
                        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {creneaux === null ? <p className="text-sm text-white/65">Chargement…</p> : creneaux.length === 0 ? (
                            <p className="col-span-full text-sm text-white/65">Aucun créneau ce jour-là. Choisissez un autre jour.</p>
                          ) : creneaux.map((h) => (
                            <button key={h} type="button" onClick={() => void reserver(h)} disabled={busy} className="rounded-lg border border-white/15 bg-white/[0.06] py-2.5 text-sm font-semibold text-white transition hover:border-rouge hover:bg-rouge disabled:opacity-50">{h}</button>
                          ))}
                        </div>
                        {erreurResa && <p role="alert" className="mt-3 rounded-lg bg-rose-500/20 px-4 py-2.5 text-sm font-medium text-rose-100">{erreurResa}</p>}
                        <button type="button" onClick={() => { setDate(""); setCreneaux(null); }} className="mt-5 py-2 text-sm text-white/70 hover:text-white">← Changer de jour</button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                {GARANTIES.map((g) => (
                  <span key={g} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[12px] font-medium text-white/75"><span className="text-rouge">✓</span>{g}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {!confirme && (
        <>
          {aPreuve && (
            <section className="border-y border-white/10 bg-[#061735] py-6">
              <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 px-5 text-center sm:grid-cols-4">
                {[
                  preuve.chantiers && { v: preuve.chantiers, l: "chantiers livrés" },
                  preuve.annees && { v: preuve.annees, l: "ans d'expérience" },
                  preuve.note && { v: `${preuve.note}/5`, l: preuve.avis ? `sur Google (${preuve.avis} avis)` : "sur Google" },
                  preuve.zone && { v: preuve.zone, l: "zone d'intervention" },
                ].filter(Boolean).map((p, i) => (
                  <div key={i}>
                    <div className="titre text-xl text-white sm:text-2xl">{(p as { v: string }).v}</div>
                    <div className="mt-1 text-[12.5px] leading-snug text-white/55">{(p as { l: string }).l}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="relative overflow-hidden bg-[#071a3c] py-16" ref={galerieRef}>
            <div className="mx-auto max-w-5xl px-5 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-rouge">Nos réalisations</p>
              <h2 className="titre mt-3 text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Du bien brut au logement premium</h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-white/60">Conception, travaux tous corps d&apos;état, ameublement : chaque bien est livré clé en main, prêt à être habité ou loué.</p>
            </div>
            <div className="galerie-masque mt-10">
              <div className="galerie-piste">
                {[...realisations, ...realisations].map((r, i) => {
                  const copie = i >= realisations.length;
                  return (
                  <figure className="galerie-item" key={`${r.id}-${i}`} aria-hidden={copie || undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset(r.url)} alt={copie ? "" : r.legende || `Réalisation ${i + 1} : logement rénové par OSKA.R BATIMENT`} width={1440} height={960} loading="lazy" decoding="async" />
                    {r.legende && <figcaption>{r.legende}</figcaption>}
                  </figure>
                  );
                })}
              </div>
            </div>
            <div className="mt-10 text-center">
              <button type="button" onClick={() => cta("realisations")} className="text-[14px] font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">Un projet similaire ? Parlons-en →</button>
            </div>
          </section>

          <section className="bg-marine py-16">
            <div className="mx-auto max-w-3xl px-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-rouge">Avant la signature</p>
              <h2 className="titre mt-3 text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Sécurisez votre achat avec un chiffrage travaux</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-white/70">Votre bien est sous compromis ? Nous visitons, concevons l&apos;aménagement et chiffrons les travaux par corps d&apos;état. Vous savez exactement où vous allez, et votre banque aussi.</p>
              <ul className="mt-6 space-y-3">
                {["Devis détaillé utilisable pour votre dossier de financement", "Budget travaux connu avant de vous engager", "Plan d'aménagement adapté à votre projet : colocation, division, location courte durée"].map((t) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-snug text-white/80"><span className="mt-0.5 text-rouge">✓</span>{t}</li>
                ))}
              </ul>
              <button type="button" onClick={() => cta("chiffrage")} className={`${bouton} mt-7`}>Faire chiffrer mon projet →</button>
            </div>
          </section>

          <section className="bg-[#071a3c] py-16">
            <div className="mx-auto max-w-5xl px-5">
              <h2 className="titre text-center text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Vous avez le bien, on gère le reste</h2>
              <ol className="mt-10 grid gap-4 md:grid-cols-4">
                {ETAPES.map((e) => (
                  <li key={e.n} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                    <span className="titre text-3xl text-rouge">{e.n}</span>
                    <h3 className="mt-2 text-[15px] font-semibold text-white">{e.titre}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/60">{e.texte}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {videos.length > 0 && (
            <section className="bg-marine py-16">
              <p className="text-center text-xs font-bold uppercase tracking-[0.24em] text-rouge">En vidéo</p>
              <h2 className="titre mx-auto mt-3 max-w-2xl text-center text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Nos chantiers, sans filtre</h2>
              <p className="mx-auto mt-3 max-w-lg text-center text-[15px] leading-relaxed text-white/60">Avant / après, coulisses, visites de chantier : voyez comment on travaille.</p>
              <div className="reels-rangee mt-8">
                {videos.map((v, i) => <Reel key={v.id} n={i + 1} video={v.url} poster={v.poster} titre={v.titre} />)}
              </div>
            </section>
          )}

          {contenu.temoignages.length > 0 && (
            <section className="bg-[#071a3c] py-16">
              <div className="mx-auto max-w-5xl px-5">
                <h2 className="titre text-center text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Ils nous ont confié leur projet</h2>
                <div className="mt-10 grid gap-4 md:grid-cols-3">
                  {contenu.temoignages.map((t) => (
                    <blockquote key={t.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                      <p className="text-[15px] leading-relaxed text-white/85">« {t.citation} »</p>
                      <footer className="mt-3 text-[13px] text-white/65">{t.auteur}{t.detail ? ` · ${t.detail}` : ""}</footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            </section>
          )}

          {contenu.faq.length > 0 && (
            <section className="bg-marine py-16">
              <div className="mx-auto max-w-3xl px-5">
                <h2 className="titre text-center text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Questions fréquentes</h2>
                <div className="mt-8 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
                  {contenu.faq.map((q) => (
                    <details key={q.id} className="faq-item group px-5 py-4">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-white">
                        {q.question}<span className="text-rouge transition group-open:rotate-45" aria-hidden="true">+</span>
                      </summary>
                      <p className="mt-3 text-[14.5px] leading-relaxed text-white/70">{q.reponse}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="bg-[#061735] py-16 text-center">
            <div className="mx-auto max-w-2xl px-5">
              <h2 className="titre text-2xl uppercase leading-tight tracking-tight text-white sm:text-3xl">Votre bien mérite mieux. Lançons le projet.</h2>
              <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-white/60">30 min pour cadrer la conception, le budget et les délais de vos travaux.</p>
              <button type="button" onClick={() => cta("cta_final")} className={`${bouton} mt-7 px-9`}>Réserver mes 30 min offertes</button>
            </div>
          </section>

          {sticky && !enRecherche && (
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-marine/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
              <button type="button" onClick={() => cta("sticky")} className={`${bouton} w-full`}>Réserver mes 30 min</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
