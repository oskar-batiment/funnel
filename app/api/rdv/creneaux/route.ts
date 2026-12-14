import { NextResponse } from "next/server";
import { creneauxDuJour, joursDisponibles } from "@/lib/creneaux";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date");
  try {
    if (date) return NextResponse.json({ creneaux: await creneauxDuJour(date) });
    return NextResponse.json({ jours: await joursDisponibles() });
  } catch (e) {
    // DIAGNOSTIC TEMPORAIRE : à retirer une fois la connexion Supabase validée
    const erreur = e instanceof Error ? e.message : JSON.stringify(e);
    return NextResponse.json(date ? { creneaux: [], erreur } : { jours: [], erreur }, { status: 500 });
  }
}
