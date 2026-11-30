-- Pass & Pour v2: online rooms run on Realtime broadcast only.
-- Remove the v1 tables, whose RLS policies let anyone with the public key
-- read, change and delete every room, player and custom question.

-- v1 cleanup job (pg_cron) — remove it if it exists.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'cleanup-old-game-rooms';
  end if;
end $$;

drop trigger if exists trigger_cleanup_on_room_insert on public.rooms;
drop table if exists public.custom_questions, public.room_players, public.rooms cascade;
drop function if exists public.cleanup_on_room_insert();
drop function if exists public.cleanup_old_game_data();

-- Tiny keep-alive endpoint, called once a day by GitHub Actions so the free
-- project never pauses. Reads nothing, writes nothing.
create or replace function public.pp_ping()
returns text
language sql
stable
security invoker
set search_path = ''
as $$ select 'ok'::text $$;

revoke all on function public.pp_ping() from public;
grant execute on function public.pp_ping() to anon, authenticated;
