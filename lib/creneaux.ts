import { admin } from "./supabase";
import { ajouterEvenement, instantParis, plagesOccupees } from "./agenda";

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

/** Dimanche de Pâques (algorithme de Meeus). */
function paques(an: number) {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return `${an}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
}

/** Jours fériés français, plus les jours de fermeture listés dans RDV_FERMETURES (AAAA-MM-JJ, séparés par des virgules). */
function ferme(date: string) {
  const an = Number(date.slice(0, 4));
  const p = paques(an);
  const fixes = ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"];
  const mobiles = [1, 39, 50].map((n) => ajouterJours(p, n)); // lundi de Pâques, Ascension, lundi de Pentecôte
  const fermetures = (process.env.RDV_FERMETURES ?? "").split(",").map((d) => d.trim());
  return fixes.includes(date.slice(5)) || mobiles.includes(date) || fermetures.includes(date);
}

function grille(date: string): string[] {
  const c = cfg();
  if (!c.jours.includes(isoWeekday(date)) || ferme(date)) return [];
  const out: string[] = [];
  // Les 24 et 31/12, fermé l'après-midi.
  const matinSeul = ["12-24", "12-31"].includes(date.slice(5));
  for (const p of c.plages) {
    const [d, f] = p.split("-");
    for (let t = min(d); t + c.duree <= min(f); t += c.duree) if (!matinSeul || t < 12 * 60) out.push(hhmm(t));
  }
  return out;
}

async function pris(du: string, au: string): Promise<Set<string>> {
  const { data, error } = await admin().from("rdv_reservations").select("date, heure").eq("statut", "confirme").gte("date", du).lte("date", au);
  if (error) throw error;
  return new Set((data ?? []).map((r) => `${r.date}|${String(r.heure).slice(0, 5)}`));
}

function libres(date: string, occupes: Set<string>, agenda: [number, number][]): string[] {
  const c = cfg();
  const now = maintenantParis();
  const limite = now.minutes + c.delaiH * 60;
  return grille(date).filter((h) => {
    if (occupes.has(`${date}|${h}`)) return false;
    if (date < now.date) return false;
    if (date === now.date && min(h) < limite) return false;
    const debut = instantParis(date, h);
    const fin = debut + c.duree * 60000;
    return !agenda.some(([d, f]) => debut < f && fin > d);
  });
}

export async function joursDisponibles(): Promise<string[]> {
  const c = cfg();
  const debut = maintenantParis().date;
  const fin = ajouterJours(debut, c.horizon);
  const [occupes, agenda] = await Promise.all([pris(debut, fin), plagesOccupees(debut, fin)]);
  const out: string[] = [];
  for (let i = 0; i <= c.horizon; i++) {
    const j = ajouterJours(debut, i);
    if (libres(j, occupes, agenda).length > 0) out.push(j);
  }
  return out;
}

export async function creneauxDuJour(date: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const [occupes, agenda] = await Promise.all([pris(date, date), plagesOccupees(date, date)]);
  return libres(date, occupes, agenda);
}

/** Inscrit le rendez-vous dans Google Agenda (sans effet si l'agenda n'est pas configuré). */
export async function inscrireAgenda(date: string, heure: string, titre: string, description: string) {
  await ajouterEvenement({ date, heure, dureeMin: cfg().duree, titre, description });
}
