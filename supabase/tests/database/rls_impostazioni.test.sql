-- Dimostra che un secondo utente non vede e non tocca i dati del primo.
-- Si esegue con: supabase test db (in GitHub Actions, che ha Docker).
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'enea@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'intruso@test.local');

-- Utente A salva le sue impostazioni
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
insert into public.impostazioni (modulo, dati) values ('core', '{"tema":"scuro"}');
select is((select count(*)::int from public.impostazioni), 1, 'A vede le sue impostazioni');
select is(
  (select user_id from public.impostazioni where modulo = 'core'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'user_id viene riempito in automatico con chi ha fatto login'
);

-- Utente B prova a leggere, scrivere, modificare e cancellare i dati di A
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.impostazioni), 0, 'B non vede le impostazioni di A');
select throws_ok(
  $$ insert into public.impostazioni (user_id, modulo, dati) values ('11111111-1111-1111-1111-111111111111', 'soldi', '{}') $$,
  '42501', null, 'B non può creare righe a nome di A'
);
update public.impostazioni set dati = '{"tema":"chiaro"}' where user_id = '11111111-1111-1111-1111-111111111111';
delete from public.impostazioni where user_id = '11111111-1111-1111-1111-111111111111';

-- A ritrova i suoi dati intatti
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is(
  (select dati ->> 'tema' from public.impostazioni where modulo = 'core'),
  'scuro',
  'Modifiche e cancellazioni di B non toccano i dati di A'
);

-- Senza login non si legge nulla
reset role;
set local role anon;
select throws_ok($$ select * from public.impostazioni $$, '42501', null, 'Senza login: accesso negato');

-- Rete di sicurezza: anche le tabelle future devono avere la RLS attiva
reset role;
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'RLS attiva su tutte le tabelle dello schema public'
);

select * from finish();
rollback;
