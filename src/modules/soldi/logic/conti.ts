import type { Riga } from '@/core/database.types';

export type Conto = Riga<'soldi_conti'>;
export type Saldo = Riga<'soldi_saldi'>;

export const TIPI_CONTO = {
  prepagata: 'Carta prepagata',
  contanti: 'Contanti',
  conto_corrente: 'Conto corrente',
  app: 'App di pagamento',
  risparmi: 'Risparmi',
  altro: 'Altro',
} as const;

export type TipoConto = keyof typeof TIPI_CONTO;

/** Saldi per conto: { attuale, previsto } in centesimi. */
export function saldiPerConto(saldi: Saldo[]): Map<string, { attuale: number; previsto: number }> {
  return new Map(
    saldi
      .filter((s) => s.conto_id)
      .map((s) => [
        s.conto_id as string,
        { attuale: s.saldo_cent ?? 0, previsto: s.saldo_previsto_cent ?? 0 },
      ]),
  );
}

/** Totale dei conti attivi e "inclusi nel totale" (previsto = contando anche i movimenti da confermare). */
export function saldoTotale(
  conti: Conto[],
  saldi: Saldo[],
  quale: 'attuale' | 'previsto' = 'attuale',
): number {
  const perConto = saldiPerConto(saldi);
  return conti
    .filter((c) => c.incluso_nel_totale && !c.archiviato)
    .reduce((somma, c) => somma + (perConto.get(c.id)?.[quale] ?? 0), 0);
}

/** Conti attivi nell'ordine scelto da Enea. */
export function contiAttivi(conti: Conto[]): Conto[] {
  return conti
    .filter((c) => !c.archiviato)
    .sort((a, b) => a.ordine - b.ordine || a.nome.localeCompare(b.nome, 'it'));
}
