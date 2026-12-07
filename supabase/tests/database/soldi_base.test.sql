-- Modulo Soldi: saldi calcolati, regole sui movimenti e isolamento tra utenti.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'enea@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'intruso@test.local');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into public.soldi_conti (id, nome, tipo, saldo_iniziale_cent, data_saldo_iniziale) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Carta', 'prepagata', 10000, '2026-12-01'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Contanti', 'contanti', 2000, '2026-12-01');

insert into public.soldi_categorie (id, tipo, nome, chiave_sistema) values
  ('cccccccc-0000-0000-0000-000000000001', 'uscita', 'Cibo e spesa', null),
  ('cccccccc-0000-0000-0000-000000000002', 'entrata', 'Stipendio', 'stipendio'),
  ('cccccccc-0000-0000-0000-000000000003', 'uscita', 'Commissioni', 'commissioni');

-- Uscita, entrata, trasferimento con commissione collegata (inseriti insieme, come fa l'app)
insert into public.soldi_movimenti (tipo, importo_cent, data, conto_id, categoria_id) values
  ('uscita', 1500, '2026-12-02', 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001'),
  ('entrata', 100000, '2026-12-03', 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002');
insert into public.soldi_movimenti (id, tipo, importo_cent, data, conto_id, conto_arrivo_id, movimento_padre_id, categoria_id) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'trasferimento', 5000, '2026-12-04',
   'aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002', null, null),
  ('eeeeeeee-0000-0000-0000-000000000002', 'uscita', 200, '2026-12-04',
   'aaaaaaaa-0000-0000-0000-000000000001', null, 'eeeeeeee-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003');
-- Da confermare: non cambia il saldo, solo il previsto
insert into public.soldi_movimenti (tipo, importo_cent, data, conto_id, categoria_id, stato) values
  ('uscita', 1000, '2026-12-05', 'aaaaaaaa-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 'da_confermare');
-- Prima della data del saldo iniziale: già compreso nel saldo iniziale, non conta
insert into public.soldi_movimenti (tipo, importo_cent, data, conto_id, categoria_id) values
  ('uscita', 999, '2026-11-30', 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001');

select is(
  (select saldo_cent from public.soldi_saldi where conto_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  10000::bigint - 1500 + 100000 - 5000 - 200,
  'Carta: saldo iniziale + entrate - uscite - trasferimento in uscita - commissione'
);
select is(
  (select saldo_cent from public.soldi_saldi where conto_id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  7000::bigint,
  'Contanti: il trasferimento in arrivo si somma; il da confermare no'
);
select is(
  (select saldo_previsto_cent from public.soldi_saldi where conto_id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  6000::bigint,
  'Contanti: il saldo previsto conta anche i movimenti da confermare'
);

-- Regole sui movimenti
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id) values ('trasferimento', 100, 'aaaaaaaa-0000-0000-0000-000000000001') $$,
  '23514', null, 'Un trasferimento senza conto di arrivo è rifiutato'
);
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, conto_arrivo_id) values
     ('trasferimento', 100, 'aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001') $$,
  '23514', null, 'Un trasferimento verso lo stesso conto è rifiutato'
);
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, categoria_id) values
     ('uscita', 100, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002') $$,
  '23514', null, 'Una spesa non può avere una categoria di entrata'
);
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, categoria_id) values
     ('uscita', 0, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001') $$,
  '23514', null, 'Importo zero rifiutato'
);

-- Regole sulle categorie
select throws_ok(
  $$ update public.soldi_categorie set archiviata = true where chiave_sistema = 'stipendio' $$,
  '23514', null, 'Una categoria di sistema non si può archiviare'
);
select throws_ok(
  $$ delete from public.soldi_categorie where id = 'cccccccc-0000-0000-0000-000000000001' $$,
  '23503', null, 'Una categoria già usata non si può cancellare'
);
insert into public.soldi_categorie (id, tipo, nome, padre_id) values
  ('cccccccc-0000-0000-0000-000000000004', 'uscita', 'Supermercato', 'cccccccc-0000-0000-0000-000000000001');
select throws_ok(
  $$ insert into public.soldi_categorie (tipo, nome, padre_id) values ('uscita', 'Terzo livello', 'cccccccc-0000-0000-0000-000000000004') $$,
  '23514', null, 'Niente terzo livello di categorie'
);
select throws_ok(
  $$ insert into public.soldi_categorie (tipo, nome, padre_id) values ('entrata', 'Mista', 'cccccccc-0000-0000-0000-000000000001') $$,
  '23514', null, 'Una sottocategoria ha lo stesso tipo della madre'
);

-- Cancellare il trasferimento cancella anche la sua commissione
delete from public.soldi_movimenti where id = 'eeeeeeee-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.soldi_movimenti where id = 'eeeeeeee-0000-0000-0000-000000000002'),
  0,
  'La commissione sparisce insieme al trasferimento'
);

-- L'intruso non vede e non usa nulla di A
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.soldi_conti), 0, 'B non vede i conti di A');
select is((select count(*)::int from public.soldi_movimenti), 0, 'B non vede i movimenti di A');
select is((select count(*)::int from public.soldi_saldi), 0, 'B non vede i saldi di A');
insert into public.soldi_categorie (id, tipo, nome) values
  ('cccccccc-0000-0000-0000-0000000000b1', 'uscita', 'Categoria di B');
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, categoria_id) values
     ('uscita', 100, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-0000000000b1') $$,
  '23503', null, 'B non può registrare movimenti sul conto di A'
);

-- Senza login: niente
reset role;
set local role anon;
select throws_ok($$ select * from public.soldi_saldi $$, '42501', null, 'Senza login: saldi non leggibili');

select * from finish();
rollback;
