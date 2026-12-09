-- Modulo Soldi, Fase 3: buste paga, ricorrenze, budget, obiettivi, quadrature.
-- Stesse regole della Fase 2: centesimi bigint, FK composte (id, user_id), RLS su ogni tabella.

-- ───────────── Buste paga ─────────────
create table public.soldi_buste_paga (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Primo giorno del mese a cui si riferisce lo stipendio (di solito il mese prima dell'accredito).
  mese_riferimento date not null check (extract(day from mese_riferimento) = 1),
  data_accredito date not null,
  conto_id uuid not null,
  netto_cent bigint not null check (netto_cent > 0 and netto_cent < 100000000000),
  nota text check (length(nota) <= 1000),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, mese_riferimento),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id)
);

create index soldi_buste_paga_conto on public.soldi_buste_paga (conto_id, user_id);

-- ───────────── Ricorrenze ─────────────
-- Frequenza = ogni `intervallo` `unita`: settimanale = 1 settimane, mensile = 1 mesi, annuale = 1 anni.
-- Il giorno si prende da data_inizio (se nel mese non esiste, l'app usa l'ultimo giorno).
create table public.soldi_ricorrenze (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('uscita', 'entrata', 'trasferimento')),
  importo_cent bigint not null check (importo_cent > 0 and importo_cent < 100000000000),
  conto_id uuid not null,
  conto_arrivo_id uuid,
  categoria_id uuid,
  descrizione text not null check (length(btrim(descrizione)) between 1 and 200),
  intervallo int not null default 1 check (intervallo between 1 and 365),
  unita text not null check (unita in ('giorni', 'settimane', 'mesi', 'anni')),
  data_inizio date not null,
  data_fine date,
  prossima_data date not null,
  attiva boolean not null default true,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (id, user_id),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id),
  foreign key (conto_arrivo_id, user_id) references public.soldi_conti (id, user_id),
  foreign key (categoria_id, user_id) references public.soldi_categorie (id, user_id),
  check (data_fine is null or data_fine >= data_inizio),
  check (prossima_data >= data_inizio),
  check (
    (tipo = 'trasferimento' and conto_arrivo_id is not null and conto_arrivo_id <> conto_id and categoria_id is null)
    or (tipo <> 'trasferimento' and conto_arrivo_id is null and categoria_id is not null)
  )
);

create index soldi_ricorrenze_conto on public.soldi_ricorrenze (conto_id, user_id);
create index soldi_ricorrenze_conto_arrivo on public.soldi_ricorrenze (conto_arrivo_id, user_id);
create index soldi_ricorrenze_categoria on public.soldi_ricorrenze (categoria_id, user_id);

-- Stesso controllo dei movimenti: la categoria deve essere del tipo giusto.
create trigger soldi_ricorrenze_controllo
  before insert or update on public.soldi_ricorrenze
  for each row execute function public.soldi_controlla_movimento();

-- ───────────── Movimenti: legami con ricorrenze e buste paga ─────────────
alter table public.soldi_movimenti
  add column ricorrenza_id uuid,
  add column data_prevista date,
  add column busta_paga_id uuid,
  -- Se la ricorrenza si cancella, i movimenti già creati restano (perdono solo il legame).
  add foreign key (ricorrenza_id, user_id)
    references public.soldi_ricorrenze (id, user_id) on delete set null (ricorrenza_id),
  -- Le voci sono la busta: si cancellano con lei.
  add foreign key (busta_paga_id, user_id)
    references public.soldi_buste_paga (id, user_id) on delete cascade,
  -- Niente doppioni: una ricorrenza crea al massimo un movimento per data.
  add unique (ricorrenza_id, data_prevista),
  add check (ricorrenza_id is null or data_prevista is not null),
  add check (busta_paga_id is null or tipo = 'entrata');

create index soldi_movimenti_busta on public.soldi_movimenti (busta_paga_id, user_id);
create index soldi_movimenti_ricorrenza on public.soldi_movimenti (ricorrenza_id, user_id);
create index soldi_movimenti_da_confermare on public.soldi_movimenti (user_id) where stato = 'da_confermare';

-- ───────────── Budget ─────────────
create table public.soldi_budget (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Vuoto = budget totale. 0 = nessun budget da questa data in poi.
  categoria_id uuid,
  importo_mensile_cent bigint not null check (importo_mensile_cent >= 0 and importo_mensile_cent < 100000000000),
  -- Inizio del primo mese di budget in cui vale: lo storico resta corretto se il budget cambia.
  valido_dal date not null,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique nulls not distinct (user_id, categoria_id, valido_dal),
  foreign key (categoria_id, user_id) references public.soldi_categorie (id, user_id) on delete cascade
);

create index soldi_budget_categoria on public.soldi_budget (categoria_id, user_id);

-- ───────────── Obiettivi di risparmio ─────────────
-- Quanto è messo da parte = saldo del conto collegato (decisione di Enea, 9 dic 2026).
create table public.soldi_obiettivi (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 60),
  obiettivo_cent bigint not null check (obiettivo_cent > 0 and obiettivo_cent < 100000000000),
  scadenza date,
  conto_id uuid not null,
  archiviato boolean not null default false,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id)
);

-- Un conto vale per un solo obiettivo attivo.
create unique index soldi_obiettivi_un_conto on public.soldi_obiettivi (conto_id) where not archiviato;
create index soldi_obiettivi_conto_utente on public.soldi_obiettivi (conto_id, user_id);

-- ───────────── Quadrature ─────────────
create table public.soldi_quadrature (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conto_id uuid not null,
  momento timestamptz not null default now(),
  saldo_previsto_cent bigint not null check (abs(saldo_previsto_cent) < 100000000000),
  saldo_reale_cent bigint not null check (abs(saldo_reale_cent) < 100000000000),
  differenza_cent bigint generated always as (saldo_reale_cent - saldo_previsto_cent) stored,
  movimento_correzione_id uuid,
  nota text check (length(nota) <= 1000),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id),
  foreign key (movimento_correzione_id, user_id)
    references public.soldi_movimenti (id, user_id) on delete set null (movimento_correzione_id)
);

create index soldi_quadrature_conto on public.soldi_quadrature (conto_id, user_id, momento desc);
create index soldi_quadrature_movimento on public.soldi_quadrature (movimento_correzione_id, user_id);

-- ───────────── Regole comuni: aggiornato_il, RLS, permessi ─────────────
do $$
declare
  tabella text;
begin
  foreach tabella in array array['soldi_buste_paga', 'soldi_ricorrenze', 'soldi_budget', 'soldi_obiettivi', 'soldi_quadrature'] loop
    execute format(
      'create trigger %1$s_aggiornato_il before update on public.%1$I
         for each row execute function public.imposta_aggiornato_il()', tabella);
    execute format('alter table public.%I enable row level security', tabella);
    execute format(
      'create policy "%1$s: leggo solo le mie" on public.%1$I for select to authenticated
         using ((select auth.uid()) = user_id)', tabella);
    execute format(
      'create policy "%1$s: creo solo le mie" on public.%1$I for insert to authenticated
         with check ((select auth.uid()) = user_id)', tabella);
    execute format(
      'create policy "%1$s: modifico solo le mie" on public.%1$I for update to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', tabella);
    execute format(
      'create policy "%1$s: cancello solo le mie" on public.%1$I for delete to authenticated
         using ((select auth.uid()) = user_id)', tabella);
    execute format('revoke all on public.%I from anon', tabella);
    execute format('grant select, insert, update, delete on public.%I to authenticated', tabella);
  end loop;
end;
$$;

-- ───────────── Salvataggio di una busta paga in un solo passo ─────────────
-- Busta e voci insieme (tutto o niente). La somma delle voci deve fare il netto.
-- security invoker: valgono la RLS e le FK di chi la chiama.
create or replace function public.soldi_salva_busta_paga(
  p_id uuid,
  p_mese_riferimento date,
  p_data_accredito date,
  p_conto_id uuid,
  p_netto_cent bigint,
  p_nota text,
  -- [{ "categoria_id": uuid, "importo_cent": numero, "descrizione": testo o null }]
  p_voci jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  id_busta uuid := coalesce(p_id, gen_random_uuid());
begin
  if jsonb_typeof(p_voci) <> 'array' or (
    select coalesce(sum((v ->> 'importo_cent')::bigint), 0) from jsonb_array_elements(p_voci) v
  ) <> p_netto_cent then
    raise exception 'La somma delle voci deve essere uguale al netto' using errcode = '23514';
  end if;

  insert into public.soldi_buste_paga (id, mese_riferimento, data_accredito, conto_id, netto_cent, nota)
  values (id_busta, p_mese_riferimento, p_data_accredito, p_conto_id, p_netto_cent, p_nota)
  on conflict (id) do update set
    mese_riferimento = excluded.mese_riferimento,
    data_accredito = excluded.data_accredito,
    conto_id = excluded.conto_id,
    netto_cent = excluded.netto_cent,
    nota = excluded.nota;

  delete from public.soldi_movimenti where busta_paga_id = id_busta;
  insert into public.soldi_movimenti
    (tipo, importo_cent, data, conto_id, categoria_id, descrizione, origine, busta_paga_id)
  select 'entrata', (v ->> 'importo_cent')::bigint, p_data_accredito, p_conto_id,
         (v ->> 'categoria_id')::uuid, nullif(btrim(v ->> 'descrizione'), ''), 'busta_paga', id_busta
  from jsonb_array_elements(p_voci) v;

  return id_busta;
end;
$$;

revoke execute on function public.soldi_salva_busta_paga from public, anon;
grant execute on function public.soldi_salva_busta_paga to authenticated;

-- ───────────── Categoria di sistema per le quadrature in più ─────────────
-- "Non registrato" anche tra le entrate (decisione di Enea, 9 dic 2026), per chi ha già le categorie.
insert into public.soldi_categorie (user_id, tipo, nome, icona, colore, ordine, chiave_sistema)
select user_id, 'entrata', 'Non registrato', 'circle-help', 'stone', 99, 'non_registrato_entrata'
from public.soldi_categorie
where chiave_sistema = 'non_registrato'
on conflict do nothing;
