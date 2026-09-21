-- Homologator 3000 — esquema inicial
-- Convenciones: UUID en todo, tenant_id en todo lo que sea de una universidad cliente,
-- catálogo SNIES global sin tenant. RLS por tenant.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ---------------------------------------------------------------------------
-- Catálogo oficial (SNIES) — global, sólo lectura para tenants
-- ---------------------------------------------------------------------------
create table snies_institucion (
  codigo            text primary key,             -- código IES SNIES (FUA = 1715)
  nombre            text not null,
  nit               text,
  principal_seccional text,
  sector            text,                         -- Oficial / Privado
  caracter_academico text,                        -- Universidad, Institución Universitaria, ...
  departamento      text,
  municipio         text,
  acreditada_alta_calidad boolean,
  estado            text,
  sitio_web         text,
  fuente_actualizado_en date,
  sincronizado_en   timestamptz default now()
);

create table snies_programa (
  id                uuid primary key default gen_random_uuid(),
  institucion_codigo text references snies_institucion(codigo),
  codigo_snies      text,                         -- código SNIES del programa (puede venir vacío en algunos datasets)
  nombre            text not null,                -- p. ej. INGENIERO QUIMICO (título obtenido)
  nivel_academico   text,                         -- Pregrado / Posgrado
  nivel_formacion   text,                         -- Técnica, Tecnológica, Universitaria, Especialización, Maestría, Doctorado
  area_conocimiento text,
  nbc               text,                         -- núcleo básico de conocimiento
  metodologia       text,
  creditos          int,
  periodos          int,
  periodicidad      text,
  estado            text,
  tipo_acreditacion text,
  municipio         text,
  raw               jsonb,                        -- fila original para auditoría
  sincronizado_en   timestamptz default now()
);
create index on snies_programa (institucion_codigo);
create index on snies_programa using gin (to_tsvector('spanish', nombre));

-- ---------------------------------------------------------------------------
-- Tenant = universidad cliente
-- ---------------------------------------------------------------------------
create table tenant (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  nombre            text not null,
  institucion_codigo text references snies_institucion(codigo),
  branding          jsonb default '{}'::jsonb,    -- marca blanca: logo, colores, nombre visible
  creado_en         timestamptz default now()
);

create type rol_usuario as enum ('admin', 'director', 'revisor', 'lectura');

create table perfil (
  id                uuid primary key references auth.users(id) on delete cascade,
  tenant_id         uuid references tenant(id) on delete cascade,
  nombre            text,
  rol               rol_usuario not null default 'lectura',
  creado_en         timestamptz default now()
);

-- Reglas de homologación por tenant y (opcional) por programa. Se compilan a prompt + parámetros.
create table regla_homologacion (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  programa_id       uuid,                         -- null = regla general del tenant
  umbral_automatico numeric default 90,           -- >= : sugerir homologación automática
  umbral_revision   numeric default 70,           -- >= : revisión humana; < : rechazo
  tope_porcentaje_creditos numeric,               -- p. ej. 50 (% máximo homologable del programa)
  nota_minima       numeric,                      -- en escala del tenant
  escala_notas      jsonb,                        -- tabla de equivalencia de escalas externas
  horas_por_credito int default 48,
  semestre_minimo   int,                          -- p. ej. 6 (FUA sólo consideró desde 6.º)
  asignaturas_excluidas text[],                   -- códigos no homologables (Trabajo de Grado, Ética...)
  instrucciones_adicionales text,                 -- texto libre → se inyecta al prompt del juez
  creado_en         timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Módulo 1: Catálogo del tenant (lo que la universidad ya tiene)
-- ---------------------------------------------------------------------------
create table programa (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  snies_programa_id uuid references snies_programa(id),
  nombre            text not null,
  codigo_interno    text,
  creditos_totales  int,
  periodos          int,
  creado_en         timestamptz default now()
);

create table plan_de_estudios (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  programa_id       uuid not null references programa(id) on delete cascade,
  version           text not null,
  vigente_desde     date,
  vigente_hasta     date,
  creado_en         timestamptz default now()
);

create type tipo_asignatura as enum ('obligatoria', 'electiva_basica', 'electiva_profesional', 'practica', 'trabajo_grado', 'otra');

create table asignatura (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  plan_id           uuid not null references plan_de_estudios(id) on delete cascade,
  codigo            text not null,                -- 3346
  nombre            text not null,                -- Instrumentación y Control de Procesos
  creditos          int not null,
  horas_totales     int,
  horas_docencia    int,
  horas_autonomas   int,
  semestre          int,
  tipo              tipo_asignatura default 'obligatoria',
  homologable       boolean default true,
  creado_en         timestamptz default now(),
  unique (plan_id, codigo)
);

-- Documento fuente + versión estructurada del syllabus (esquema canónico)
create table syllabus (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  asignatura_id     uuid not null references asignatura(id) on delete cascade,
  version           text,
  archivo_path      text,                         -- Supabase Storage
  texto_extraido    text,
  canonico          jsonb,                        -- UnidadAcademicaCanonica (ver lib/schemas)
  estado            text default 'pendiente',     -- pendiente | extraido | indexado | error
  creado_en         timestamptz default now()
);

-- Fragmentos indexados para retrieval (RA, saberes, criterios)
create type tipo_fragmento as enum ('resultado_aprendizaje', 'saber', 'criterio_evaluacion', 'descripcion', 'competencia');

create table fragmento (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid references tenant(id) on delete cascade,  -- null para fragmentos de unidades externas globales
  syllabus_id       uuid references syllabus(id) on delete cascade,
  unidad_externa_id uuid,                         -- FK abajo (unidad_academica_externa)
  tipo              tipo_fragmento not null,
  texto             text not null,
  embedding         vector(1536),
  orden             int
);
create index on fragmento using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- Módulo 2: Ingesta del aspirante
-- ---------------------------------------------------------------------------
create type estado_solicitud as enum ('borrador', 'documentos_cargados', 'analizando', 'en_revision', 'aprobada', 'rechazada', 'cerrada');
create type tipo_homologacion as enum ('asignatura', 'programa');

create table solicitud (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  programa_destino_id uuid references programa(id),
  plan_destino_id   uuid references plan_de_estudios(id),
  tipo              tipo_homologacion not null default 'programa',
  aspirante_nombre  text,
  aspirante_documento_tipo text,
  aspirante_documento text,                       -- dato personal: cifrar/anonimizar al exportar a inteligencia de mercado
  institucion_origen_codigo text references snies_institucion(codigo),
  institucion_origen_nombre text,                 -- si no está en SNIES (extranjera, no formal)
  programa_origen   text,
  estado            estado_solicitud default 'borrador',
  observaciones     text,
  creado_por        uuid references perfil(id),
  creado_en         timestamptz default now(),
  actualizado_en    timestamptz default now()
);

create type tipo_documento as enum ('diploma', 'acta_grado', 'certificado_notas', 'contenido_programatico', 'plan_estudios', 'otro');

create table documento (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid not null references solicitud(id) on delete cascade,
  tipo              tipo_documento not null default 'otro',
  nombre_archivo    text not null,
  archivo_path      text not null,
  mime              text,
  texto_extraido    text,
  estado            text default 'pendiente',     -- pendiente | extraido | normalizado | error
  error             text,
  creado_en         timestamptz default now()
);

-- Unidad académica externa normalizada (asignatura, competencia, curso). Es la memoria
-- de planes de estudio de otras IES: se reutiliza entre solicitudes y alimenta inteligencia de mercado.
create table unidad_academica_externa (
  id                uuid primary key default gen_random_uuid(),
  institucion_codigo text references snies_institucion(codigo),
  institucion_nombre text,
  programa_origen   text,
  codigo            text,
  nombre            text not null,
  creditos          numeric,
  horas             numeric,
  canonico          jsonb not null,               -- UnidadAcademicaCanonica
  huella            text,                         -- hash del contenido para deduplicar
  primera_vez_en    timestamptz default now(),
  veces_vista       int default 1
);
create unique index on unidad_academica_externa (huella);
alter table fragmento add constraint fragmento_unidad_externa_fk
  foreign key (unidad_externa_id) references unidad_academica_externa(id) on delete cascade;

-- Lo que el aspirante trae en ESTA solicitud (vincula documento → unidad externa + nota)
create table solicitud_unidad (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid not null references solicitud(id) on delete cascade,
  documento_id      uuid references documento(id),
  unidad_externa_id uuid not null references unidad_academica_externa(id),
  nota_original     text,                         -- "4.5 A"
  nota_normalizada  numeric,                      -- en escala 0-5
  aprobada          boolean
);

-- ---------------------------------------------------------------------------
-- Módulo 3: Homologación — equivalencias (esto es la caché y la memoria del sistema)
-- ---------------------------------------------------------------------------
create type veredicto as enum ('homologa', 'parcial', 'no_homologa');

-- Equivalencia entre un conjunto de unidades externas y un conjunto de asignaturas destino (n:m).
create table equivalencia (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  plan_destino_id   uuid not null references plan_de_estudios(id),
  cobertura_ra      numeric,                      -- % resultados de aprendizaje cubiertos
  cobertura_contenidos numeric,
  cobertura_global  numeric,                      -- la que se compara contra umbrales
  veredicto_ia      veredicto,
  confianza_ia      numeric,
  justificacion_ia  text,
  evidencia         jsonb,                        -- pares [{fragmento_externo, fragmento_destino, similitud}]
  veredicto_humano  veredicto,
  revisado_por      uuid references perfil(id),
  revisado_en       timestamptz,
  observaciones_humano text,
  modelo            text,                         -- id del modelo juez
  creado_en         timestamptz default now()
);

create table equivalencia_unidad_externa (
  equivalencia_id   uuid references equivalencia(id) on delete cascade,
  unidad_externa_id uuid references unidad_academica_externa(id),
  primary key (equivalencia_id, unidad_externa_id)
);

create table equivalencia_asignatura (
  equivalencia_id   uuid references equivalencia(id) on delete cascade,
  asignatura_id     uuid references asignatura(id),
  primary key (equivalencia_id, asignatura_id)
);

-- Resultado aplicado a una solicitud concreta (equivalencia + nota + decisión final)
create table homologacion (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid not null references solicitud(id) on delete cascade,
  equivalencia_id   uuid not null references equivalencia(id),
  asignatura_id     uuid not null references asignatura(id),
  nota_asignada     numeric,                      -- p. ej. 3.5
  creditos_reconocidos int,
  semestre          int,
  decision          veredicto,
  decidido_por      uuid references perfil(id),
  decidido_en       timestamptz,
  observaciones     text
);

-- Cola de trabajos (Vercel Hobby: cada paso < 300 s)
create table trabajo (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid references tenant(id) on delete cascade,
  tipo              text not null,                -- extraer_documento | indexar_syllabus | evaluar_solicitud | sync_snies
  payload           jsonb not null default '{}'::jsonb,
  estado            text default 'pendiente',     -- pendiente | en_proceso | hecho | error
  intentos          int default 0,
  error             text,
  creado_en         timestamptz default now(),
  actualizado_en    timestamptz default now()
);
create index on trabajo (estado, creado_en);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
create or replace function tenant_actual() returns uuid
language sql stable security definer as $$
  select tenant_id from perfil where id = auth.uid()
$$;

alter table snies_institucion enable row level security;
alter table snies_programa enable row level security;
create policy "snies lectura autenticados" on snies_institucion for select to authenticated using (true);
create policy "snies lectura autenticados" on snies_programa for select to authenticated using (true);

alter table unidad_academica_externa enable row level security;
create policy "unidades externas lectura autenticados" on unidad_academica_externa for select to authenticated using (true);
create policy "unidades externas insert autenticados" on unidad_academica_externa for insert to authenticated with check (true);

do $$
declare t text;
begin
  foreach t in array array['tenant','perfil','regla_homologacion','programa','plan_de_estudios','asignatura','syllabus','fragmento','solicitud','documento','solicitud_unidad','equivalencia','homologacion','trabajo']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

create policy "tenant propio" on tenant for select to authenticated using (id = tenant_actual());
create policy "perfil propio o del tenant" on perfil for select to authenticated using (id = auth.uid() or tenant_id = tenant_actual());

do $$
declare t text;
begin
  foreach t in array array['regla_homologacion','programa','plan_de_estudios','asignatura','syllabus','solicitud','documento','solicitud_unidad','equivalencia','homologacion','trabajo']
  loop
    execute format('create policy "aislamiento tenant" on %I for all to authenticated using (tenant_id = tenant_actual()) with check (tenant_id = tenant_actual())', t);
  end loop;
end $$;

create policy "fragmentos del tenant o globales" on fragmento for select to authenticated
  using (tenant_id is null or tenant_id = tenant_actual());
create policy "fragmentos insert tenant" on fragmento for insert to authenticated
  with check (tenant_id is null or tenant_id = tenant_actual());

-- Storage bucket para documentos
insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false)
on conflict (id) do nothing;
create policy "documentos por tenant" on storage.objects for all to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = tenant_actual()::text)
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = tenant_actual()::text);
