import { admin } from "./supabase";

const TZ = "Europe/Paris";
const cfg = () => ({
  jours: (process.env.RDV_JOURS ?? "1,2,3,4,5").split(",").map((n) => Number(n.trim())),
  plages: [process.env.RDV_MATIN ?? "09:00-12:00", process.env.RDV_APRES_MIDI ?? "14:00-18:00"].filter(Boolean),
  duree: Number(process.env.RDV_DUREE_MIN ?? 30),
  delaiH: Number(process.env.RDV_DELAI_MIN_HEURES ?? 4),
  horizon: Number(process.env.RDV_HORIZON_JOURS ?? 14),
});

const min = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** Date/heure actuelles à Paris. */
function maintenantParis() {
  const s = new Date().toLocaleString("sv-SE", { timeZone: TZ }); // "2026-12-14 18:04:05"
  return { date: s.slice(0, 10), minutes: min(s.slice(11, 16)) };
}

function ajouterJours(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const isoWeekday = (date: string) => { const w = new Date(`${date}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; };

function grille(date: string): string[] {
  const c = cfg();
  if (!c.jours.includes(isoWeekday(date))) return [];
  const out: string[] = [];
  for (const p of c.plages) {
    const [d, f] = p.split("-");
    for (let t = min(d); t + c.duree <= min(f); t += c.duree) out.push(hhmm(t));
  }
  return out;
}

async function pris(du: string, au: string): Promise<Set<string>> {
  const { data, error } = await admin().from("rdv_reservations").select("date, heure").eq("statut", "confirme").gte("date", du).lte("date", au);
  if (error) throw error;
  return new Set((data ?? []).map((r) => `${r.date}|${String(r.heure).slice(0, 5)}`));
}

function libres(date: string, occupes: Set<string>): string[] {
  const c = cfg();
  const now = maintenantParis();
  const limite = now.minutes + c.delaiH * 60;
  return grille(date).filter((h) => {
    if (occupes.has(`${date}|${h}`)) return false;
    if (date < now.date) return false;
    if (date === now.date && min(h) < limite) return false;
    return true;
  });
}

export async function joursDisponibles(): Promise<string[]> {
  const c = cfg();
  const debut = maintenantParis().date;
  const fin = ajouterJours(debut, c.horizon);
  const occupes = await pris(debut, fin);
  const out: string[] = [];
  for (let i = 0; i <= c.horizon; i++) {
    const j = ajouterJours(debut, i);
    if (libres(j, occupes).length > 0) out.push(j);
  }
  return out;
}

export async function creneauxDuJour(date: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  return libres(date, await pris(date, date));
}
