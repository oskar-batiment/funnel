// Google Agenda (optionnel), via le script Apps Script de google/agenda.gs.
// Sans les deux variables ci-dessous, rien n'est lu ni écrit.
const TZ = "Europe/Paris";

async function appel(body: object) {
  const url = process.env.GOOGLE_SCRIPT_URL;
  const secret = process.env.GOOGLE_SCRIPT_SECRET;
  if (!url || !secret) return null;
  const r = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ ...body, secret }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Google Agenda : ${r.status}`);
  const d = await r.json();
  if (!d.ok) throw new Error(`Google Agenda : ${d.erreur}`);
  return d;
}

/** Instant UTC (ms) d'une date et d'une heure de Paris. */
export function instantParis(date: string, heure: string): number {
  const utc = Date.parse(`${date}T${heure}:00Z`);
  const vu = new Date(utc).toLocaleString("sv-SE", { timeZone: TZ }).replace(" ", "T");
  return utc - (Date.parse(`${vu}Z`) - utc);
}

/** Plages occupées [début, fin] en ms. En cas de panne Google, liste vide : la réservation reste possible. */
export async function plagesOccupees(du: string, au: string): Promise<[number, number][]> {
  try {
    const d = await appel({
      action: "occupe",
      debut: new Date(instantParis(du, "00:00")).toISOString(),
      fin: new Date(instantParis(au, "23:59")).toISOString(),
    });
    return d?.occupe ?? [];
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function ajouterEvenement(p: { date: string; heure: string; dureeMin: number; titre: string; description: string }) {
  const debut = instantParis(p.date, p.heure);
  try {
    await appel({
      action: "creer",
      titre: p.titre,
      description: p.description,
      debut: new Date(debut).toISOString(),
      fin: new Date(debut + p.dureeMin * 60000).toISOString(),
    });
  } catch (e) {
    console.error(e);
  }
}
