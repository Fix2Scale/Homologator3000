# Homologator 3000

Homologación académica asistida por IA. Producto de Fix2Scale, marca blanca por universidad. Piloto: Fundación Universidad de América (SNIES 1715).
Plan completo y decisiones: `docs/PLAN.md`. Léelo antes de tocar arquitectura.

## Stack
Next.js (App Router, TS) · Supabase (Postgres + Auth + Storage, RLS por tenant) · Vercel Hobby · SDK oficial de Anthropic (`@anthropic-ai/sdk`, no AI Gateway: PDFs nativos y lotes) · pdf-lib · mammoth (.docx). Imagen Docker portable (`Dockerfile`, `docs/INSTALACION.md`).

## Estructura
- `app/` rutas. `(tenant)/` agrupa catalogo, solicitudes, homologacion, configuracion.
- `modules/<catalogo|ingesta|homologacion|exportadores|snies>/` lógica de dominio, sin React. Cada módulo expone funciones puras + acceso a datos.
- `lib/` supabase clients (`admin.ts` = service role, solo servidor), `ia/` (cliente, esquemas, tareas), `trabajos/` (cola), `datos/` (consultas y acciones de las pantallas), schemas Zod.
- Pruebas de dominio: `pnpm test` (`node --test`, archivos `modules/**/*.test.ts`, imports relativos con extensión `.ts`).
- `supabase/migrations/` esquema. `data/casos/` anexos reales (gitignored, datos personales). `data/golden/` decisiones humanas de referencia.

## Reglas
- Español en UI, comentarios y nombres de tablas/columnas. Código identificadores en español también (asignatura, solicitud, equivalencia).
- Todo dato de tenant lleva `tenant_id`; nunca saltarse RLS con service role desde el cliente.
- La IA propone, el humano decide: nunca escribir `veredicto_humano` ni `decision` desde código automático.
- Vercel Hobby: ningún paso de trabajo puede superar 300 s. Procesar de a un documento/asignatura por invocación usando la tabla `trabajo`.
- Umbrales 90/70 son provisionales; siempre leerlos de `regla_homologacion`, nunca hardcodear.
- La memoria de decisiones (`clave_reutilizacion`) solo PROPONE lo que una persona ya decidió; la nueva solicitud se decide otra vez.
- Cada llamada a un modelo registra su costo en `consumo_ia` (ver `modules/homologacion/costo.ts`; actualizar precios ahí).
- Modo demo: si faltan las env de Supabase la app corre sin auth con datos de ejemplo (`lib/demo.ts`). No romper ese modo.
- Datos personales (cédulas, notas): no loguearlos, no incluirlos en embeddings ni en exportes de inteligencia de mercado.
