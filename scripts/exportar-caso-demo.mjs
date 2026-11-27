// Toma la foto del caso de demo tal como está en Supabase (solicitud ficticia de la
// "Universidad de Prueba del Caribe" en revisión, con sus propuestas) y la guarda en
// lib/demo-reinicio/caso.json. El botón "Reiniciar demo" restaura esa foto.
// Uso: con las variables de .env.local cargadas, `node scripts/exportar-caso-demo.mjs`.
import { createClient } from "@supabase/supabase-js";
import { writeFileSync } from "node:fs";

const INSTITUCION = "Universidad de Prueba del Caribe";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const leer = async (q) => { const { data, error } = await q; if (error) throw error; return data; };

const solicitud = await leer(db.from("solicitud").select("*").eq("institucion_origen_nombre", INSTITUCION));
if (solicitud.length !== 1) throw new Error(`Se esperaba 1 solicitud de demo y hay ${solicitud.length}.`);
const id = solicitud[0].id;
const equivalencia = await leer(db.from("equivalencia").select("*").eq("solicitud_id", id));
const eqIds = equivalencia.map((e) => e.id);
const documento = await leer(db.from("documento").select("*").eq("solicitud_id", id));
const archivos = {};
for (const d of documento) {
  const { data, error } = await db.storage.from("documentos").download(d.archivo_path);
  if (error) throw error;
  archivos[d.archivo_path] = Buffer.from(await data.arrayBuffer()).toString("base64");
}
const caso = {
  institucion: INSTITUCION,
  solicitudId: id,
  tablas: {
    escala_nota: await leer(db.from("escala_nota").select("*").eq("institucion_origen_nombre", INSTITUCION)),
    unidad_academica_externa: await leer(db.from("unidad_academica_externa").select("*").eq("institucion_nombre", INSTITUCION)),
    solicitud,
    documento,
    solicitud_unidad: await leer(db.from("solicitud_unidad").select("*").eq("solicitud_id", id)),
    equivalencia,
    equivalencia_asignatura: await leer(db.from("equivalencia_asignatura").select("*").in("equivalencia_id", eqIds)),
    equivalencia_unidad_externa: await leer(db.from("equivalencia_unidad_externa").select("*").in("equivalencia_id", eqIds)),
    evento_solicitud: await leer(db.from("evento_solicitud").select("*").eq("solicitud_id", id)),
    consumo_ia: await leer(db.from("consumo_ia").select("*").eq("solicitud_id", id)),
  },
  archivos,
};
writeFileSync(new URL("../lib/demo-reinicio/caso.json", import.meta.url), JSON.stringify(caso, null, 1) + "\n");
console.log(Object.entries(caso.tablas).map(([t, f]) => `${t}: ${f.length}`).join("\n"), `\narchivos: ${Object.keys(archivos).length}`);
