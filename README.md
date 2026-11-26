# Homologator 3000

Homologación académica asistida por IA. Producto de Fix2Scale, marca blanca por universidad.
Piloto: Fundación Universidad de América (SNIES 1715), programa Ingeniería Química.

- Plan, arquitectura y decisiones: [`docs/PLAN.md`](docs/PLAN.md)
- Convenciones para agentes y desarrolladores: [`CLAUDE.md`](CLAUDE.md)

## Desarrollo
```bash
pnpm install
cp .env.example .env.local   # sin Supabase la app corre en modo demo con el caso real anonimizado
pnpm dev
pnpm test                    # pruebas de la lógica de dominio
```

Instalación en Vercel o en la infraestructura de una universidad (Docker): [`docs/INSTALACION.md`](docs/INSTALACION.md).

## Base de datos
Esquema en `supabase/migrations/`. Con el CLI de Supabase: `supabase link --project-ref <ref>` y `supabase db push`.

## Estructura
`app/` rutas · `modules/` dominio (catalogo, ingesta, homologacion, exportadores, snies) · `lib/` infraestructura y esquemas Zod · `data/casos/` anexos reales (no versionados).
