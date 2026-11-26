# Instalación

Dos formas de correr el Homologator: en nuestra infraestructura (Vercel + Supabase, la del piloto) o en la de la universidad (imagen Docker + su propio Supabase). El código es el mismo.

## Variables de entorno

Ver `.env.example`. Sin las de Supabase la app corre en **modo demo** (datos de ejemplo, sin login, nada se guarda).

| Variable | Dónde se usa | Obligatoria |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Navegador y servidor, con la sesión del usuario (RLS por universidad) | Sí |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor: cola de trabajos y enlace del estudiante | Sí |
| `ANTHROPIC_API_KEY` | Solo servidor: extracción de documentos y juez | Sí, para analizar |
| `CRON_SECRET` | Cron externo que procese la cola | No |

## Base de datos

Aplicar las migraciones de `supabase/migrations/` en orden. Con el CLI: `supabase link --project-ref <ref>` y `supabase db push`. Sin CLI: pegar cada archivo en el SQL Editor (si pide "Run and enable RLS", aceptar: las migraciones ya activan RLS y repetirlo no cambia nada).

## Vercel (piloto)

`vercel deploy --prod --yes --scope fraggetts-projects`. Las variables van en Project Settings → Environment Variables.

La cola de trabajos la procesa la pantalla de la solicitud mientras está abierta (una llamada por paso, menos de 300 s cada una), porque el cron de Vercel Hobby corre una vez al día. Con Vercel Pro se puede agregar un cron cada minuto a `/api/trabajos/procesar` con `Authorization: Bearer $CRON_SECRET`.

## Docker (infraestructura de la universidad)

```bash
docker build -t homologator \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://supabase.universidad.edu.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=... .
docker run -d -p 3000:3000 \
  -e SUPABASE_SERVICE_ROLE_KEY=... -e ANTHROPIC_API_KEY=... -e CRON_SECRET=... \
  homologator
```

- Las variables `NEXT_PUBLIC_*` se fijan al construir la imagen; las demás, al correrla.
- Supabase puede ser el autohospedado oficial (`supabase/supabase`, Docker Compose) en la misma red.
- Para procesar la cola sin depender del navegador, un cron del sistema cada minuto:
  `curl -s -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/trabajos/procesar`
- Los documentos viajan a la API de Anthropic para leerlos. Si la universidad exige que no salgan de su red, eso requiere un acuerdo de procesamiento de datos con Anthropic o un modelo alojado por ella; es una decisión contractual, no de código.

## Pruebas

```bash
pnpm test     # lógica de dominio (node --test)
pnpm lint && npx tsc --noEmit && pnpm build
```
