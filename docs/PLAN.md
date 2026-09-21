# Homologator 3000 — Plan de estructura y ejecución (v2.1, 21 sep 2026)

Producto interno de Fix2Scale. Marca blanca para cada universidad cliente.
Sponsor/partner: Fundación Universidad de América (FUA, SNIES 1715), paga el desarrollo a costo a cambio de ser primer cliente con beneficios; sin exclusividad.
Contactos FUA: Nubia Becerra (Dir. Dpto. Química y Ambiental), María Fernanda Vega (Vicerrectora Académica).
Interlocutores Fix2Scale: Felipe Jiménez, Néstor (socio), Edgar Rodolfo (asesor).
Hito inmediato: revisión de estructura con Felipe el lunes 21 sep 4 p. m. Entregable: esqueleto desplegado en Vercel Hobby, navegable, sin lógica de homologación aún.

## 1. Tesis de negocio
- Una homologación le cuesta hoy a la universidad 2 a 4 horas docente (~200.000 COP/h) = 600.000 a 800.000 COP. Meta: bajarla a ~1 h (~200.000 COP).
- Mercado: ~200 IES acreditadas en Colombia. Meta comercial realista: 2 a 5 "tiburones" el primer año.
- Segundas líneas de ingreso: (a) inteligencia de mercado sobre planes de estudio de otras IES que llegan vía estudiantes; (b) microcredenciales y educación continuada (n cursos pequeños ↔ 1 asignatura, o 1 curso fuerte ↔ 2 asignaturas).

## 2. Qué hace el proceso hoy (aprendido de los 7 anexos)
| | Escenario A: asignatura suelta | Escenario B: programa completo |
|---|---|---|
| Entrada externa | Contenido programático (docx libre) + certificado de nota | Diploma, acta, certificado de competencias con horas, diseño curricular (PDF SENA ~150 pág.) |
| Entrada FUA | 1 syllabus candidato (docx con RA, CE, saberes, créditos, horas) | Los 64 syllabus del plan (misma plantilla) |
| Salida | Fila asignatura externa ↔ asignatura FUA, créditos, nota | Formato FO-GAP-01 (Excel) + observaciones + totales |
| Cierre | Registro en Escolaris | Registro en Escolaris |

**Escenario C: traslado (el más frecuente).** El estudiante venía cursando la misma carrera u otra afín en otra IES y no terminó. No hay diploma ni acta: sólo certificado de calificaciones y contenidos programáticos. Se homologa asignatura por asignatura contra el plan destino y el resultado define en qué semestre queda ubicado. Añadido el 21 sep por indicación de Víctor.

Reglas implícitas del caso real (Anexo 7, SENA → Ing. Química):
- Sólo asignaturas FUA desde 6.º semestre; nota SENA 4.5 → 3,5 fija; 1 crédito ≈ 48 h; práctica 880 h → Electiva Profesional III; 18/175 créditos (10,3 %); relación n:m entre competencias y asignaturas.

## 3. Modelo de datos (decisiones clave)
**Identidad oficial, no inventada.** Todo se ancla al SNIES:
- Instituciones: dataset `n5yy-8nav` (361 IES, con código, carácter, sector, acreditación). API: `https://www.datos.gov.co/resource/n5yy-8nav.json`
- Programas: dataset `upr9-nkiz` (27.005 programas; créditos, periodos, NBC, nivel, título). API: `https://www.datos.gov.co/resource/upr9-nkiz.json`
  - Ojo: en este dataset las columnas `codigoprograma`/`nombreprograma` vienen corridas (traen el departamento); el nombre real está en `nombretituloobtenido`. Verificado: FUA 1715 → "INGENIERO QUIMICO", 175 créditos, 10 periodos. Buscar la versión de mayo 2026 que Felipe compartió por WhatsApp y comparar.
- Catálogos oficiales reutilizados: nivel académico, nivel de formación, área de conocimiento, NBC (núcleo básico de conocimiento), metodología, tipo de acreditación.

**Jerarquía** (todas las tablas con UUID + `tenant_id`; RLS por tenant):
```
institucion (snies_codigo)                 ← catálogo global, no es tenant
  └ programa (snies_codigo_programa, créditos, periodos)
      └ plan_de_estudios (versión, vigencia)
          └ asignatura (código interno, créditos, horas, semestre, tipo)
              └ syllabus_version → resultados_aprendizaje[], criterios_evaluacion[], saberes[], bibliografía
tenant (universidad cliente) → usuarios, roles, reglas_homologacion, branding
solicitud (aspirante, programa destino, estado)
  └ documento (blob, tipo, texto extraído, estado OCR)
      └ unidad_academica_externa (normalizada al esquema canónico; ligada a institucion SNIES si existe)
equivalencia (unidad_externa ↔ asignatura destino, cobertura %, veredicto IA, veredicto humano, evidencia) ← ESTA ES LA CACHÉ
```
- `equivalencia` es la memoria del sistema: si vuelve un estudiante con "Programación 1" de la misma IES y misma versión de syllabus, no se reprocesa; sólo se aplican reglas del tenant (nota mínima, etc.).
- `unidad_academica_externa` acumula el conocimiento de planes de estudio de IES no clientes (línea de negocio inteligencia de mercado). Anonimizar el vínculo con el aspirante (Ley 1581).
- Soportar n:m desde el día 1: la equivalencia agrupa varias unidades externas contra una o varias asignaturas destino.

## 4. Flujo de trabajo (los 3 módulos de Felipe)
1. **Módulo Catálogo** (lo que ya tiene la universidad): carga masiva de syllabus, extracción a esquema canónico, embeddings por RA y saber, versionado de plan de estudios. Configuración de reglas del tenant (formulario → se compila a prompt + parámetros).
2. **Módulo Ingesta del aspirante**: subida de documentos no estructurados, OCR/visión, extracción canónica, vinculación a IES/programa SNIES, detección de duplicados contra `equivalencia`.
3. **Módulo Homologación**: retrieval (pgvector) + juez LLM por par → cobertura %, veredicto, evidencia citada. Reglas → semáforo (propuesto, a validar con FUA): ≥ 90 % homologación automática sugerida; 70–90 % revisión humana; < 70 % rechazo. Revisión lado a lado, firma, exportación FO-GAP-01 / PDF / Escolaris. Cada decisión humana se guarda en `equivalencia` y calibra al juez.

## 5. Stack (recomendación final)
Monolito modular: un solo repo, un solo código, despliegues separados por módulo si hace falta.
- **Next.js 15 (App Router, TypeScript)** en **Vercel Hobby** (decisión 21 sep: sin Pro por ahora).
  - Repo **privado en la cuenta personal de GitHub de Víctor**, no en la organización: Hobby sí despliega repos privados personales, lo que no permite es repos de organizaciones GitHub. Migrar a la org + Pro cuando entre el primer cliente pagando.
  - Límites a respetar: 1 miembro en el equipo Vercel, funciones de máx. 300 s, 100 GB de ancho de banda. Términos de Hobby = uso no comercial; al firmar con la FUA hay que pasar a Pro.
- **Supabase Free**: Postgres + pgvector (embeddings) + Auth (multi-tenant con RLS) + Storage (documentos). Límites: 500 MB de base, 1 GB de storage, el proyecto se pausa tras 7 días sin uso (crear un ping semanal). Open source, autohospedable si algún día una universidad exige on-premise; eso es argumento de venta.
- **IA**: Vercel AI SDK con AI Gateway. Extracción masiva con un modelo económico (Haiku), juez de equivalencias con Fable 5.1. Structured outputs con Zod. PDFs escaneados vía visión.
- **Jobs largos** (64 syllabus, PDFs de 150 páginas): partir el trabajo en pasos de un documento o una asignatura por invocación (cola en tabla Postgres + Workflow/cron), nunca una sola función de más de 300 s.
- **Exportación**: exceljs (FO-GAP-01 idéntico), react-pdf para acta.
- **SNIES**: job de sincronización semanal desde datos.gov.co a tablas `institucion` y `programa`.
- Organización GitHub de Fix2Scale con felipe.jimenez@fix2scale.com como owner.

Por qué Supabase y no Neon+Clerk+Blob: una sola factura, RLS nativo para multi-tenant, Storage integrado, y es lo que ya se le presentó a Felipe y Edgar.

## 6. Fases
### Fase 0 — Esqueleto desplegado (para el lunes 21 sep 4 p. m.)
- Repo + Next.js + Supabase + Vercel; login; layout con los 3 módulos y el área de configuración del tenant; tablas base migradas; carga de SNIES (instituciones + programas de la FUA); pantallas vacías pero navegables con datos de ejemplo del caso Clara Alfonso.
### Fase 1 — Prueba de concepto real (1–2 semanas)
- Extracción de los 3 tipos de documento reales; juez sobre el caso Anexo 1→2 y el caso SENA; comparar contra lo decidido por Nubia; generar el FO-GAP-01.
- Métrica de demo para Néstor: coincidencia con la decisión humana y tiempo ahorrado.
### Fase 2 — MVP con FUA (3–4 semanas)
- Módulo Catálogo completo (64 syllabus), reglas por programa, revisión lado a lado, exportaciones, auditoría, marca blanca básica.
### Fase 3 — Producto
- Multi-tenant comercial, caché de equivalencias entre IES, microcredenciales n:m, inteligencia de mercado, integración Escolaris, portal del aspirante.

## 7. Pendientes con Felipe / FUA
1. Los 64 syllabus de Ingeniería Química (indispensable para Fase 1 completa).
2. Reglamento escrito de homologación: tope %, nota mínima, escala de equivalencia, asignaturas excluidas. Los umbrales 90/70 son provisionales.
3. Escolaris: ¿API o carga por archivo? ¿Quién lo administra?
4. 5–10 casos históricos resueltos como conjunto de referencia.
5. Acuerdo sponsor/partner con FUA (a costo, sin exclusividad, beneficios definidos).
6. Tratamiento de datos personales: documentos con cédulas y notas; retención y anonimización para la línea de inteligencia de mercado.
7. Confirmar si el syllabus/plan de estudios es información pública o reservada (impacta la línea de inteligencia de mercado).

## 8. Estructura del repo
```
homologator/
  app/                    rutas Next.js: (auth), (tenant)/catalogo, /solicitudes, /homologacion, /configuracion, /admin
  modules/
    catalogo/             syllabus, planes, extracción canónica, embeddings
    ingesta/              documentos, OCR, normalización, vínculo SNIES
    homologacion/         retrieval, juez, reglas, revisión, equivalencias (caché)
    exportadores/         FO-GAP-01 xlsx, PDF, Escolaris
    snies/                sincronización datos.gov.co
  lib/                    supabase, ai, auth, tenant
  supabase/migrations/    esquema + RLS
  data/casos/             anexos reales (gitignored)
  data/golden/            decisiones humanas de referencia
  docs/                   PLAN.md, ADRs
```
