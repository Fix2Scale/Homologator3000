import { test } from "node:test";
import assert from "node:assert/strict";
import { convertirNota, validarEscala, leerNumero, type EscalaNota } from "./escala.ts";
import { creditosPorHoras, compararIntensidad } from "./creditos.ts";
import { transicionar, responderResultado, accionesDisponibles, TransicionInvalida } from "./flujo.ts";
import { claveReutilizacion, sugerenciaDeMemoria } from "./memoria.ts";
import { costoLlamada, resumenCosto } from "./costo.ts";

// Ejemplo del brief: 1-2 → 1, 3-4 → 2, … 9-10 → 5
const diezACinco: EscalaNota = {
  tipo: "rangos", institucion: "U. de ejemplo (1 a 10)",
  reglas: [{ desde: 1, hasta: 2, nota: 1 }, { desde: 3, hasta: 4, nota: 2 }, { desde: 5, hasta: 6, nota: 3 }, { desde: 7, hasta: 8, nota: 4 }, { desde: 9, hasta: 10, nota: 5 }],
};
const sena: EscalaNota = { tipo: "letras", institucion: "SENA", reglas: [{ valor: "A", nota: 3.5 }, { valor: "D", nota: 0 }] };

test("escala por rangos convierte los extremos del brief", () => {
  assert.deepEqual(convertirNota("1", diezACinco), { ok: true, nota: 1, regla: "1–2 → 1" });
  assert.equal((convertirNota("9", diezACinco) as { nota: number }).nota, 5);
  assert.equal((convertirNota("10,0", diezACinco) as { nota: number }).nota, 5);
});

test("escala por rangos avisa cuando la nota no encaja, sin inventar", () => {
  const r = convertirNota("2,5", diezACinco);
  assert.equal(r.ok, false);
  assert.equal(convertirNota("Aprobado", diezACinco).ok, false);
});

test("escala por letras acepta el formato del certificado SENA", () => {
  assert.equal((convertirNota("A (Aprobado)", sena) as { nota: number }).nota, 3.5);
  assert.equal((convertirNota(" a ", sena) as { nota: number }).nota, 3.5);
  assert.equal((convertirNota("4.5 A", sena) as { nota: number }).nota, 3.5); // Anexo 7: 4.5 → 3,5
  assert.equal(convertirNota("Aprobado", sena).ok, false); // "Aprobado" no es la letra "A"
  assert.equal(convertirNota("B", sena).ok, false);
});

test("leerNumero entiende coma decimal y fracciones", () => {
  assert.equal(leerNumero("4,5"), 4.5);
  assert.equal(leerNumero("45/50"), 45);
  assert.equal(leerNumero("A"), null);
});

test("validarEscala detecta solapamientos, rangos invertidos y notas fuera de 0-5", () => {
  assert.deepEqual(validarEscala(diezACinco), []);
  const mala: EscalaNota = { tipo: "rangos", institucion: "x", reglas: [{ desde: 1, hasta: 5, nota: 2 }, { desde: 4, hasta: 6, nota: 7 }, { desde: 9, hasta: 8, nota: 5 }] };
  const tipos = validarEscala(mala).map((p) => p.tipo).sort();
  assert.deepEqual(tipos, ["fuera_de_escala", "hueco", "rango_invertido", "solapamiento"]); // hueco entre 6 y 9
});

test("créditos por horas: (directas + independientes) ÷ 48", () => {
  const r = creditosPorHoras({ horas_docencia: 64, horas_autonomas: 80 });
  assert.ok(r.ok);
  assert.equal(r.creditos, 3);
  assert.match(r.detalle, /64 h directas \+ 80 h independientes/);
});

test("créditos por horas usa horas totales y luego créditos declarados", () => {
  const sena160 = creditosPorHoras({ horas_totales: 160 });
  assert.ok(sena160.ok && sena160.creditos === 3.3);
  const declarados = creditosPorHoras({ creditos: 4 });
  assert.ok(declarados.ok && declarados.origen === "declarados" && declarados.horas === 192);
  assert.equal(creditosPorHoras({}).ok, false);
  assert.equal(creditosPorHoras({ horas_totales: 96 }, 0).ok, false);
});

test("comparar intensidad suma varias unidades de origen (caso Procesos Químicos, 600 h)", () => {
  const c = compararIntensidad([{ horas_totales: 200 }, { horas_totales: 400 }], 3);
  assert.equal(c.horasOrigen, 600);
  assert.equal(c.horasDestino, 144);
  assert.equal(c.suficiente, true);
});

test("flujo: el resultado se envía y el estudiante acepta", () => {
  const { estado, evento } = transicionar("aprobada", "enviar_resultado");
  assert.equal(estado, "resultado_enviado");
  assert.equal(evento.estado_anterior, "aprobada");
  const acepta = responderResultado(estado, { tipo: "acepta" });
  assert.equal(acepta.estado, "aceptada");
  assert.equal(acepta.evento.actor, "estudiante");
  assert.equal(transicionar("aceptada", "exportar").estado, "cerrada");
});

test("flujo: la apelación devuelve el caso a la cola del revisor", () => {
  const apela = responderResultado("resultado_enviado", { tipo: "apela", motivo: "Cursé Operaciones con Sólidos completa", homologaciones: ["h-3"] });
  assert.equal(apela.estado, "apelada");
  assert.deepEqual(apela.evento.detalle.homologaciones, ["h-3"]);
  assert.deepEqual(accionesDisponibles("apelada"), ["reabrir_por_apelacion"]);
  assert.equal(transicionar("apelada", "reabrir_por_apelacion").estado, "en_revision");
});

test("flujo: apelar sin motivo o sin materias se rechaza", () => {
  assert.throws(() => responderResultado("resultado_enviado", { tipo: "apela", motivo: "no", homologaciones: ["h-1"] }), TransicionInvalida);
  assert.throws(() => responderResultado("resultado_enviado", { tipo: "apela", motivo: "No estoy de acuerdo", homologaciones: [] }), TransicionInvalida);
});

test("flujo: no se puede aceptar algo que no se ha enviado ni exportar sin aceptación", () => {
  assert.throws(() => responderResultado("en_revision", { tipo: "acepta" }), TransicionInvalida);
  assert.throws(() => transicionar("resultado_enviado", "exportar"), TransicionInvalida);
});

test("memoria: la clave no depende del orden ni de tildes", () => {
  const a = claveReutilizacion({ institucionOrigen: "SENA", planDestino: "2020-2", huellasOrigen: ["h1", "h2"], codigosDestino: ["3649"] });
  const b = claveReutilizacion({ institucionOrigen: " sena ", planDestino: "2020-2", huellasOrigen: ["h2", "h1"], codigosDestino: ["3649"] });
  const otroPlan = claveReutilizacion({ institucionOrigen: "SENA", planDestino: "2026-1", huellasOrigen: ["h1", "h2"], codigosDestino: ["3649"] });
  assert.equal(a, b);
  assert.notEqual(a, otroPlan);
});

test("memoria: solo se sugiere lo que decidió una persona, lo más reciente primero", () => {
  assert.equal(sugerenciaDeMemoria([{ veredicto_humano: null, revisado_en: null }]), null);
  const s = sugerenciaDeMemoria([
    { veredicto_humano: "no_homologa", revisado_en: "2026-01-10" },
    { veredicto_humano: "homologa", revisado_en: "2026-06-01" },
  ]);
  assert.equal(s?.veredicto_humano, "homologa");
});

test("costo: el juez de un traslado típico ronda 0,78 USD y el lote cobra la mitad", () => {
  const juez = { modelo: "claude-sonnet-5-5", tokens_entrada: 165_000, tokens_salida: 45_000 };
  assert.equal(Math.round(costoLlamada(juez) * 1000) / 1000, 0.78);
  assert.equal(Math.round(costoLlamada({ ...juez, lote: true }) * 1000) / 1000, 0.39);
  assert.equal(Math.round(costoLlamada({ modelo: "anthropic/claude-haiku-5-5", tokens_entrada: 50_000, tokens_salida: 10_000 }) * 1e6) / 1e6, 0.01);
  assert.throws(() => costoLlamada({ modelo: "otro", tokens_entrada: 1, tokens_salida: 1 }));
  assert.equal(resumenCosto([juez], 4000).cop, 3120);
});

test("costo: Haiku cobra más por encima de 100.000 tokens de entrada en una llamada", () => {
  const corto = costoLlamada({ modelo: "claude-haiku-5-5", tokens_entrada: 100_000, tokens_salida: 0 });
  const largo = costoLlamada({ modelo: "claude-haiku-5-5", tokens_entrada: 100_001, tokens_salida: 0 });
  assert.ok(largo > corto * 4);
});
