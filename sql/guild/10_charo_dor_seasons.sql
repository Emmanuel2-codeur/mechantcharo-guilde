-- ============================================================================
-- 10 — CHARO D'OR : saisons archivées
-- Prérequis : 07_charo_dor.sql. Additif uniquement (aucune donnée supprimée).
--  • Une saison clôturée regroupe les gagnants de tous les titres.
--  • « Clôturer la saison » archive les détenteurs actuels dans la saison, ce qui
--    libère tous les titres pour les nominations de la saison suivante.
-- ============================================================================

create table if not exists public.charo_dor_seasons (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 60),
  closed_at  timestamptz not null default now(),
  closed_by  uuid references public.profiles(id) on delete set null
);
create index if not exists idx_charo_dor_seasons_closed on public.charo_dor_seasons (closed_at desc);

alter table public.charo_dor_records
  add column if not exists season_id uuid references public.charo_dor_seasons(id) on delete set null;
create index if not exists idx_charo_dor_records_season on public.charo_dor_records (season_id);

alter table public.charo_dor_seasons enable row level security;
drop policy if exists "charo_dor_seasons_select_public" on public.charo_dor_seasons;
create policy "charo_dor_seasons_select_public" on public.charo_dor_seasons for select using (true);
drop policy if exists "charo_dor_seasons_admin_write" on public.charo_dor_seasons;
create policy "charo_dor_seasons_admin_write" on public.charo_dor_seasons for all using (public.is_admin()) with check (public.is_admin());

-- Clôture : le nom par défaut est la « saison » inscrite sur le titre Meilleur joueur de la saison.
create or replace function public.close_charo_dor_season(p_name text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_name text;
  v_id   uuid;
begin
  if not public.is_admin() then raise exception 'Réservé aux admins'; end if;

  if not exists (select 1 from public.charo_dor_records where is_current and season_id is null) then
    raise exception 'Aucun gagnant à archiver : désigne au moins un détenteur avant de clôturer la saison.';
  end if;

  v_name := nullif(trim(coalesce(p_name, '')), '');
  if v_name is null then
    select r.season into v_name
      from public.charo_dor_records r
      join public.charo_dor_titles t on t.id = r.title_id
     where r.is_current and r.season_id is null and t.code = 'saison' and r.season is not null
     limit 1;
  end if;
  if v_name is null then raise exception 'Donne un nom à la saison (ex. juil.–sept. 2026).'; end if;

  insert into public.charo_dor_seasons (name, closed_by) values (left(v_name, 60), auth.uid()) returning id into v_id;

  update public.charo_dor_records
     set season_id = v_id, is_current = false
   where is_current and season_id is null;

  return v_id;
end;
$$;
grant execute on function public.close_charo_dor_season(text) to authenticated;
