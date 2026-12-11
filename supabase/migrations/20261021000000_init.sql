-- Esquema inicial de Conforma: leads, sitios, escaneos, hallazgos y suscripciones.

create extension if not exists pgcrypto with schema extensions;

create type public.scan_status as enum ('queued', 'running', 'done', 'failed');
create type public.finding_area as enum ('accessibility', 'ai', 'privacy', 'security', 'verifactu');
create type public.finding_severity as enum ('critical', 'high', 'medium', 'low');

-- Tablas -------------------------------------------------------------------

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  url text not null check (url ~ '^https?://' and char_length(url) <= 2048),
  domain text not null check (char_length(domain) between 1 and 253),
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index sites_domain_idx on public.sites (domain);
create index sites_owner_idx on public.sites (owner_id) where owner_id is not null;

create table public.scans (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  status public.scan_status not null default 'queued',
  progress smallint not null default 0 check (progress between 0 and 100),
  score smallint check (score between 0 and 100),
  scores_by_area jsonb,
  error text check (char_length(error) <= 500),
  attempts smallint not null default 0,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index scans_queue_idx on public.scans (created_at) where status = 'queued';
create index scans_ip_rate_idx on public.scans (ip_hash, created_at desc);
create index scans_site_idx on public.scans (site_id, created_at desc);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans (id) on delete cascade,
  area public.finding_area not null,
  rule_id text not null,
  severity public.finding_severity not null,
  title text not null,
  description text not null,
  legal_basis text not null,
  selector text,
  snippet text check (char_length(snippet) <= 2000),
  fix text not null,
  created_at timestamptz not null default now()
);
create index findings_scan_idx on public.findings (scan_id, severity);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and char_length(email) <= 254 and email like '%_@_%'),
  company text check (char_length(company) <= 200),
  scan_id uuid references public.scans (id) on delete set null,
  consent_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index leads_email_idx on public.leads (email);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_customer_id text not null,
  plan text not null,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  unique (stripe_customer_id)
);
create index subscriptions_user_idx on public.subscriptions (user_id);

-- RLS ----------------------------------------------------------------------
-- Sin políticas para anon: el acceso público pasa solo por funciones security definer.
-- El service_role (API y worker) ignora RLS.

alter table public.sites enable row level security;
alter table public.scans enable row level security;
alter table public.findings enable row level security;
alter table public.leads enable row level security;
alter table public.subscriptions enable row level security;

revoke all on public.sites, public.scans, public.findings, public.leads, public.subscriptions from anon, authenticated;
grant select on public.sites, public.scans, public.findings, public.subscriptions to authenticated;

create policy sites_owner_select on public.sites
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy scans_owner_select on public.scans
  for select to authenticated
  using (exists (
    select 1 from public.sites s
    where s.id = scans.site_id and s.owner_id = (select auth.uid())
  ));

create policy findings_owner_select on public.findings
  for select to authenticated
  using (exists (
    select 1 from public.scans sc
    join public.sites s on s.id = sc.site_id
    where sc.id = findings.scan_id and s.owner_id = (select auth.uid())
  ));

create policy subscriptions_owner_select on public.subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Acceso público por id de escaneo (uuid no adivinable) -------------------

create function public.get_scan_summary(p_scan_id uuid)
returns table (
  id uuid,
  domain text,
  status public.scan_status,
  progress smallint,
  score smallint,
  scores_by_area jsonb,
  error text,
  created_at timestamptz,
  finished_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select sc.id, s.domain, sc.status, sc.progress, sc.score, sc.scores_by_area, sc.error, sc.created_at, sc.finished_at
  from public.scans sc
  join public.sites s on s.id = sc.site_id
  where sc.id = p_scan_id;
$$;

-- Resultado gratuito: los hallazgos más graves, sin selector ni fragmento HTML.
create function public.get_scan_top_findings(p_scan_id uuid, p_limit int default 5)
returns table (
  area public.finding_area,
  rule_id text,
  severity public.finding_severity,
  title text,
  description text,
  legal_basis text
)
language sql
stable
security definer
set search_path = ''
as $$
  select f.area, f.rule_id, f.severity, f.title, f.description, f.legal_basis
  from public.findings f
  join public.scans sc on sc.id = f.scan_id
  where f.scan_id = p_scan_id and sc.status = 'done'
  order by
    case f.severity when 'critical' then 0 when 'high' then 1 when 'medium' then 2 else 3 end,
    f.created_at
  limit least(greatest(p_limit, 0), 5);
$$;

revoke execute on function public.get_scan_summary(uuid) from public;
revoke execute on function public.get_scan_top_findings(uuid, int) from public;
grant execute on function public.get_scan_summary(uuid) to anon, authenticated, service_role;
grant execute on function public.get_scan_top_findings(uuid, int) to anon, authenticated, service_role;

-- Cola del worker ----------------------------------------------------------

create function public.claim_next_scan()
returns table (id uuid, url text, domain text, attempts smallint)
language sql
volatile
security definer
set search_path = ''
as $$
  with next as (
    select sc.id
    from public.scans sc
    where sc.status = 'queued'
    order by sc.created_at
    for update skip locked
    limit 1
  )
  update public.scans sc
  set status = 'running', progress = 5, started_at = now(), attempts = sc.attempts + 1
  from next, public.sites s
  where sc.id = next.id and s.id = sc.site_id
  returning sc.id, s.url, s.domain, sc.attempts;
$$;

-- Reencola escaneos colgados (worker caído) y marca como fallidos los que agotan reintentos.
create function public.requeue_stale_scans(p_older_than interval default interval '3 minutes', p_max_attempts int default 2)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  affected int;
begin
  update public.scans
  set
    status = case when attempts >= p_max_attempts then 'failed'::public.scan_status else 'queued'::public.scan_status end,
    error = case when attempts >= p_max_attempts then 'El análisis ha tardado demasiado. Inténtalo de nuevo más tarde.' else null end,
    finished_at = case when attempts >= p_max_attempts then now() else null end,
    progress = 0
  where status = 'running' and started_at < now() - p_older_than;
  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke execute on function public.claim_next_scan() from public, anon, authenticated;
revoke execute on function public.requeue_stale_scans(interval, int) from public, anon, authenticated;
grant execute on function public.claim_next_scan() to service_role;
grant execute on function public.requeue_stale_scans(interval, int) to service_role;

-- Storage: PDFs privados, servidos mediante URLs firmadas desde el servidor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports', 'reports', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;
