-- Nucleo: funzione comune per "aggiornato_il" e tabella delle impostazioni.
-- Regole valide per TUTTE le tabelle del progetto:
--   * user_id con default auth.uid() e cancellazione a cascata;
--   * RLS attiva: ognuno vede e modifica solo le proprie righe;
--   * nessun accesso per chi non ha fatto login (ruolo anon).

create or replace function public.imposta_aggiornato_il()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.aggiornato_il := now();
  return new;
end;
$$;

create table public.impostazioni (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  modulo text not null check (modulo ~ '^[a-z][a-z_]*$'),
  dati jsonb not null default '{}'::jsonb check (jsonb_typeof(dati) = 'object'),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  primary key (user_id, modulo)
);

comment on table public.impostazioni is
  'Impostazioni di ogni modulo (core, soldi, spostamenti...). "dati" è validato dallo schema Zod del modulo.';

create trigger impostazioni_aggiornato_il
  before update on public.impostazioni
  for each row execute function public.imposta_aggiornato_il();

alter table public.impostazioni enable row level security;

create policy "impostazioni: leggo solo le mie"
  on public.impostazioni for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "impostazioni: creo solo le mie"
  on public.impostazioni for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "impostazioni: modifico solo le mie"
  on public.impostazioni for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "impostazioni: cancello solo le mie"
  on public.impostazioni for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.impostazioni from anon;
grant select, insert, update, delete on public.impostazioni to authenticated;
