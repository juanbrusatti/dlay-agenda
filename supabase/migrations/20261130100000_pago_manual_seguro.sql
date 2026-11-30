-- ============================================================================
-- Dlay Agenda · Safer manual payments in the platform panel
--
-- Mercado Pago payments register themselves. A manual payment loaded on top
-- of one adds a second month by mistake (it happened on 2026-11-30). Two
-- changes, both only for the platform panel:
--
--   1. The panel's list now says where the last payment came from and what it
--      covered, so the form can warn before a duplicate is loaded.
--   2. A manual payment loaded by mistake can be undone: only the latest
--      payment of the account, only if it was manual. The covered date goes
--      back to what the other payments cover (or the end of the trial).
--
-- Additive only: one function replaced with a richer answer, one new function.
-- ============================================================================

create or replace function public.platform_suscripciones()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.is_platform_admin() then
    return null;
  end if;

  return coalesce((
    select jsonb_agg(
      app.estado_suscripcion(t.id) || jsonb_build_object(
        'tenant_id', t.id,
        'nombre', t.name,
        'creado', t.created_at,
        'ultimo_pago', (
          select jsonb_build_object(
                   'id', sp.id,
                   'fecha', sp.created_at,
                   'pagado_cents', sp.paid_cents,
                   'origen', sp.source,
                   'nota', sp.note,
                   'cubre_desde', sp.covers_from,
                   'cubre_hasta', sp.covers_until)
          from public.subscription_payments sp
          where sp.tenant_id = t.id
          order by sp.created_at desc limit 1
        )
      ) order by bs.paid_until
    )
    from public.tenants t
    join public.billing_settings bs on bs.tenant_id = t.id
    where bs.plan = 'suscripcion'
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.platform_suscripciones() from public, anon;
grant execute on function public.platform_suscripciones() to authenticated;

-- ---------------------------------------------------------------------------
-- Undo a manual payment loaded by mistake
-- ---------------------------------------------------------------------------
create or replace function public.platform_deshacer_pago(p_pago uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pago  public.subscription_payments;
  v_hasta timestamptz;
begin
  if not app.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'No autorizado.');
  end if;

  select * into v_pago
  from public.subscription_payments
  where id = p_pago;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Ese pago ya no existe.');
  end if;

  -- Same lock order as registering a payment, so the two never cross.
  perform 1 from public.billing_settings
  where tenant_id = v_pago.tenant_id
  for update;

  if v_pago.source <> 'manual' then
    return jsonb_build_object('ok', false,
      'error', 'Los pagos de Mercado Pago no se deshacen desde acá.');
  end if;

  -- Only the latest: undoing one in the middle would leave the later ones
  -- covering dates that no longer follow on.
  if exists (
    select 1 from public.subscription_payments
    where tenant_id = v_pago.tenant_id
      and id <> v_pago.id
      and created_at > v_pago.created_at
  ) then
    return jsonb_build_object('ok', false,
      'error', 'Solo se puede deshacer el último pago de la cuenta.');
  end if;

  delete from public.subscription_payments where id = v_pago.id;

  select coalesce(
           (select max(covers_until) from public.subscription_payments
             where tenant_id = v_pago.tenant_id),
           bs.trial_ends_at)
    into v_hasta
  from public.billing_settings bs
  where bs.tenant_id = v_pago.tenant_id;

  update public.billing_settings
     set paid_until = v_hasta,
         updated_at = now()
   where tenant_id = v_pago.tenant_id;

  -- If it falls behind with the payment gone, it is suspended now, as the
  -- hourly job would do.
  perform app.aplicar_suspension(v_pago.tenant_id);

  return jsonb_build_object('ok', true, 'cubre_hasta', v_hasta);
end;
$$;

revoke all on function public.platform_deshacer_pago(uuid) from public, anon;
grant execute on function public.platform_deshacer_pago(uuid) to authenticated;
