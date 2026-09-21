import { NextResponse } from "next/server";
export const GET = () =>
  NextResponse.json({ ok: true, modo: process.env.NEXT_PUBLIC_SUPABASE_URL ? "supabase" : "demo", ts: new Date().toISOString() });
