// Envoi optionnel via Resend. Sans RESEND_API_KEY, aucun e-mail n'est envoyé (le rendez-vous est quand même enregistré).
async function envoyer(to: string | string[], subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "OSKA.R BATIMENT <rdv@oskarbatiment.fr>",
      reply_to: process.env.MAIL_REPLY_TO ?? "contact@oskar-batiment.fr",
      to,
      subject,
      html,
    }),
  }).catch(() => {});
}

const jourFr = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });

export async function mailsReservation(p: {
  prenom: string; nom: string; email: string; telephone: string; date: string; heure: string; motif: string; resume: string;
}) {
  await envoyer(
    p.email,
    "Votre rendez-vous OSKA.R BATIMENT est confirmé",
    `<p>Bonjour ${p.prenom},</p><p>Votre rendez-vous (${p.motif}) est confirmé le <strong>${jourFr(p.date)} à ${p.heure}</strong>.</p><p>Nous vous appellerons ou vous enverrons le lien de visio avant l'heure convenue.</p><p>À très vite,<br/>L'équipe OSKA.R BATIMENT</p>`,
  );
  const interne = process.env.RDV_NOTIF_EMAIL;
  if (interne)
    await envoyer(
      interne.split(",").map((s) => s.trim()),
      `Nouveau RDV : ${p.prenom} ${p.nom} — ${p.date} ${p.heure}`,
      `<p><strong>${p.prenom} ${p.nom}</strong> — ${p.telephone} — ${p.email}</p><p>${p.motif}, le ${jourFr(p.date)} à ${p.heure}</p><pre>${p.resume}</pre>`,
    );
}
