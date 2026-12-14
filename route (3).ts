import { NextResponse } from "next/server";
import { admin } from "@/lib/supabase";

export async function POST(req: Request) {
  try {
    const { canal } = await req.json();
    await admin().from("rdv_visites").insert({ canal: String(canal ?? "direct").slice(0, 120) });
  } catch {}
  return NextResponse.json({ ok: true });
}
