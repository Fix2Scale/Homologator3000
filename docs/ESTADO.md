# Estado del proyecto — 26 nov 2026

En `main` y publicado en producción el 26 nov (homologator3000.vercel.app): implementa el brief de Felipe del 18 nov (must have, arquitectura y la memoria de decisiones). Prueba de punta a punta por la interfaz en producción: 20 de 20 pasos (reglas → solicitud → documentos → IA → decisión → apelación → aceptación → CSV → costos).
Regla: solo `main` se publica en producción; las demás ramas, como preview.
Estimación de costos y plan para el sponsor: documento "Homologator 3000 · Plan del MVP y estimación de costos" (Claude Docs).

## Hecho
- Migraciones `20261126000000_mvp_brief` (aplicada en Supabase el 26 nov) y `20261126010000_equivalencia_por_solicitud` (**pendiente de aplicar**).
- M1 matching: preselección de candidatas (Haiku) + memoria de decisiones + juez (Sonnet 5.5), una propuesta por materia. SNIES identifica IES y programa, no materias.
- M2 extracción de la sábana de notas (Sonnet) y de contenidos programáticos (Haiku) desde PDF, Word o foto.
- M3 CSV para el ERP (`/api/solicitudes/[id]/csv`), solo con el estudiante de acuerdo.
- M4 escalas de notas por institución de origen (Reglas). M5 créditos por horas ÷ 48 en la justificación.
- M6 checklist configurable con bloqueantes. M7 resultado en PDF + enlace del estudiante (`/r/[token]`) para aceptar o apelar. M8 apelación reabre las materias apeladas con historial (`evento_solicitud`).
- A1 memoria de decisiones, A2 costo por solicitud (`/costos`), A3 imagen Docker.
- Syllabus del plan destino: subida por asignatura en Plan de estudios y extracción a esquema canónico.

## Pendiente
- Subir `main` a GitHub (se publicó desde el computador local; GitHub sigue en cfde606).
- Probar de punta a punta con los anexos reales de la FUA (Q1): coincidencia del juez con las decisiones de Nubia y costo real por caso.
- Envío del enlace al estudiante por correo (hoy se copia y se envía a mano).
- Tabla `plan_asignatura` para asignaturas compartidas entre programas (pendiente desde el 22 sep).
- Procesamiento por lotes (50 % menos) para el juez: requiere sacar el juez del flujo síncrono.
- Nice to have N1 (validación de documentos con alerta) y N2 (sugerencias para apelaciones).

---

# Estado del proyecto — 21 sep 2026 (noche)

Última sesión: 21 sep 2026. Continuar el 22 sep.

## Dónde está todo
- **Producción:** https://homologator3000.vercel.app (Vercel Hobby, scope `fraggetts-projects`, proyecto `homologator3000`). Requiere login.
- **Repo:** https://github.com/Fix2Scale/Homologator3000 (público, org Fix2Scale, rama `main`). El despliegue automático desde GitHub NO funciona (limitación Hobby con repos de organización). Publicar con `vercel deploy --prod --yes --scope fraggetts-projects`.
- **Supabase:** proyecto `homologator`, ref `rzksajmbjufvesfjwktc`, us-east-1. Llaves en `.env.local`. Migraciones aplicadas por Management API y registradas en `supabase_migrations.schema_migrations` (`supabase db push` no debe repetirlas).
- **Usuarios admin (tenant FUA):** vimasaba45@gmail.com y felipe.jimenez@fix2scale.com. Contraseñas en `.env.usuarios.local` (fuera de git). Falta pasarle la suya a Felipe.
- **Plan y decisiones:** `docs/PLAN.md` (v2.1). Convenciones: `CLAUDE.md`.
- **Anexos reales:** `data/casos/` (gitignored, datos personales).

## Hecho hoy
1. Plan de arquitectura y negocio (`docs/PLAN.md`), validado con datos del SNIES (FUA = 1715, Ing. Química = 175 cr / 10 sem).
2. Esqueleto Next.js 16 + Supabase + Vercel. Esquema de 19 tablas con RLS por tenant, catálogo SNIES, equivalencias n:m (caché), cola de trabajos.
3. Semilla: tenant FUA, programa Ingeniería Química, plan 2020-2 con 64 asignaturas (175 cr), reglas (90/70, semestre mínimo 6, SENA→3,5).
4. Login con contraseña (`@supabase/ssr`), sesión por tenant, modo demo automático si faltan env.
5. Rediseño completo orientado al director de departamento: Inicio, Solicitudes (paso a paso Datos→Documentos→Análisis→Decisión→Acta), Decisión con anillo de cobertura + Homologar/No homologar + acta bloqueada hasta decidir todo, Plan de estudios con mapa de créditos por semestre (firma visual), Reglas con resumen en prosa, Login. Fraunces + IBM Plex. Móvil OK.
6. Multiprograma: selector en barra lateral y "Agregar programa" eligiendo del registro SNIES en vivo (búsqueda sin tildes). Estado en localStorage (demo).
7. Tipo de solicitud `transferencia` (traslado sin título, el más frecuente): documentos requeridos propios, enum en BD, plan actualizado.
8. Plural "syllabus" en todo el proyecto (nunca "syllabi").

## Pendiente inmediato (22 sep)
- [ ] **Asignatura compartida entre programas:** el syllabus 3346 (Instrumentación y Control) es de Ing. Mecánica (SNIES 1337, 8.º sem) y también está en Ing. Química (9.º sem). Crear tabla intermedia `plan_asignatura` (plan_id, asignatura_id, semestre, tipo) y quitar `plan_id` de `asignatura`. Permite enrutar la revisión al departamento dueño de la materia.
- [ ] Conectar UI a Supabase (hoy las pantallas usan `lib/demo.ts`): programas, plan, solicitudes, reglas.
- [ ] Fase 1: extracción real de los anexos con Claude (esquema `UnidadAcademicaCanonica` en `lib/schemas.ts`), juez de equivalencias, comparación contra decisiones del Anexo 7, exportador FO-GAP-01 (exceljs).
- [ ] Recoger feedback de Felipe de la revisión del 21 sep 4 p. m.

## Pendientes de otros
- Felipe / FUA: los 63 syllabus restantes de Ing. Química; reglamento escrito de homologación (tope %, nota mínima, escala); acceso o formato de Escolaris; 5–10 casos históricos resueltos; acuerdo sponsor sin exclusividad; texto de tratamiento de datos (Ley 1581).
- Víctor: borrar repo vacío `VictorSandovalDev/homologator`; **revocar el token de Supabase `sbp_fc63…` que quedó en el chat** y generar otro; decidir cuándo pasar a Vercel Pro (uso comercial + deploy automático desde la org).

## Notas de dominio aprendidas
- El SNIES no publica syllabus; sólo programa, créditos y periodos. Los syllabus llegan de la universidad cliente y de los documentos certificados que traen los estudiantes (esa es la base de otras IES).
- Dataset SNIES de programas (`upr9-nkiz`) tiene columnas corridas: el nombre real está en `nombretituloobtenido`.
- Caso real Anexo 7: sólo asignaturas desde 6.º semestre, nota SENA 4.5 → 3,5, 18/175 créditos (10,3 %), práctica 880 h → Electiva Profesional III, relación n:m entre competencias y asignaturas.
- `nombreDesdeTitulo` convierte títulos SNIES ("INGENIERO MECANICO") a nombres de programa ("Ingeniería Mecánica"); es heurística, el usuario puede corregirla.

## Cómo retomar
```bash
cd "/Volumes/M2.SSD/Developer/Homologator 3000"
pnpm dev                      # con .env.local → modo Supabase; sin él → modo demo
vercel deploy --prod --yes --scope fraggetts-projects   # publicar
```
