-- Cada propuesta (equivalencia) pertenece a una solicitud. La memoria entre solicitudes se busca
-- por clave_reutilizacion; esta columna dice qué propuestas mostrar en la pantalla de decisión.
alter table equivalencia add column if not exists solicitud_id uuid references solicitud(id) on delete cascade;
alter table equivalencia add column if not exists solicitud_unidad_id uuid references solicitud_unidad(id) on delete cascade;
alter table equivalencia add column if not exists origen_propuesta text not null default 'ia'
  check (origen_propuesta in ('ia', 'memoria'));
create index if not exists equivalencia_solicitud_idx on equivalencia (solicitud_id);

-- Una homologación por solicitud, asignatura destino y ronda (permite re-decidir tras apelación).
create unique index if not exists homologacion_unica_idx on homologacion (solicitud_id, asignatura_id, ronda);

-- Una unidad externa por solicitud una sola vez.
create unique index if not exists solicitud_unidad_unica_idx on solicitud_unidad (solicitud_id, unidad_externa_id);

-- La cola se consulta por estado y por solicitud.
create index if not exists trabajo_solicitud_idx on trabajo ((payload->>'solicitud_id'), estado);

-- Las tablas puente de equivalencia no tenían RLS: cualquier usuario autenticado podía leerlas.
-- Ahora solo se ven las de equivalencias del propio tenant (el procesador escribe con service role).
alter table equivalencia_unidad_externa enable row level security;
alter table equivalencia_asignatura enable row level security;
create policy "por tenant de la equivalencia" on equivalencia_unidad_externa for select to authenticated
  using (exists (select 1 from equivalencia e where e.id = equivalencia_id and e.tenant_id = tenant_actual()));
create policy "por tenant de la equivalencia" on equivalencia_asignatura for select to authenticated
  using (exists (select 1 from equivalencia e where e.id = equivalencia_id and e.tenant_id = tenant_actual()));

insert into supabase_migrations.schema_migrations (version, name)
values ('20261126010000', 'equivalencia_por_solicitud')
on conflict (version) do nothing;
