-- ============================================================================
-- Dlay Agenda · The business's appointments in its own Google Calendar
--
-- A business can connect its Google account and get a «Dlay · Turnos»
-- calendar there, with every appointment: new ones show up, moved ones move,
-- cancelled ones go away. One way only, Dlay → Google: nothing is read from
-- Google.
--
-- How it works:
--   - google_calendar: one row per business that connected. The Google
--     refresh token is stored encrypted by the app (AES-GCM with a key that
--     lives outside the database), and nobody but the system reads the table.
--   - google_calendar_sync: a queue of appointments whose event has to be
--     written. A trigger adds an appointment whenever it changes, and the
--     same dispatcher that sends reminders drains it every minute (and right
--     away, woken by the queue), so it costs no extra scheduled job.
--   - The event id in Google is derived from the appointment id, so creating
--     twice updates instead of duplicating, and no mapping table is needed.
--
-- Additive only: two tables, a few functions and triggers.
-- ============================================================================

create table public.google_calendar (
  tenant_id     uuid primary key references public.tenants (id) on delete cascade,
  google_email  text,
  calendar_id   text,
  -- Encrypted by the app; never readable through the API.
  refresh_token text not null,
  status        text not null default 'active' check (status in ('active', 'error')),
  error_message text,
  connected_by  uuid references public.profiles (id) on delete set null,
  connected_at  timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.google_calendar is
  'Google Calendar connection of each business. Read and written only by the system.';

alter table public.google_calendar enable row level security;
alter table public.google_calendar force row level security;
revoke all on public.google_calendar from public, anon, authenticated;

create table public.google_calendar_sync (
  appointment_id uuid primary key references public.appointments (id) on delete cascade,
  tenant_id      uuid not null references public.tenants (id) on delete cascade,
  queued_at      timestamptz not null default now(),
  -- While a dispatcher run holds it, so two runs never write the same event.
  claimed_until  timestamptz,
  -- When that run took it: a change queued after this must be written again.
  claimed_at     timestamptz,
  attempts       integer not null default 0,
  last_error     text,
  next_try_at    timestamptz not null default now()
);

create index google_calendar_sync_due_idx on public.google_calendar_sync (next_try_at);

comment on table public.google_calendar_sync is
  'Appointments whose Google Calendar event must be written. Drained by the dispatcher.';

alter table public.google_calendar_sync enable row level security;
alter table public.google_calendar_sync force row level security;
revoke all on public.google_calendar_sync from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Queue an appointment when it changes (only for connected businesses)
-- ---------------------------------------------------------------------------
create or replace function app.encolar_google(p_appointment uuid, p_tenant uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.google_calendar_sync (appointment_id, tenant_id)
  select p_appointment, p_tenant
  where exists (
    select 1 from public.google_calendar g
    where g.tenant_id = p_tenant and g.status = 'active'
  )
  on conflict (appointment_id) do update
    set queued_at = now(), next_try_at = now(), attempts = 0, last_error = null;
$$;

revoke all on function app.encolar_google(uuid, uuid) from public, anon, authenticated;

create or replace function app.google_turno_cambio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.encolar_google(new.id, new.tenant_id);
  return null;
end;
$$;

revoke all on function app.google_turno_cambio() from public, anon, authenticated;

create trigger appointments_google_sync
  after insert or update of starts_at, ends_at, status, client_id, notes
  on public.appointments
  for each row execute function app.google_turno_cambio();

-- The services are saved right after the appointment: the event's title
-- names them, so it is written again when they change.
create or replace function app.google_servicios_cambio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  r := coalesce(new, old);
  perform app.encolar_google(r.appointment_id, r.tenant_id);
  return null;
end;
$$;

revoke all on function app.google_servicios_cambio() from public, anon, authenticated;

create trigger appointment_services_google_sync
  after insert or update or delete on public.appointment_services
  for each row execute function app.google_servicios_cambio();

-- A renamed client renames their upcoming events.
create or replace function app.google_cliente_cambio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.first_name is distinct from old.first_name
     or new.last_name is distinct from old.last_name then
    perform app.encolar_google(a.id, a.tenant_id)
    from public.appointments a
    where a.client_id = new.id and a.starts_at > now();
  end if;
  return null;
end;
$$;

revoke all on function app.google_cliente_cambio() from public, anon, authenticated;

create trigger clients_google_sync
  after update of first_name, last_name on public.clients
  for each row execute function app.google_cliente_cambio();

-- Wake the dispatcher once per statement, so the event shows up in seconds
-- and not at the next minute.
create or replace function app.google_despertar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.trigger_dispatch();
  return null;
end;
$$;

revoke all on function app.google_despertar() from public, anon, authenticated;

create trigger google_calendar_sync_wake
  after insert or update of queued_at on public.google_calendar_sync
  for each statement execute function app.google_despertar();

-- ---------------------------------------------------------------------------
-- For the dispatcher (service role only)
-- ---------------------------------------------------------------------------

-- Takes up to p_limit due appointments with what the event needs.
create or replace function public.rpc_google_tomar(p_limit integer default 20)
returns table (
  appointment_id uuid,
  tenant_id      uuid,
  calendar_id    text,
  refresh_token  text,
  time_zone      text,
  starts_at      timestamptz,
  ends_at        timestamptz,
  status         text,
  notes          text,
  cliente        text,
  telefono       text,
  servicios      text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with tomados as (
    update public.google_calendar_sync q
       set claimed_until = now() + interval '2 minutes',
           claimed_at = now(),
           attempts = q.attempts + 1
     where q.appointment_id in (
       select s.appointment_id
       from public.google_calendar_sync s
       join public.google_calendar g on g.tenant_id = s.tenant_id and g.status = 'active'
       where s.next_try_at <= now()
         and (s.claimed_until is null or s.claimed_until < now())
       order by s.next_try_at
       limit p_limit
       for update of s skip locked
     )
    returning q.appointment_id, q.tenant_id
  )
  select t.appointment_id, t.tenant_id, g.calendar_id, g.refresh_token, tn.timezone,
         a.starts_at, a.ends_at, a.status::text, a.notes,
         btrim(c.first_name || ' ' || coalesce(c.last_name, '')), c.phone_e164,
         (select string_agg(sv.name, ' + ' order by aps.position)
            from public.appointment_services aps
            join public.services sv on sv.id = aps.service_id
           where aps.appointment_id = a.id)
  from tomados t
  join public.google_calendar g on g.tenant_id = t.tenant_id
  join public.tenants tn on tn.id = t.tenant_id
  join public.appointments a on a.id = t.appointment_id
  join public.clients c on c.id = a.client_id;
end;
$$;

revoke all on function public.rpc_google_tomar(integer) from public, anon, authenticated;
grant execute on function public.rpc_google_tomar(integer) to service_role;

-- The outcome of one appointment: done, retry later, or the connection broke.
create or replace function public.rpc_google_resultado(
  p_appointment uuid,
  p_ok          boolean,
  p_error       text default null,
  p_desconectar boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant uuid;
  v_intentos integer;
begin
  select tenant_id, attempts into v_tenant, v_intentos
  from public.google_calendar_sync where appointment_id = p_appointment;
  if v_tenant is null then return; end if;

  if p_ok then
    -- Done, unless it changed again while this run was writing it: then it
    -- stays queued and the next run writes the newer version.
    delete from public.google_calendar_sync
     where appointment_id = p_appointment
       and queued_at <= claimed_at;
    update public.google_calendar_sync
       set claimed_until = null, attempts = 0, last_error = null
     where appointment_id = p_appointment;
    return;
  end if;

  if p_desconectar then
    -- Google said the access is gone (revoked, password change): stop and
    -- tell the team, instead of retrying forever.
    update public.google_calendar
       set status = 'error',
           error_message = coalesce(p_error, 'Google rechazó la conexión.'),
           updated_at = now()
     where tenant_id = v_tenant and status = 'active';
    if found then
      perform app.notify_team(
        v_tenant, 'google_caido',
        'Se desconectó Google Calendar',
        'Los turnos nuevos no están llegando a tu Google Calendar. Entrá a '
          || 'Ajustes → Google Calendar y conectalo de nuevo.',
        '/configuracion/google-calendar'
      );
    end if;
  end if;

  update public.google_calendar_sync
     set claimed_until = null,
         last_error = p_error,
         -- 1, 2, 4… minutes, up to an hour.
         next_try_at = now() + least(interval '1 hour', interval '1 minute' * power(2, greatest(v_intentos - 1, 0)))
   where appointment_id = p_appointment;
end;
$$;

revoke all on function public.rpc_google_resultado(uuid, boolean, text, boolean) from public, anon, authenticated;
grant execute on function public.rpc_google_resultado(uuid, boolean, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- For the app (service role: the callback and the disconnect)
-- ---------------------------------------------------------------------------

-- Saves the connection and queues every upcoming appointment, so the calendar
-- starts full and not only with what changes from now on.
create or replace function public.rpc_google_conectar(
  p_tenant        uuid,
  p_email         text,
  p_calendar_id   text,
  p_refresh_token text,
  p_por           uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  insert into public.google_calendar
    (tenant_id, google_email, calendar_id, refresh_token, status, error_message, connected_by, connected_at, updated_at)
  values
    (p_tenant, p_email, p_calendar_id, p_refresh_token, 'active', null, p_por, now(), now())
  on conflict (tenant_id) do update
    set google_email = excluded.google_email,
        calendar_id = excluded.calendar_id,
        refresh_token = excluded.refresh_token,
        status = 'active',
        error_message = null,
        connected_by = excluded.connected_by,
        connected_at = now(),
        updated_at = now();

  insert into public.google_calendar_sync (appointment_id, tenant_id)
  select a.id, a.tenant_id
  from public.appointments a
  where a.tenant_id = p_tenant
    and a.starts_at > now() - interval '1 day'
    and a.status <> 'cancelled'
  on conflict (appointment_id) do update
    set queued_at = now(), next_try_at = now(), attempts = 0, last_error = null;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.rpc_google_conectar(uuid, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.rpc_google_conectar(uuid, text, text, text, uuid) to service_role;

-- What the settings screen shows. Owner or admin only; never the token.
create or replace function public.google_calendar_estado(p_tenant uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not (select app.has_role(p_tenant, 'owner', 'admin')) then null
    else (
      select jsonb_build_object(
        'email', g.google_email,
        'estado', g.status,
        'error', g.error_message,
        'desde', g.connected_at,
        'pendientes', (select count(*) from public.google_calendar_sync s where s.tenant_id = p_tenant)
      )
      from public.google_calendar g
      where g.tenant_id = p_tenant
    )
  end;
$$;

revoke all on function public.google_calendar_estado(uuid) from public, anon;
grant execute on function public.google_calendar_estado(uuid) to authenticated;
