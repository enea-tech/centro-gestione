-- Modulo Soldi, Fase 2: conti, categorie, movimenti, preferiti e vista dei saldi.
-- Importi sempre in centesimi interi (bigint). Ogni collegamento usa una FK composta
-- (id, user_id): impossibile collegare righe di utenti diversi.

-- ───────────── Conti ─────────────
create table public.soldi_conti (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 60),
  tipo text not null check (tipo in ('contanti', 'prepagata', 'conto_corrente', 'app', 'risparmi', 'altro')),
  -- Saldo al momento della creazione del conto: contano i movimenti da questa data in poi.
  saldo_iniziale_cent bigint not null default 0 check (abs(saldo_iniziale_cent) < 100000000000),
  data_saldo_iniziale date not null default (now() at time zone 'Europe/Rome')::date,
  colore text not null default 'slate' check (colore ~ '^[a-z]+$'),
  icona text not null default 'wallet' check (icona ~ '^[a-z-]+$'),
  ordine int not null default 0,
  incluso_nel_totale boolean not null default true,
  archiviato boolean not null default false,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (id, user_id)
);

-- ───────────── Categorie (due livelli) ─────────────
create table public.soldi_categorie (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('uscita', 'entrata')),
  padre_id uuid,
  nome text not null check (length(btrim(nome)) between 1 and 40),
  icona text not null default 'tag' check (icona ~ '^[a-z-]+$'),
  colore text not null default 'slate' check (colore ~ '^[a-z]+$'),
  ordine int not null default 0,
  archiviata boolean not null default false,
  -- Categorie che il codice deve ritrovare anche se rinominate (es. 'non_registrato').
  chiave_sistema text check (chiave_sistema ~ '^[a-z_]+$'),
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, chiave_sistema),
  foreign key (padre_id, user_id) references public.soldi_categorie (id, user_id),
  check (padre_id is null or padre_id <> id),
  check (not (archiviata and chiave_sistema is not null))
);

create index soldi_categorie_padre on public.soldi_categorie (padre_id, user_id);

-- Massimo due livelli, e la sottocategoria ha lo stesso tipo della categoria madre.
create or replace function public.soldi_controlla_categoria()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  madre record;
begin
  if new.padre_id is not null then
    select padre_id, tipo into madre from public.soldi_categorie
      where id = new.padre_id and user_id = new.user_id;
    if madre.padre_id is not null then
      raise exception 'Una sottocategoria non può avere sottocategorie' using errcode = '23514';
    end if;
    if madre.tipo <> new.tipo then
      raise exception 'La sottocategoria deve avere lo stesso tipo della categoria madre' using errcode = '23514';
    end if;
    if exists (select 1 from public.soldi_categorie where padre_id = new.id) then
      raise exception 'Una categoria con sottocategorie non può diventare sottocategoria' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger soldi_categorie_controllo
  before insert or update on public.soldi_categorie
  for each row execute function public.soldi_controlla_categoria();

-- ───────────── Movimenti ─────────────
create table public.soldi_movimenti (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('uscita', 'entrata', 'trasferimento')),
  importo_cent bigint not null check (importo_cent > 0 and importo_cent < 100000000000),
  data date not null default (now() at time zone 'Europe/Rome')::date,
  ora time,
  conto_id uuid not null,
  conto_arrivo_id uuid,
  categoria_id uuid,
  descrizione text check (length(descrizione) <= 200),
  nota text check (length(nota) <= 1000),
  tag text[] not null default '{}',
  controparte text check (length(controparte) <= 100),
  stato text not null default 'confermato' check (stato in ('confermato', 'da_confermare')),
  origine text not null default 'manuale'
    check (origine in ('manuale', 'ricorrente', 'quadratura', 'busta_paga', 'spostamenti', 'ripristino')),
  -- Es. la commissione collegata a un prelievo: si cancella insieme al trasferimento.
  movimento_padre_id uuid,
  -- Riferimento generico a un altro modulo (senza FK: Soldi non dipende da nessuno).
  collegamento_modulo text check (collegamento_modulo ~ '^[a-z_]+$'),
  collegamento_id uuid,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (id, user_id),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id),
  foreign key (conto_arrivo_id, user_id) references public.soldi_conti (id, user_id),
  foreign key (categoria_id, user_id) references public.soldi_categorie (id, user_id),
  foreign key (movimento_padre_id, user_id) references public.soldi_movimenti (id, user_id) on delete cascade,
  -- Trasferimento: due conti diversi e nessuna categoria. Uscita/entrata: una categoria e un solo conto.
  check (
    (tipo = 'trasferimento' and conto_arrivo_id is not null and conto_arrivo_id <> conto_id and categoria_id is null)
    or (tipo <> 'trasferimento' and conto_arrivo_id is null and categoria_id is not null)
  ),
  check ((collegamento_modulo is null) = (collegamento_id is null))
);

create index soldi_movimenti_data on public.soldi_movimenti (user_id, data desc);
create index soldi_movimenti_conto on public.soldi_movimenti (conto_id, user_id);
create index soldi_movimenti_conto_arrivo on public.soldi_movimenti (conto_arrivo_id, user_id);
create index soldi_movimenti_categoria on public.soldi_movimenti (categoria_id, user_id);
create index soldi_movimenti_padre on public.soldi_movimenti (movimento_padre_id, user_id);

-- La categoria deve essere del tipo giusto (una spesa non può stare in "Stipendio").
create or replace function public.soldi_controlla_movimento()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.categoria_id is not null and not exists (
    select 1 from public.soldi_categorie
    where id = new.categoria_id and user_id = new.user_id and tipo = new.tipo
  ) then
    raise exception 'La categoria non corrisponde al tipo di movimento' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger soldi_movimenti_controllo
  before insert or update on public.soldi_movimenti
  for each row execute function public.soldi_controlla_movimento();

-- ───────────── Preferiti (modelli per l'aggiunta rapida) ─────────────
create table public.soldi_preferiti (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 40),
  tipo text not null check (tipo in ('uscita', 'entrata', 'trasferimento')),
  importo_cent bigint check (importo_cent > 0 and importo_cent < 100000000000),
  conto_id uuid not null,
  conto_arrivo_id uuid,
  categoria_id uuid,
  descrizione text check (length(descrizione) <= 200),
  ordine int not null default 0,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  foreign key (conto_id, user_id) references public.soldi_conti (id, user_id) on delete cascade,
  foreign key (conto_arrivo_id, user_id) references public.soldi_conti (id, user_id) on delete cascade,
  foreign key (categoria_id, user_id) references public.soldi_categorie (id, user_id) on delete cascade,
  check (
    (tipo = 'trasferimento' and conto_arrivo_id is not null and conto_arrivo_id <> conto_id and categoria_id is null)
    or (tipo <> 'trasferimento' and conto_arrivo_id is null and categoria_id is not null)
  )
);

create index soldi_preferiti_conto on public.soldi_preferiti (conto_id, user_id);
create index soldi_preferiti_conto_arrivo on public.soldi_preferiti (conto_arrivo_id, user_id);
create index soldi_preferiti_categoria on public.soldi_preferiti (categoria_id, user_id);

-- ───────────── Regole comuni: aggiornato_il, RLS, permessi ─────────────
do $$
declare
  tabella text;
begin
  foreach tabella in array array['soldi_conti', 'soldi_categorie', 'soldi_movimenti', 'soldi_preferiti'] loop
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

-- ───────────── Saldi (sempre calcolati, mai salvati) ─────────────
-- security_invoker: la vista rispetta la RLS di chi la legge.
create view public.soldi_saldi with (security_invoker = true) as
select
  c.id as conto_id,
  c.user_id,
  c.saldo_iniziale_cent + coalesce(sum(v.delta) filter (where v.stato = 'confermato'), 0) as saldo_cent,
  c.saldo_iniziale_cent + coalesce(sum(v.delta), 0) as saldo_previsto_cent
from public.soldi_conti c
left join lateral (
  select
    case m.tipo when 'entrata' then m.importo_cent else -m.importo_cent end as delta,
    m.stato
  from public.soldi_movimenti m
  where m.conto_id = c.id and m.data >= c.data_saldo_iniziale
  union all
  select m.importo_cent, m.stato
  from public.soldi_movimenti m
  where m.conto_arrivo_id = c.id and m.data >= c.data_saldo_iniziale
) v on true
group by c.id;

revoke all on public.soldi_saldi from anon;
grant select on public.soldi_saldi to authenticated;
