-- MVP según el brief del 18 nov 2026 (Felipe / Néstor).
-- Cubre: checklist de documentos con bloqueantes (M6), escalas de notas por IES de origen (M4),
-- resultado al estudiante + aceptación / apelación con trazabilidad (M7, M8),
-- exportación a archivo plano (M3), memoria de decisiones (A1) y costo por homologación (A2).

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
-- Ciclo de cierre: el resultado se envía al estudiante, que acepta o apela.
--   en_revision → aprobada (resultado generado) → resultado_enviado → aceptada → cerrada (exportada al ERP)
--                                                                   ↘ apelada → en_revision
alter type estado_solicitud add value if not exists 'resultado_enviado' after 'aprobada';
alter type estado_solicitud add value if not exists 'aceptada' after 'resultado_enviado';
alter type estado_solicitud add value if not exists 'apelada' after 'aceptada';

alter type tipo_documento add value if not exists 'certificado_conducta';
alter type tipo_documento add value if not exists 'documento_identidad';

-- ---------------------------------------------------------------------------
-- M6 · Checklist de documentos, configurable por IES (y opcionalmente por programa)
-- ---------------------------------------------------------------------------
create table requisito_documento (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  programa_id       uuid references programa(id) on delete cascade,   -- null = todos los programas del tenant
  tipo_solicitud    tipo_homologacion not null,
  tipo_documento    tipo_documento not null,
  nombre            text not null,                -- "Certificado de buena conducta"
  descripcion       text,                         -- qué es, en lenguaje del funcionario
  obligatorio       boolean not null default true,  -- si falta se marca la solicitud como incompleta
  bloqueante        boolean not null default false, -- si falta, la solicitud no puede pasar a análisis
  orden             int not null default 0,
  creado_en         timestamptz default now(),
  constraint bloqueante_implica_obligatorio check (not bloqueante or obligatorio)
);
create index on requisito_documento (tenant_id, tipo_solicitud);

-- ---------------------------------------------------------------------------
-- M4 · Conversión de escala de notas por institución de origen
-- ---------------------------------------------------------------------------
-- reglas (jsonb):
--   tipo 'rangos' → [{"desde": 1, "hasta": 2, "nota": 1}, …, {"desde": 9, "hasta": 10, "nota": 5}]
--   tipo 'letras' → [{"valor": "A", "nota": 3.5}, {"valor": "D", "nota": 0}]
create table escala_nota (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  institucion_origen_codigo text references snies_institucion(codigo),
  institucion_origen_nombre text not null,
  tipo              text not null check (tipo in ('rangos', 'letras')),
  reglas            jsonb not null,
  creado_en         timestamptz default now(),
  actualizado_en    timestamptz default now()
);
create index on escala_nota (tenant_id, institucion_origen_codigo);
comment on column regla_homologacion.escala_notas is 'Obsoleto desde 2026-11-26: usar la tabla escala_nota.';

-- ---------------------------------------------------------------------------
-- M7 · Resultado al estudiante y su respuesta (acepta o apela)
-- ---------------------------------------------------------------------------
-- El estudiante responde por un enlace con token (no tiene cuenta). Solo se guarda el hash del token.
-- La ruta pública valida el token en el servidor; RLS sigue aislando por tenant para el personal.
create table respuesta_estudiante (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid not null references solicitud(id) on delete cascade,
  ronda             int not null default 1,       -- 1 = primer resultado; 2+ = resultado tras apelación
  token_hash        text not null unique,
  resultado_path    text,                         -- PDF del resultado en Storage
  enviado_en        timestamptz default now(),
  expira_en         timestamptz not null,
  respuesta         text check (respuesta in ('acepta', 'apela')),
  motivo            text,                         -- obligatorio si apela
  homologaciones_apeladas uuid[] default '{}',    -- ids de homologacion que el estudiante pide revisar
  firmado_path      text,                         -- PDF firmado subido por el estudiante (alternativa)
  respondido_en     timestamptz,
  unique (solicitud_id, ronda)
);

-- ---------------------------------------------------------------------------
-- M8 · Trazabilidad: cada cambio de estado o de decisión deja un evento
-- ---------------------------------------------------------------------------
create table evento_solicitud (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid not null references solicitud(id) on delete cascade,
  tipo              text not null,                -- estado | decision | respuesta_estudiante | exportacion
  estado_anterior   estado_solicitud,
  estado_nuevo      estado_solicitud,
  detalle           jsonb not null default '{}'::jsonb,  -- p. ej. {"homologacion_id", "antes", "despues"}
  actor_id          uuid references perfil(id),   -- null = el estudiante o el sistema
  creado_en         timestamptz default now()
);
create index on evento_solicitud (solicitud_id, creado_en);

alter table homologacion add column if not exists ronda int not null default 1;

-- ---------------------------------------------------------------------------
-- M3 · Exportación a archivo plano para cargar al ERP del cliente
-- ---------------------------------------------------------------------------
-- columnas (jsonb): [{"campo": "codigo_asignatura", "encabezado": "COD_MATERIA"}, …]
create table plantilla_exportacion (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  nombre            text not null,
  separador         text not null default ',' check (separador in (',', ';', '|', E'\t')),
  columnas          jsonb not null,
  por_defecto       boolean not null default false,
  creado_en         timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- A1 · Memoria de decisiones: clave para reutilizar una equivalencia ya decidida
-- ---------------------------------------------------------------------------
-- clave = hash(institución de origen + huellas de las unidades externas + códigos destino), ver
-- modules/homologacion/memoria.ts. Si existe con veredicto_humano, se sugiere sin llamar al juez.
alter table equivalencia add column if not exists clave_reutilizacion text;
create index if not exists equivalencia_clave_idx on equivalencia (tenant_id, clave_reutilizacion);

-- ---------------------------------------------------------------------------
-- A2 · Costo por homologación: una fila por llamada a un modelo
-- ---------------------------------------------------------------------------
create table consumo_ia (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenant(id) on delete cascade,
  solicitud_id      uuid references solicitud(id) on delete set null,
  trabajo_id        uuid references trabajo(id) on delete set null,
  paso              text not null,                -- extraer_notas | extraer_contenido | juez | apelacion | validacion | embeddings
  modelo            text not null,
  tokens_entrada    int not null default 0,
  tokens_salida     int not null default 0,
  tokens_cache_lectura int not null default 0,
  lote              boolean not null default false,  -- Batch API: 50 % del precio
  costo_usd         numeric(12, 6) not null,
  creado_en         timestamptz default now()
);
create index on consumo_ia (tenant_id, solicitud_id);

create view costo_por_solicitud with (security_invoker = true) as
  select tenant_id, solicitud_id,
         count(*) as llamadas,
         sum(tokens_entrada) as tokens_entrada,
         sum(tokens_salida) as tokens_salida,
         sum(costo_usd) as costo_usd
  from consumo_ia
  where solicitud_id is not null
  group by tenant_id, solicitud_id;

-- ---------------------------------------------------------------------------
-- RLS para las tablas nuevas
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['requisito_documento','escala_nota','respuesta_estudiante','evento_solicitud','plantilla_exportacion','consumo_ia']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "aislamiento tenant" on %I for all to authenticated using (tenant_id = tenant_actual()) with check (tenant_id = tenant_actual())', t);
  end loop;
end $$;
