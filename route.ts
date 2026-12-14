import { NextResponse } from "next/server";
import { admin } from "@/lib/supabase";
import { CONTENU_DEFAUT } from "@/lib/contenu";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data } = await admin().from("rdv_contenu").select("contenu").eq("id", 1).maybeSingle();
    const c = (data?.contenu ?? {}) as Partial<typeof CONTENU_DEFAUT>;
    return NextResponse.json({ ...CONTENU_DEFAUT, ...c, preuve: { ...CONTENU_DEFAUT.preuve, ...(c.preuve ?? {}) } });
  } catch {
    return NextResponse.json(CONTENU_DEFAUT);
  }
}
