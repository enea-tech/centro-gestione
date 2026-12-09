-- Modulo Soldi, Fase 3: buste paga, ricorrenze, budget, obiettivi, quadrature e isolamento tra utenti.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'enea@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'intruso@test.local');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into public.soldi_conti (id, nome, tipo, saldo_iniziale_cent, data_saldo_iniziale) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Carta', 'prepagata', 0, '2026-11-01');

insert into public.soldi_categorie (id, tipo, nome, chiave_sistema) values
  ('cccccccc-0000-0000-0000-000000000001', 'entrata', 'Stipendio', 'stipendio'),
  ('cccccccc-0000-0000-0000-000000000002', 'entrata', 'Straordinari', 'straordinari'),
  ('cccccccc-0000-0000-0000-000000000003', 'uscita', 'Abbonamenti', null);

-- ───── Busta paga: busta e voci in un solo passo ─────
select public.soldi_salva_busta_paga(
  'bbbbbbbb-0000-0000-0000-000000000001', '2026-11-01', '2026-12-27',
  'aaaaaaaa-0000-0000-0000-000000000001', 150000, null,
  '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":140000},
    {"categoria_id":"cccccccc-0000-0000-0000-000000000002","importo_cent":10000,"descrizione":"Sabato"}]'
);
select is(
  (select count(*)::int from public.soldi_movimenti
   where busta_paga_id = 'bbbbbbbb-0000-0000-0000-000000000001' and origine = 'busta_paga' and tipo = 'entrata'),
  2, 'La busta crea una entrata per ogni voce'
);
select is(
  (select saldo_cent from public.soldi_saldi where conto_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  150000::bigint, 'Le voci della busta entrano nel saldo'
);
select throws_ok(
  $$ select public.soldi_salva_busta_paga(null, '2026-10-01', '2026-11-27',
       'aaaaaaaa-0000-0000-0000-000000000001', 150000, null,
       '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":140000}]') $$,
  '23514', null, 'Se la somma delle voci non fa il netto, la busta è rifiutata'
);
select public.soldi_salva_busta_paga(
  'bbbbbbbb-0000-0000-0000-000000000001', '2026-11-01', '2026-12-27',
  'aaaaaaaa-0000-0000-0000-000000000001', 145000, null,
  '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":145000}]'
);
select is(
  (select coalesce(sum(importo_cent), 0)::bigint from public.soldi_movimenti
   where busta_paga_id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  145000::bigint, 'Modificare la busta sostituisce le voci'
);
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, categoria_id, busta_paga_id) values
     ('uscita', 100, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003',
      'bbbbbbbb-0000-0000-0000-000000000001') $$,
  '23514', null, 'Una voce della busta è sempre una entrata'
);
select throws_ok(
  $$ select public.soldi_salva_busta_paga(null, '2026-11-01', '2026-12-28',
       'aaaaaaaa-0000-0000-0000-000000000001', 100, null,
       '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":100}]') $$,
  '23505', null, 'Una sola busta per mese di riferimento'
);
delete from public.soldi_buste_paga where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.soldi_movimenti where origine = 'busta_paga'),
  0, 'Cancellare la busta cancella le sue voci'
);

-- ───── Ricorrenze ─────
insert into public.soldi_ricorrenze (id, tipo, importo_cent, conto_id, categoria_id, descrizione, unita, data_inizio, prossima_data) values
  ('dddddddd-0000-0000-0000-000000000001', 'uscita', 999, 'aaaaaaaa-0000-0000-0000-000000000001',
   'cccccccc-0000-0000-0000-000000000003', 'Abbonamento musica', 'mesi', '2026-12-01', '2027-01-01');
insert into public.soldi_movimenti (id, tipo, importo_cent, data, conto_id, categoria_id, stato, origine, ricorrenza_id, data_prevista) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'uscita', 999, '2026-12-01', 'aaaaaaaa-0000-0000-0000-000000000001',
   'cccccccc-0000-0000-0000-000000000003', 'da_confermare', 'ricorrente',
   'dddddddd-0000-0000-0000-000000000001', '2026-12-01');
select throws_ok(
  $$ insert into public.soldi_movimenti (tipo, importo_cent, conto_id, categoria_id, stato, origine, ricorrenza_id, data_prevista) values
     ('uscita', 999, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003',
      'da_confermare', 'ricorrente', 'dddddddd-0000-0000-0000-000000000001', '2026-12-01') $$,
  '23505', null, 'Una ricorrenza crea un solo movimento per data'
);
select throws_ok(
  $$ insert into public.soldi_ricorrenze (tipo, importo_cent, conto_id, categoria_id, descrizione, unita, data_inizio, prossima_data) values
     ('uscita', 100, 'aaaaaaaa-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001',
      'Sbagliata', 'mesi', '2026-12-01', '2026-12-01') $$,
  '23514', null, 'Una ricorrenza di spesa non può avere una categoria di entrata'
);
delete from public.soldi_ricorrenze where id = 'dddddddd-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.soldi_movimenti
   where id = 'eeeeeeee-0000-0000-0000-000000000001' and ricorrenza_id is null and user_id is not null),
  1, 'Cancellare la ricorrenza non cancella i movimenti già creati'
);

-- ───── Quadratura, obiettivi, budget ─────
insert into public.soldi_quadrature (conto_id, saldo_previsto_cent, saldo_reale_cent) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 5000, 4800);
select is(
  (select differenza_cent from public.soldi_quadrature), -200::bigint,
  'La differenza della quadratura è calcolata: reale meno previsto'
);
insert into public.soldi_obiettivi (nome, obiettivo_cent, conto_id) values
  ('Moto', 300000, 'aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok(
  $$ insert into public.soldi_obiettivi (nome, obiettivo_cent, conto_id) values
     ('Vacanza', 100000, 'aaaaaaaa-0000-0000-0000-000000000001') $$,
  '23505', null, 'Un conto vale per un solo obiettivo attivo'
);
insert into public.soldi_budget (categoria_id, importo_mensile_cent, valido_dal) values
  (null, 80000, '2026-11-27');
select throws_ok(
  $$ insert into public.soldi_budget (categoria_id, importo_mensile_cent, valido_dal) values (null, 90000, '2026-11-27') $$,
  '23505', null, 'Un solo budget totale per data di inizio'
);

-- ───── L'intruso non vede e non usa nulla di A ─────
select public.soldi_salva_busta_paga(
  'bbbbbbbb-0000-0000-0000-000000000002', '2026-12-01', '2027-01-27',
  'aaaaaaaa-0000-0000-0000-000000000001', 1000, null,
  '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":1000}]'
);
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.soldi_buste_paga), 0, 'B non vede le buste paga di A');
select is((select count(*)::int from public.soldi_ricorrenze), 0, 'B non vede le ricorrenze di A');
select is((select count(*)::int from public.soldi_budget), 0, 'B non vede i budget di A');
select is((select count(*)::int from public.soldi_obiettivi), 0, 'B non vede gli obiettivi di A');
select is((select count(*)::int from public.soldi_quadrature), 0, 'B non vede le quadrature di A');
select throws_ok(
  $$ select public.soldi_salva_busta_paga('bbbbbbbb-0000-0000-0000-000000000002', '2026-12-01', '2027-01-27',
       'aaaaaaaa-0000-0000-0000-000000000001', 1, null,
       '[{"categoria_id":"cccccccc-0000-0000-0000-000000000001","importo_cent":1}]') $$,
  '42501', null, 'B non può sovrascrivere la busta di A'
);
select throws_ok(
  $$ insert into public.soldi_quadrature (conto_id, saldo_previsto_cent, saldo_reale_cent) values
     ('aaaaaaaa-0000-0000-0000-000000000001', 0, 0) $$,
  '23503', null, 'B non può fare quadrature sul conto di A'
);

-- ───── Senza login: niente ─────
reset role;
set local role anon;
select throws_ok(
  $$ select public.soldi_salva_busta_paga(null, '2026-12-01', '2027-01-27', null, 1, null, '[]') $$,
  '42501', null, 'Senza login: la funzione della busta non si può usare'
);

select * from finish();
rollback;
