-- Fase 2: alta de escaneos con límite por IP y cierre transaccional desde el worker.

-- Un sitio público (sin propietario) por dominio; guarda la última URL analizada.
create unique index sites_public_domain_uidx on public.sites (domain) where owner_id is null;

-- Crea el escaneo si la IP no supera los límites. Serializa por ip_hash para que el conteo no tenga carreras.
create function public.create_scan(
  p_url text,
  p_domain text,
  p_ip_hash text,
  p_hour_limit int default 5,
  p_day_limit int default 20
)
returns table (scan_id uuid, outcome text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_site_id uuid;
  v_hour int;
  v_day int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));

  select count(*) filter (where s.created_at > now() - interval '1 hour'), count(*)
    into v_hour, v_day
  from public.scans s
  where s.ip_hash = p_ip_hash and s.created_at > now() - interval '1 day';

  if v_day >= p_day_limit then
    return query select null::uuid, 'rate_day'::text;
    return;
  end if;
  if v_hour >= p_hour_limit then
    return query select null::uuid, 'rate_hour'::text;
    return;
  end if;

  insert into public.sites as st (url, domain)
  values (p_url, p_domain)
  on conflict (domain) where owner_id is null do update set url = excluded.url
  returning st.id into v_site_id;

  return query
    insert into public.scans (site_id, ip_hash)
    values (v_site_id, p_ip_hash)
    returning id, 'ok'::text;
end;
$$;

-- Guarda hallazgos y puntuación en una sola transacción. Solo cierra escaneos en curso.
create function public.complete_scan(p_scan_id uuid, p_score smallint, p_scores_by_area jsonb, p_findings jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform 1 from public.scans where id = p_scan_id and status = 'running' for update;
  if not found then
    raise exception 'scan % no está en curso', p_scan_id using errcode = 'P0002';
  end if;

  delete from public.findings where scan_id = p_scan_id;

  insert into public.findings (scan_id, area, rule_id, severity, title, description, legal_basis, selector, snippet, fix)
  select p_scan_id, f.area, f.rule_id, f.severity, f.title, f.description, f.legal_basis, f.selector, f.snippet, f.fix
  from jsonb_to_recordset(coalesce(p_findings, '[]'::jsonb)) as f(
    area public.finding_area,
    rule_id text,
    severity public.finding_severity,
    title text,
    description text,
    legal_basis text,
    selector text,
    snippet text,
    fix text
  );

  update public.scans
  set status = 'done', progress = 100, score = p_score, scores_by_area = p_scores_by_area, error = null, finished_at = now()
  where id = p_scan_id;
end;
$$;

create function public.fail_scan(p_scan_id uuid, p_error text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.scans
  set status = 'failed', error = left(p_error, 500), finished_at = now()
  where id = p_scan_id and status in ('queued', 'running');
$$;

create function public.set_scan_progress(p_scan_id uuid, p_progress smallint)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.scans
  set progress = greatest(progress, least(p_progress, 99))
  where id = p_scan_id and status = 'running';
$$;

revoke execute on function public.create_scan(text, text, text, int, int) from public, anon, authenticated;
revoke execute on function public.complete_scan(uuid, smallint, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.fail_scan(uuid, text) from public, anon, authenticated;
revoke execute on function public.set_scan_progress(uuid, smallint) from public, anon, authenticated;
grant execute on function public.create_scan(text, text, text, int, int) to service_role;
grant execute on function public.complete_scan(uuid, smallint, jsonb, jsonb) to service_role;
grant execute on function public.fail_scan(uuid, text) to service_role;
grant execute on function public.set_scan_progress(uuid, smallint) to service_role;
