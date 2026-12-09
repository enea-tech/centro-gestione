// Fase 3: giorno di paga e mese di budget, buste paga, ricorrenze, budget, obiettivi.
import type { Riga } from '@/core/database.types';
import { aggiungiGiorni, limitiMese, meseDi, spostaMese } from './formati';

const conZero = (n: number) => String(n).padStart(2, '0');
const ultimoGiorno = (mese: string) => Number(limitiMese(mese).a.slice(8));

// ───────────── Giorno di paga e mese di budget ─────────────

/**
 * Giorno in cui arriva lo stipendio nel mese "AAAA-MM". Se il giorno non esiste si usa l'ultimo
 * del mese; se cade di sabato o domenica, il venerdì prima.
 */
export function giornoDiPaga(mese: string, giornoPaga: number): string {
  const data = `${mese}-${conZero(Math.min(giornoPaga, ultimoGiorno(mese)))}`;
  const settimana = new Date(`${data}T00:00:00Z`).getUTCDay(); // 0 domenica, 6 sabato
  if (settimana === 6) return aggiungiGiorni(data, -1);
  if (settimana === 0) return aggiungiGiorni(data, -2);
  return data;
}

/** Il mese di budget che contiene `data`, indicato con il mese "AAAA-MM" del giorno di paga da cui parte. */
export function meseDiBudget(data: string, giornoPaga: number): string {
  const mese = meseDi(data);
  // Il mese dopo serve quando il giorno di paga del 1° scivola al venerdì del mese prima.
  for (const m of [spostaMese(mese, 1), mese]) if (data >= giornoDiPaga(m, giornoPaga)) return m;
  return spostaMese(mese, -1);
}

/** Primo e ultimo giorno del mese di budget che parte nel mese "AAAA-MM". */
export function limitiPeriodo(mese: string, giornoPaga: number): { da: string; a: string } {
  return {
    da: giornoDiPaga(mese, giornoPaga),
    a: aggiungiGiorni(giornoDiPaga(spostaMese(mese, 1), giornoPaga), -1),
  };
}

// ───────────── Buste paga ─────────────

/**
 * Mese di riferimento ("AAAA-MM-01") della busta arrivata nell'ultimo giorno di paga, se non è
 * ancora registrata. Lo stipendio è del mese prima dell'accredito (decisione di Enea).
 * Niente proposta per gli stipendi arrivati prima di `dalGiorno` (inizio dei conti nell'app).
 */
export function bustaDaProporre(
  dataOggi: string,
  giornoPaga: number,
  mesiRegistrati: string[],
  dalGiorno: string,
): string | null {
  const mese = meseDiBudget(dataOggi, giornoPaga);
  const riferimento = `${spostaMese(mese, -1)}-01`;
  if (giornoDiPaga(mese, giornoPaga) < dalGiorno || mesiRegistrati.includes(riferimento))
    return null;
  return riferimento;
}

/** Mese di riferimento proposto per una busta accreditata in `data`: il mese prima. */
export function riferimentoPerAccredito(data: string): string {
  return `${spostaMese(meseDi(data), -1)}-01`;
}

/** Media del netto delle ultime `n` buste (centesimi arrotondati), o null se non ce ne sono. */
export function mediaUltime(
  buste: Pick<Riga<'soldi_buste_paga'>, 'mese_riferimento' | 'netto_cent'>[],
  n: number,
): number | null {
  const ultime = [...buste]
    .sort((a, b) => b.mese_riferimento.localeCompare(a.mese_riferimento))
    .slice(0, n);
  if (ultime.length === 0) return null;
  return Math.round(ultime.reduce((s, b) => s + b.netto_cent, 0) / ultime.length);
}

// ───────────── Ricorrenze ─────────────

export const UNITA = ['giorni', 'settimane', 'mesi', 'anni'] as const;
export type Unita = (typeof UNITA)[number];

type Regola = Pick<
  Riga<'soldi_ricorrenze'>,
  'data_inizio' | 'intervallo' | 'unita' | 'data_fine' | 'prossima_data'
>;

/**
 * k-esima data della ricorrenza (k = 0 è data_inizio). Si conta sempre da data_inizio, così il 31
 * resta 31 nei mesi che ce l'hanno anche dopo febbraio. Date di calendario: l'ora legale non conta.
 */
export function occorrenza(r: Pick<Regola, 'data_inizio' | 'intervallo' | 'unita'>, k: number) {
  const passo = r.intervallo * k;
  if (r.unita === 'giorni') return aggiungiGiorni(r.data_inizio, passo);
  if (r.unita === 'settimane') return aggiungiGiorni(r.data_inizio, passo * 7);
  const mese = spostaMese(meseDi(r.data_inizio), r.unita === 'anni' ? passo * 12 : passo);
  return `${mese}-${conZero(Math.min(Number(r.data_inizio.slice(8)), ultimoGiorno(mese)))}`;
}

/** Date da creare da prossima_data fino a `fino` compreso (senza superare data_fine), e la nuova prossima data. */
export function scadenze(r: Regola, fino: string): { date: string[]; prossima: string } {
  const date: string[] = [];
  // Le date crescono sempre (intervallo ≥ 1 nel database): il ciclo finisce.
  for (let k = 0; ; k++) {
    const d = occorrenza(r, k);
    if (d < r.prossima_data) continue;
    if (d > fino || (r.data_fine !== null && d > r.data_fine)) return { date, prossima: d };
    date.push(d);
  }
}

/** true se la ricorrenza non creerà più movimenti. */
export function finita(r: Regola): boolean {
  return r.data_fine !== null && r.prossima_data > r.data_fine;
}

// ───────────── Budget ─────────────

type Budget = Riga<'soldi_budget'>;

/** Importo del budget (categoria, o null = totale) in vigore nel mese di budget che parte il giorno `da`. 0 = nessuno. */
export function budgetIn(budget: Budget[], categoriaId: string | null, da: string): number {
  let scelto: Budget | undefined;
  for (const b of budget)
    if (
      b.categoria_id === categoriaId &&
      b.valido_dal <= da &&
      b.valido_dal > (scelto?.valido_dal ?? '')
    )
      scelto = b;
  return scelto?.importo_mensile_cent ?? 0;
}

export type Livello = 'ok' | 'attenzione' | 'superato';

/** Colore della barra: gialla dall'80%, rossa dal 100%. */
export function livello(spesoCent: number, budgetCent: number): Livello {
  if (spesoCent >= budgetCent) return 'superato';
  if (spesoCent * 5 >= budgetCent * 4) return 'attenzione';
  return 'ok';
}

// ───────────── Obiettivi ─────────────

/** Quanto mettere da parte a settimana e al mese per arrivare a `mancanteCent` entro la scadenza (per eccesso). */
export function quotaRisparmio(
  mancanteCent: number,
  dataOggi: string,
  scadenza: string,
): { settimana: number; mese: number } {
  if (mancanteCent <= 0) return { settimana: 0, mese: 0 };
  const giorni = (Date.parse(scadenza) - Date.parse(dataOggi)) / 86_400_000;
  if (giorni <= 0) return { settimana: mancanteCent, mese: mancanteCent };
  const [ao, mo, go] = dataOggi.split('-').map(Number) as [number, number, number];
  const [as, ms, gs] = scadenza.split('-').map(Number) as [number, number, number];
  const mesi = Math.max(1, (as - ao) * 12 + (ms - mo) - (gs < go ? 1 : 0));
  return {
    settimana: Math.ceil(mancanteCent / Math.ceil(giorni / 7)),
    mese: Math.ceil(mancanteCent / mesi),
  };
}
