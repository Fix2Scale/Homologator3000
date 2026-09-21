# Homologator 3000

Homologación académica asistida por IA. Producto de Fix2Scale, marca blanca por universidad. Piloto: Fundación Universidad de América (SNIES 1715).
Plan completo y decisiones: `docs/PLAN.md`. Léelo antes de tocar arquitectura.

## Stack
Next.js (App Router, TS) · Supabase (Postgres + pgvector + Auth + Storage, RLS por tenant) · Vercel Hobby · Vercel AI SDK + AI Gateway · exceljs.

## Estructura
- `app/` rutas. `(tenant)/` agrupa catalogo, solicitudes, homologacion, configuracion.
- `modules/<catalogo|ingesta|homologacion|exportadores|snies>/` lógica de dominio, sin React. Cada módulo expone funciones puras + acceso a datos.
- `lib/` supabase clients, ai, tenant, schemas Zod.
- `supabase/migrations/` esquema. `data/casos/` anexos reales (gitignored, datos personales). `data/golden/` decisiones humanas de referencia.

## Reglas
- Español en UI, comentarios y nombres de tablas/columnas. Código identificadores en español también (asignatura, solicitud, equivalencia).
- Todo dato de tenant lleva `tenant_id`; nunca saltarse RLS con service role desde el cliente.
- La IA propone, el humano decide: nunca escribir `veredicto_humano` ni `decision` desde código automático.
- Vercel Hobby: ningún paso de trabajo puede superar 300 s. Procesar de a un documento/asignatura por invocación usando la tabla `trabajo`.
- Umbrales 90/70 son provisionales; siempre leerlos de `regla_homologacion`, nunca hardcodear.
- Modo demo: si faltan las env de Supabase la app corre sin auth con datos de ejemplo (`lib/demo.ts`). No romper ese modo.
- Datos personales (cédulas, notas): no loguearlos, no incluirlos en embeddings ni en exportes de inteligencia de mercado.
