-- ============================================================================
-- 14 — Les vainqueurs des 16èmes de finale apparaissent directement en 8èmes
-- Prérequis : 02_migration_complete.sql. Additif : ne supprime rien.
--  • Dès qu'un match de 16ème est "completed", son vainqueur est placé dans la
--    case du 8ème correspondante, même si l'autre match qui fournira
--    l'adversaire n'est pas encore joué (l'autre place reste vide = "À déterminer").
--  • Si la case du 8ème n'existe pas encore, elle est créée automatiquement.
--  • Concerne UNIQUEMENT 16ème → 8ème (les tours suivants ne changent pas).
--  • Rattrapage en fin de script pour les 16èmes déjà terminés.
-- ============================================================================

create or replace function public.advance_16th_winner_to_8th(p_match public.matches)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pos  integer;
  v_slot integer;
  v_next uuid;
begin
  if p_match.phase <> 'trente_deuxieme' or p_match.status <> 'completed'
     or p_match.winner_id is null or p_match.bracket_position is null then
    return;
  end if;

  v_pos  := ceil(p_match.bracket_position::numeric / 2.0)::integer;
  v_slot := case when mod(p_match.bracket_position, 2) = 1 then 1 else 2 end;

  select id into v_next from public.matches
   where phase = 'seizieme' and bracket_position = v_pos limit 1;

  if v_next is null then
    insert into public.matches (phase, bracket_position, round_label, match_type, leg, status, player1_id, player2_id)
    values ('seizieme', v_pos, 'Huitième de finale ' || v_pos, 'onetap', 'aller', 'scheduled',
            case when v_slot = 1 then p_match.winner_id end,
            case when v_slot = 2 then p_match.winner_id end);
  elsif v_slot = 1 then
    update public.matches set player1_id = p_match.winner_id
     where id = v_next and player1_id is distinct from p_match.winner_id;
  else
    update public.matches set player2_id = p_match.winner_id
     where id = v_next and player2_id is distinct from p_match.winner_id;
  end if;
end;
$$;

create or replace function public.trg_advance_16th_winner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.advance_16th_winner_to_8th(new);
  return new;
end;
$$;

drop trigger if exists trg_advance_16th_winner on public.matches;
create trigger trg_advance_16th_winner
  after insert or update of status, winner_id on public.matches
  for each row when (new.phase = 'trente_deuxieme' and new.status = 'completed')
  execute function public.trg_advance_16th_winner();

-- Rattrapage : 16èmes déjà terminés
do $$
declare m public.matches;
begin
  for m in select * from public.matches where phase = 'trente_deuxieme' and status = 'completed' loop
    perform public.advance_16th_winner_to_8th(m);
  end loop;
end $$;

-- Pour trouver les membres de guilde SANS compte joueur (donc non sélectionnables en match) :
-- select pseudo, ff_uid from public.guild_members where is_active and profile_id is null order by pseudo;
