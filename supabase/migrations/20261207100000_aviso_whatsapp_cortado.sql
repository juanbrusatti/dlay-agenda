-- ============================================================================
-- Dlay Agenda · Notify when a linked WhatsApp is cut off, and when it's back
--
-- On 2026-12-05 a business's linked number dropped and the WhatsApp server
-- didn't bring it back until two days later. All that time the panel said
-- «Conectado» and nobody heard about it.
--
-- The server now keeps retrying, and after a few minutes cut off it writes a
-- message on the session while leaving its status as «connected» (the
-- dispatcher picks the channel from that status; flipping it would send the
-- reminders down a channel the business doesn't have). This turns that
-- message into a notification for the team, and another one when it's back.
--
-- The existing alert for a real unlink (status leaves «connected») is not
-- touched. Additive only: one function and one trigger.
-- ============================================================================

create or replace function app.alert_on_baileys_cut()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'connected' or old.status <> 'connected' then
    return null;
  end if;

  if old.error_message is null and new.error_message is not null then
    perform app.notify_team(
      new.tenant_id, 'whatsapp_cortado',
      'Se cortó tu WhatsApp',
      'Lo estamos reconectando solo. Si en un rato sigue así, entrá a '
        || 'Ajustes → WhatsApp.',
      '/configuracion/whatsapp'
    );
  elsif old.error_message is not null and new.error_message is null then
    perform app.notify_team(
      new.tenant_id, 'whatsapp_volvio',
      'Volvió tu WhatsApp',
      'Ya está conectado otra vez: los recordatorios siguen saliendo.',
      '/configuracion/whatsapp'
    );
  end if;

  return null;
end;
$$;

revoke all on function app.alert_on_baileys_cut() from public, anon, authenticated;

create trigger baileys_sessions_alert_cut
  after update of error_message on public.baileys_sessions
  for each row execute function app.alert_on_baileys_cut();
