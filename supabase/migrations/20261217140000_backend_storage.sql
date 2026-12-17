begin;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null,
  expires_at timestamptz not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  cta text not null check (cta in ('price-drop', 'save-share', 'meterline-call')),
  check (expires_at = created_at + interval '2160 hours')
);
create index reports_expiry_idx on public.reports (expires_at);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  intent text not null check (intent in ('report_email', 'price_drop_waitlist', 'meterline_call')),
  email text not null check (length(email) between 3 and 254),
  company text check (length(company) <= 80),
  role text check (length(role) <= 80),
  spend_band text check (length(spend_band) <= 40),
  report_id uuid references public.reports on delete set null,
  consented_at timestamptz not null
);
create index leads_report_idx on public.leads (report_id);
create index leads_consent_idx on public.leads (consented_at);

create table public.email_attempts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads on delete cascade,
  report_id uuid references public.reports on delete set null,
  recipient_digest text not null check (recipient_digest ~ '^[a-f0-9]{64}$'),
  provider text not null check (provider in ('ses', 'brevo')),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'failed', 'uncertain')),
  provider_message_id text check (length(provider_message_id) between 1 and 255),
  created_at timestamptz not null,
  resolved_at timestamptz,
  check ((status = 'pending') = (resolved_at is null)),
  check ((status = 'accepted') = (provider_message_id is not null))
);
create index email_attempts_recipient_idx on public.email_attempts (recipient_digest, created_at);
create index email_attempts_report_idx on public.email_attempts (report_id, recipient_digest, created_at);
create index email_attempts_created_idx on public.email_attempts (created_at);

create table public.rate_limits (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('intake', 'publish', 'lead')),
  subject_digest text not null check (subject_digest ~ '^[a-f0-9]{64}$'),
  admitted_at timestamptz not null
);
create index rate_limits_subject_idx on public.rate_limits (action, subject_digest, admitted_at);
create index rate_limits_expiry_idx on public.rate_limits (admitted_at);

create table public.budget_ledger (
  attempt_id uuid primary key,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  reserved_microdollars integer not null default 318323 check (reserved_microdollars = 318323),
  authorized_at timestamptz not null,
  charged_microdollars integer check (charged_microdollars between 0 and reserved_microdollars),
  settled_at timestamptz,
  bound_violation boolean not null default false,
  check ((charged_microdollars is null) = (settled_at is null)),
  check (not bound_violation or settled_at is null)
);
create index budget_ledger_settled_idx on public.budget_ledger (settled_at);
create index budget_ledger_violation_idx on public.budget_ledger (bound_violation) where bound_violation;

create table public.events (
  utc_day date not null,
  event text not null check (event in ('report_published', 'call_requested')),
  total bigint not null default 1 check (total > 0),
  primary key (utc_day, event)
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.email_attempts enable row level security;
alter table public.rate_limits enable row level security;
alter table public.budget_ledger enable row level security;
alter table public.events enable row level security;

revoke all on public.reports, public.leads, public.email_attempts, public.rate_limits,
  public.budget_ledger, public.events from public, anon, authenticated, service_role;
grant select, insert on public.reports, public.leads, public.email_attempts, public.rate_limits,
  public.budget_ledger, public.events to service_role;
grant update (status, provider_message_id, resolved_at) on public.email_attempts to service_role;
grant update (charged_microdollars, settled_at, bound_violation) on public.budget_ledger to service_role;
grant update (total) on public.events to service_role;

-- VOLATILE functions take a fresh READ COMMITTED snapshot after the transaction lock.
create function public.reserve_intake(p_attempt_id uuid, p_fingerprint text)
returns text language plpgsql set search_path = '' as $$
declare
  v_now timestamptz;
  v_existing text;
  v_used bigint;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'intake admission requires read committed';
  end if;
  perform pg_advisory_xact_lock(71893, 1);
  v_now := clock_timestamp();
  select fingerprint into v_existing from public.budget_ledger where attempt_id = p_attempt_id;
  if found then
    return case when v_existing = p_fingerprint then 'duplicate' else 'conflict' end;
  end if;
  if exists (select 1 from public.budget_ledger where bound_violation) then
    return 'paused';
  end if;
  select coalesce(sum(coalesce(charged_microdollars, reserved_microdollars)), 0) into v_used
    from public.budget_ledger
    where settled_at is null or settled_at > v_now - interval '24 hours';
  if v_used + 318323 > 5000000 then
    return 'capped';
  end if;
  insert into public.budget_ledger (attempt_id, fingerprint, authorized_at)
    values (p_attempt_id, p_fingerprint, v_now);
  return 'reserved';
end;
$$;

create function public.settle_intake(p_attempt_id uuid, p_charge integer, p_violation boolean)
returns text language plpgsql set search_path = '' as $$
declare
  v_entry public.budget_ledger%rowtype;
  v_charge integer;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'intake settlement requires read committed';
  end if;
  perform pg_advisory_xact_lock(71893, 1);
  select * into v_entry from public.budget_ledger where attempt_id = p_attempt_id;
  if not found then return 'conflict'; end if;
  v_charge := coalesce(p_charge, v_entry.reserved_microdollars);
  if v_entry.bound_violation then return 'violation'; end if;
  if v_entry.settled_at is not null then
    if p_violation or v_charge <> v_entry.charged_microdollars then return 'conflict'; end if;
    return 'duplicate';
  end if;
  if p_violation or v_charge > v_entry.reserved_microdollars then
    update public.budget_ledger set bound_violation = true where attempt_id = p_attempt_id;
    return 'violation';
  end if;
  update public.budget_ledger
    set charged_microdollars = v_charge, settled_at = clock_timestamp()
    where attempt_id = p_attempt_id;
  return 'settled';
end;
$$;

create function public.admit_rate(p_action text, p_subject text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_now timestamptz;
  v_short_count integer;
  v_daily_count integer;
  v_short_wait timestamptz;
  v_daily_wait timestamptz;
  v_short_limit integer;
  v_daily_limit integer;
  v_retry timestamptz;
begin
  case p_action
    when 'intake' then v_short_limit := 5; v_daily_limit := 20;
    when 'publish' then v_short_limit := 10; v_daily_limit := 50;
    when 'lead' then v_short_limit := 3; v_daily_limit := 12;
    else raise exception 'unknown rate limit action';
  end case;
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'rate admission requires read committed';
  end if;
  perform pg_advisory_xact_lock(71894, hashtext(p_action || ':' || p_subject));
  v_now := clock_timestamp();
  select
    count(*) filter (where admitted_at > v_now - interval '10 minutes'),
    count(*),
    min(admitted_at) filter (where admitted_at > v_now - interval '10 minutes') + interval '10 minutes',
    min(admitted_at) + interval '24 hours'
  into v_short_count, v_daily_count, v_short_wait, v_daily_wait
  from public.rate_limits
  where action = p_action and subject_digest = p_subject
    and admitted_at > v_now - interval '24 hours';
  v_retry := greatest(
    case when v_short_count >= v_short_limit then v_short_wait end,
    case when v_daily_count >= v_daily_limit then v_daily_wait end
  );
  if v_retry is not null then
    return jsonb_build_object('status', 'limited', 'retryAfter',
      greatest(1, ceil(extract(epoch from v_retry - v_now)))::integer);
  end if;
  insert into public.rate_limits (action, subject_digest, admitted_at)
    values (p_action, p_subject, v_now);
  return jsonb_build_object('status', 'allowed');
end;
$$;

revoke all on function public.reserve_intake(uuid, text), public.settle_intake(uuid, integer, boolean),
  public.admit_rate(text, text) from public, anon, authenticated, service_role;
grant execute on function public.reserve_intake(uuid, text), public.settle_intake(uuid, integer, boolean),
  public.admit_rate(text, text) to service_role;

commit;
