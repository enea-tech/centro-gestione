-- sum() su bigint restituisce numeric: la vista torna a dare centesimi interi (bigint),
-- come tutte le altre colonne *_cent. Una vista non può cambiare tipo con "create or replace".
drop view public.soldi_saldi;

create view public.soldi_saldi with (security_invoker = true) as
select
  c.id as conto_id,
  c.user_id,
  (c.saldo_iniziale_cent + coalesce(sum(v.delta) filter (where v.stato = 'confermato'), 0))::bigint as saldo_cent,
  (c.saldo_iniziale_cent + coalesce(sum(v.delta), 0))::bigint as saldo_previsto_cent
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
