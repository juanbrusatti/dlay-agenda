-- ============================================================================
-- Dlay Agenda · Reminders wait for WhatsApp to come back
--
-- On 2026-12-09 a business's WhatsApp got unlinked at 14:21 and was linked
-- again at 22:25. Every reminder due in between was tried three times in
-- about an hour and then marked failed for good: 25 reminders lost, although
-- the line was back the same night.
--
-- Now, when the dispatcher says the business's WhatsApp isn't connected
-- (`p_esperar`), the reminder doesn't spend its attempts: it goes back to
-- the queue every 10 minutes and leaves as soon as the line is back. It
-- stops waiting when it no longer makes sense:
--   - the appointment is less than an hour away (too late to remind), or
--   - a later reminder of the same appointment is already due (that one
--     goes instead, so the client doesn't get two at once).
--
-- Real errors (no phone on file, number without WhatsApp) keep failing at
-- once, and other transient errors keep their three attempts.
--
-- Replaces app.finish_job and its wrapper with one more argument (default
-- false), so the current dispatcher keeps working until it is redeployed.
-- ============================================================================

drop function if exists public.rpc_finish_job(uuid, boolean, text, text, text, text, boolean, boolean);
drop function if exists app.finish_job(uuid, boolean, text, text, text, text, boolean, boolean);

create or replace function app.finish_job(
  p_id          uuid,
  p_ok          boolean,
  p_subject     text default null,
  p_body        text default null,
  p_provider_id text default null,
  p_error       text default null,
  p_was_test    boolean default false,
  p_permanent   boolean default false,
  p_esperar     boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
  v_turno    uuid;
  v_inicio   timestamptz;
  v_offset   integer;
  v_creado   timestamptz;
begin
  select j.attempts, j.appointment_id, a.starts_at, r.offset_minutes, j.created_at
    into v_attempts, v_turno, v_inicio, v_offset, v_creado
  from public.message_jobs j
  left join public.appointments a on a.id = j.appointment_id
  left join public.reminder_rules r on r.id = j.rule_id
  where j.id = p_id;

  if p_ok then
    update public.message_jobs
    set status = 'sent',
        sent_at = now(),
        rendered_subject = p_subject,
        rendered_body = p_body,
        provider_message_id = p_provider_id,
        was_test = p_was_test,
        last_error = null
    where id = p_id;

  elsif p_permanent then
    -- Falta un dato o una configuración: insistir no cambia nada.
    update public.message_jobs
    set status = 'failed', last_error = p_error, was_test = p_was_test
    where id = p_id;

  elsif p_esperar then
    if (v_inicio is not null and v_inicio - interval '1 hour' <= now())
       or (v_inicio is null and v_creado < now() - interval '2 days') then
      -- Too late to be useful.
      update public.message_jobs
      set status = 'failed',
          last_error = coalesce(p_error, 'WhatsApp desconectado.')
            || ' No salió porque el WhatsApp siguió desconectado hasta el turno.'
      where id = p_id;

    elsif v_turno is not null and exists (
      select 1
      from public.message_jobs o
      join public.reminder_rules ro on ro.id = o.rule_id
      where o.appointment_id = v_turno
        and o.id <> p_id
        and o.status in ('pending', 'sending')
        and o.scheduled_for <= now()
        and ro.offset_minutes > coalesce(v_offset, -2147483648)
    ) then
      -- A later reminder of the same appointment is due: that one goes.
      update public.message_jobs
      set status = 'skipped',
          last_error = p_error,
          skip_reason = 'Salió el aviso siguiente en su lugar (el WhatsApp estuvo desconectado).'
      where id = p_id;

    else
      -- Wait for the line, without spending an attempt.
      update public.message_jobs
      set status = 'pending',
          last_error = p_error,
          attempts = greatest(coalesce(v_attempts, 1) - 1, 0),
          scheduled_for = now() + interval '10 minutes'
      where id = p_id;
    end if;

  elsif coalesce(v_attempts, 0) >= 3 then
    -- Tres intentos alcanzan. Insistir más sobre algo que no se arregla solo
    -- es justo lo que degrada la reputación de la cuenta.
    update public.message_jobs
    set status = 'failed', last_error = p_error
    where id = p_id;

  else
    -- Transitorio: vuelve a la cola con una espera creciente.
    update public.message_jobs
    set status = 'pending',
        last_error = p_error,
        scheduled_for = now() + make_interval(mins => power(4, coalesce(v_attempts, 1))::integer)
    where id = p_id;
  end if;
end;
$$;

revoke all on function app.finish_job(uuid, boolean, text, text, text, text, boolean, boolean, boolean)
  from public, anon, authenticated;

create or replace function public.rpc_finish_job(
  p_id          uuid,
  p_ok          boolean,
  p_subject     text default null,
  p_body        text default null,
  p_provider_id text default null,
  p_error       text default null,
  p_was_test    boolean default false,
  p_permanent   boolean default false,
  p_esperar     boolean default false
)
returns void
language sql
security definer
set search_path = ''
as $$
  select app.finish_job(
    p_id, p_ok, p_subject, p_body, p_provider_id, p_error, p_was_test, p_permanent, p_esperar
  );
$$;

revoke all on function public.rpc_finish_job(uuid, boolean, text, text, text, text, boolean, boolean, boolean)
  from public, anon, authenticated;
grant execute on function public.rpc_finish_job(uuid, boolean, text, text, text, text, boolean, boolean, boolean)
  to service_role;
