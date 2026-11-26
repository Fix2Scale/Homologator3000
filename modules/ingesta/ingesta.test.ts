import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluarChecklist, enumerar, type RequisitoDocumento } from "./checklist.ts";
import { generarCSV, nombreArchivo, PLANTILLA_POR_DEFECTO, type FilaHomologacion } from "../exportadores/csv.ts";

const traslado: RequisitoDocumento[] = [
  { tipo_documento: "certificado_notas", nombre: "Certificado de calificaciones", obligatorio: true, bloqueante: true, orden: 1 },
  { tipo_documento: "plan_estudios", nombre: "Contenidos programáticos", obligatorio: true, bloqueante: true, orden: 2 },
  { tipo_documento: "certificado_conducta", nombre: "Certificado de buena conducta", obligatorio: true, bloqueante: false, orden: 3 },
  { tipo_documento: "otro", nombre: "Carta de motivación", obligatorio: false, bloqueante: false, orden: 4 },
];

test("checklist: sin un bloqueante no se puede analizar", () => {
  const r = evaluarChecklist(traslado, [{ tipo: "certificado_notas", estado: "extraido" }]);
  assert.equal(r.puedeAnalizar, false);
  assert.deepEqual(r.faltanBloqueantes.map((x) => x.tipo_documento), ["plan_estudios"]);
});

test("checklist: un obligatorio no bloqueante deja avanzar, pero la solicitud queda incompleta", () => {
  const r = evaluarChecklist(traslado, [{ tipo: "certificado_notas", estado: "extraido" }, { tipo: "plan_estudios", estado: "extraido" }]);
  assert.equal(r.puedeAnalizar, true);
  assert.equal(r.completa, false);
  assert.deepEqual(r.faltanObligatorios.map((x) => x.nombre), ["Certificado de buena conducta"]);
});

test("checklist: los opcionales no cuentan y un documento sin leer frena el análisis", () => {
  const docs = [{ tipo: "certificado_notas", estado: "extraido" }, { tipo: "plan_estudios", estado: "pendiente" }, { tipo: "certificado_conducta", estado: "extraido" }];
  const r = evaluarChecklist(traslado, docs);
  assert.equal(r.completa, true);
  assert.equal(r.puedeAnalizar, false);
  assert.equal(r.pendientesDeLectura, 1);
});

test("enumerar en español", () => {
  assert.equal(enumerar(["a"]), "a");
  assert.equal(enumerar(["a", "b", "c"]), "a, b y c");
});

const fila: FilaHomologacion = {
  documento_aspirante: "1033754458", nombre_aspirante: "Pérez; Ana \"la\"", codigo_programa: "IQ", version_plan: "2020-2",
  codigo_asignatura: "3644", nombre_asignatura: "Microbiología Industrial", creditos: 3, semestre: 6, nota: 3.5,
  institucion_origen: "SENA", asignaturas_origen: "=HYPERLINK(\"x\")", fecha_decision: "2026-11-26",
};

test("CSV: BOM, separador punto y coma, coma decimal y CRLF", () => {
  const csv = generarCSV([fila]);
  assert.ok(csv.startsWith("﻿DOCUMENTO;PROGRAMA;PLAN;"));
  assert.ok(csv.includes("3644;Microbiología Industrial;3;6;3,5;2026-11-26\r\n"));
});

test("CSV: escapa separadores y comillas, y neutraliza fórmulas", () => {
  const csv = generarCSV([fila], { ...PLANTILLA_POR_DEFECTO, columnas: [{ campo: "nombre_aspirante", encabezado: "NOMBRE" }, { campo: "asignaturas_origen", encabezado: "ORIGEN" }] });
  const linea = csv.split("\r\n")[1];
  assert.equal(linea, `"Pérez; Ana ""la""";"'=HYPERLINK(""x"")"`);
});

test("CSV: con coma como separador el decimal va con punto", () => {
  const csv = generarCSV([fila], { nombre: "ERP", separador: ",", columnas: [{ campo: "nota", encabezado: "NOTA" }] });
  assert.equal(csv.split("\r\n")[1], "3.5");
});

test("nombre de archivo sin caracteres raros", () => {
  assert.equal(nombreArchivo("1.033.754.458", "2026-11-26"), "homologacion_1033754458_2026-11-26.csv");
});
