import { NextResponse } from "next/server";
import { buscarInstituciones } from "@/modules/snies/fuente";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  if (q.length < 3) return NextResponse.json([]);
  return NextResponse.json(await buscarInstituciones(q));
}
