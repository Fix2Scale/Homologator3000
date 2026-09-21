import { NextResponse } from "next/server";
import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (supabaseConfigurado()) {
    const supabase = await crearClienteServidor();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
}
