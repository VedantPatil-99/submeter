begin;

create function public.publish_report(
  p_key uuid, p_fingerprint text, p_snapshot jsonb, p_cta text
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_report public.reports%rowtype;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'report publication requires read committed';
  end if;
  insert into public.reports (idempotency_key, fingerprint, created_at, expires_at, snapshot, cta)
    values (p_key, p_fingerprint, v_now, v_now + interval '2160 hours', p_snapshot, p_cta)
    on conflict (idempotency_key) do nothing returning * into v_report;
  if not found then
    select * into v_report from public.reports where idempotency_key = p_key;
    if not found or v_report.expires_at <= clock_timestamp() then
      return jsonb_build_object('status', 'missing');
    end if;
    if v_report.fingerprint <> p_fingerprint then
      return jsonb_build_object('status', 'conflict');
    end if;
    return jsonb_build_object('status', 'replayed', 'id', v_report.id, 'expiresAt', v_report.expires_at);
  end if;
  insert into public.events (utc_day, event)
    values ((v_now at time zone 'UTC')::date, 'report_published')
    on conflict (utc_day, event) do update set total = public.events.total + 1;
  return jsonb_build_object('status', 'created', 'id', v_report.id, 'expiresAt', v_report.expires_at);
end;
$$;

create function public.read_report(p_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', id, 'createdAt', created_at, 'expiresAt', expires_at, 'snapshot', snapshot)
    from public.reports where id = p_id and expires_at > statement_timestamp();
$$;

create function public.submit_lead(
  p_key uuid, p_fingerprint text, p_intent text, p_email text,
  p_report_id uuid, p_company text, p_role text, p_spend_band text,
  p_recipient text, p_provider text
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_now timestamptz;
  v_lead public.leads%rowtype;
  v_cta text;
  v_attempt public.email_attempts%rowtype;
  v_daily_count integer;
  v_recipient_count integer;
  v_retry timestamptz;
  v_daily_retry timestamptz;
  v_recipient_retry timestamptz;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'lead admission requires read committed';
  end if;
  -- One lock makes the global, recipient and report email limits atomic together.
  perform pg_advisory_xact_lock(71893, 2);
  v_now := clock_timestamp();
  select * into v_lead from public.leads where idempotency_key = p_key;
  if found and v_lead.fingerprint <> p_fingerprint then
    return jsonb_build_object('status', 'conflict');
  end if;
  if p_report_id is not null then
    select cta into v_cta from public.reports where id = p_report_id and expires_at > v_now;
    if not found then return jsonb_build_object('status', 'missing'); end if;
  end if;
  if p_intent in ('report_email', 'meterline_call') and p_report_id is null then
    return jsonb_build_object('status', 'missing');
  end if;
  if p_intent = 'meterline_call' and v_cta <> 'meterline-call' then
    return jsonb_build_object('status', 'ineligible');
  end if;
  if v_lead.id is not null then
    select * into v_attempt from public.email_attempts where lead_id = v_lead.id;
    return jsonb_build_object('status', case
      when found then v_attempt.status
      when p_intent = 'report_email' then 'off'
      else 'saved' end);
  end if;

  if p_intent = 'report_email' and p_provider is not null then
    if exists (select 1 from public.email_attempts
      where report_id = p_report_id and recipient_digest = p_recipient
      and status in ('pending', 'uncertain')) then
      return jsonb_build_object('status', 'pending');
    end if;
    select max(created_at) + interval '15 minutes' into v_retry
      from public.email_attempts
      where report_id = p_report_id and recipient_digest = p_recipient and status = 'accepted'
        and created_at > v_now - interval '15 minutes';
    select count(*), min(created_at) + interval '24 hours',
      count(*) filter (where recipient_digest = p_recipient),
      min(created_at) filter (where recipient_digest = p_recipient) + interval '24 hours'
      into v_daily_count, v_daily_retry, v_recipient_count, v_recipient_retry
      from public.email_attempts where created_at > v_now - interval '24 hours';
    v_retry := greatest(v_retry,
      case when v_daily_count >= 40 then v_daily_retry end,
      case when v_recipient_count >= 3 then v_recipient_retry end);
    if v_retry is not null then
      return jsonb_build_object('status', 'limited', 'retryAfter',
        greatest(1, ceil(extract(epoch from v_retry - v_now)))::integer);
    end if;
  end if;

  insert into public.leads (idempotency_key, fingerprint, intent, email, report_id,
    company, role, spend_band, consented_at)
    values (p_key, p_fingerprint, p_intent, p_email, p_report_id,
      p_company, p_role, p_spend_band, v_now) returning * into v_lead;
  if p_intent = 'meterline_call' then
    insert into public.events (utc_day, event)
      values ((v_now at time zone 'UTC')::date, 'call_requested')
      on conflict (utc_day, event) do update set total = public.events.total + 1;
  end if;
  if p_intent <> 'report_email' then return jsonb_build_object('status', 'saved'); end if;
  if p_provider is null then return jsonb_build_object('status', 'off'); end if;
  insert into public.email_attempts (lead_id, report_id, recipient_digest, provider, created_at)
    values (v_lead.id, p_report_id, p_recipient, p_provider, v_now)
    returning * into v_attempt;
  return jsonb_build_object('status', 'dispatch', 'attemptId', v_attempt.id);
end;
$$;

create function public.finish_email(p_attempt_id uuid, p_status text, p_message_id text)
returns boolean language plpgsql set search_path = '' as $$
begin
  if p_status not in ('accepted', 'failed', 'uncertain') then
    raise exception 'unknown email status';
  end if;
  update public.email_attempts set status = p_status, provider_message_id = p_message_id,
    resolved_at = clock_timestamp() where id = p_attempt_id and status = 'pending';
  if found then return true; end if;
  return exists (select 1 from public.email_attempts where id = p_attempt_id and status = p_status
    and provider_message_id is not distinct from p_message_id);
end;
$$;

revoke all on function public.publish_report(uuid, text, jsonb, text), public.read_report(uuid),
  public.submit_lead(uuid, text, text, text, uuid, text, text, text, text, text),
  public.finish_email(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.publish_report(uuid, text, jsonb, text), public.read_report(uuid),
  public.submit_lead(uuid, text, text, text, uuid, text, text, text, text, text),
  public.finish_email(uuid, text, text) to service_role;

create schema submeter_private;
revoke all on schema submeter_private from public, anon, authenticated, service_role;

create function submeter_private.expire_backend_data()
returns void language sql set search_path = '' as $$
  delete from public.email_attempts where created_at <= statement_timestamp() - interval '720 hours';
  delete from public.leads where consented_at <= statement_timestamp() - interval '4320 hours';
  delete from public.reports where expires_at <= statement_timestamp();
  delete from public.rate_limits where admitted_at <= statement_timestamp() - interval '24 hours';
  delete from public.budget_ledger where settled_at <= statement_timestamp() - interval '720 hours';
$$;
revoke all on function submeter_private.expire_backend_data() from public, anon, authenticated, service_role;

-- Supabase Cron may be enabled before or after this migration.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('submeter-expiry', '20 3 * * *',
      'select submeter_private.expire_backend_data()');
  end if;
end;
$$;

commit;
