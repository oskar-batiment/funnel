import { NextResponse } from "next/server";
import { admin } from "@/lib/supabase";
import { creneauxDuJour, inscrireAgenda } from "@/lib/creneaux";
import { mailsReservation } from "@/lib/mail";

const RE_TEL = /^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/;
const RE_MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Corps = Record<string, string | undefined>;
const txt = (v: unknown, n = 500) => (typeof v === "string" ? v.trim().slice(0, n) : "");

function champsLead(b: Corps) {
  const out: Record<string, unknown> = {};
  for (const k of ["statut_bien", "projet_type", "ville", "surface", "budget", "demarrage", "precisions", "statut_formulaire", "canal", "referrer", "appareil"]) {
    if (b[k] !== undefined && b[k] !== "") out[k] = txt(b[k], k === "precisions" ? 2000 : 300);
  }
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) if (b[k]) utm[k] = txt(b[k], 200);
  if (Object.keys(utm).length) out.utm = utm;
  return out;
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Corps;
  const sb = admin();

  const prenom = txt(b.prenom, 100), nom = txt(b.nom_famille, 100), tel = txt(b.telephone, 30), email = txt(b.email, 200).toLowerCase();
  if (prenom.length < 2 || nom.length < 2 || !RE_TEL.test(tel) || !RE_MAIL.test(email)) {
    return NextResponse.json({ ok: false, erreur: "Coordonnées invalides." }, { status: 400 });
  }
  const identite = { prenom, nom_famille: nom, telephone: tel, email, consentement: b.consentement === "oui" };

  // Retrouve ou crée la fiche prospect
  let id = txt(b.personId, 60);
  if (id) {
    const { error } = await sb.from("rdv_leads").update({ ...identite, ...champsLead(b), updated_at: new Date().toISOString() }).eq("id", id);
    if (error) id = "";
  }
  if (!id) {
    const { data, error } = await sb.from("rdv_leads").insert({ ...identite, ...champsLead(b), statut_formulaire: b.action === "partiel" ? "partiel" : (b.statut_formulaire ?? "partiel") }).select("id").single();
    if (error || !data) return NextResponse.json({ ok: false, erreur: "Enregistrement impossible." }, { status: 500 });
    id = data.id;
  }

  if (b.action === "partiel" || b.action === "qualif") return NextResponse.json({ ok: true, personId: id });

  // Réservation
  const date = txt(b.date, 10), heure = txt(b.heure, 5), motif = txt(b.motif, 100);
  if (!date || !heure || !motif) return NextResponse.json({ ok: false, erreur: "Créneau manquant." }, { status: 400 });
  if (!(await creneauxDuJour(date)).includes(heure)) {
    return NextResponse.json({ ok: false, personId: id, creneau: true, erreur: "Ce créneau n'est plus disponible. Choisissez-en un autre." }, { status: 409 });
  }
  const { error } = await sb.from("rdv_reservations").insert({ lead_id: id, motif, date, heure });
  if (error) {
    const pris = error.code === "23505";
    return NextResponse.json({ ok: false, personId: id, creneau: pris, erreur: pris ? "Ce créneau vient d'être pris. Choisissez-en un autre." : "Réservation impossible." }, { status: pris ? 409 : 500 });
  }
  await sb.from("rdv_leads").update({ statut_formulaire: "rdv_reserve", updated_at: new Date().toISOString() }).eq("id", id);

  // Priorité selon la situation : propriétaire, puis en financement, puis en recherche
  const priorite = ({ "Propriétaire": "1 (haute)", "En financement": "2 (moyenne)", "En recherche active": "3 (basse)" } as Record<string, string>)[b.statut_bien ?? ""] ?? "-";
  const campagne = (b.utm_source ? [b.utm_source, b.utm_medium].filter(Boolean).join(" · ") : b.canal) || "direct";
  const resume = [
    `Adresse du bien : ${b.ville ?? "-"}`, `Le bien : ${b.statut_bien ?? "-"}`, `Projet : ${b.projet_type ?? "-"}`,
    `Surface : ${b.surface || "-"}`, `Budget : ${b.budget ?? "-"}`, `Démarrage : ${b.demarrage ?? "-"}`, `Précisions : ${b.precisions || "-"}`,
    `Priorité : ${priorite}`, `Campagne : ${campagne}`,
  ].join("\n");
  await inscrireAgenda(date, heure, `RDV ${prenom} ${nom} — ${motif}`, `${tel} — ${email}\n\n${resume}`);
  await mailsReservation({ prenom, nom, email, telephone: tel, date, heure, motif, resume });

  return NextResponse.json({ ok: true, personId: id });
}
