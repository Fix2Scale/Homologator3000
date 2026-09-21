import { NextResponse } from "next/server";
import { listarProgramasDeInstitucion } from "@/modules/snies/fuente";

export async function GET(req: Request) {
  const codigo = new URL(req.url).searchParams.get("institucion");
  if (!codigo) return NextResponse.json({ error: "falta ?institucion=" }, { status: 400 });
  const programas = await listarProgramasDeInstitucion(codigo);
  return NextResponse.json(programas.map(({ raw: _raw, ...p }) => p));
}
