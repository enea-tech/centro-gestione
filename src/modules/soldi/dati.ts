import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { ModificaRiga, NuovaRiga, Riga } from '@/core/database.types';
import { supabase } from '@/core/supabase';
import { scadenze } from './logic/controllo';
import { limitiMese, oggi } from './logic/formati';
import { categoriePredefinite } from './logic/predefiniti';

// Tutte le chiavi iniziano con 'soldi': dopo ogni scrittura si ricarica tutto il modulo.
const MODULO = ['soldi'] as const;

type Risposta<T> = { data: T | null; error: unknown };

async function leggi<T>(richiesta: PromiseLike<Risposta<T>>): Promise<T> {
  const { data, error } = await richiesta;
  if (error) throw error;
  return data as T;
}

async function esegui(richiesta: PromiseLike<{ error: unknown }>): Promise<void> {
  const { error } = await richiesta;
  if (error) throw error;
}

// ───────────── Letture ─────────────

export function useConti() {
  return useQuery({
    queryKey: [...MODULO, 'conti'],
    queryFn: () => leggi(supabase.from('soldi_conti').select('*').order('ordine')),
  });
}

export function useSaldi() {
  return useQuery({
    queryKey: [...MODULO, 'saldi'],
    queryFn: () => leggi(supabase.from('soldi_saldi').select('*')),
  });
}

export function useCategorie() {
  return useQuery({
    queryKey: [...MODULO, 'categorie'],
    queryFn: () => leggi(supabase.from('soldi_categorie').select('*').order('ordine')),
  });
}

export function usePreferiti() {
  return useQuery({
    queryKey: [...MODULO, 'preferiti'],
    queryFn: () => leggi(supabase.from('soldi_preferiti').select('*').order('ordine')),
  });
}

/** Movimenti di un mese "AAAA-MM". */
export function useMovimentiMese(mese: string) {
  const { da, a } = limitiMese(mese);
  return useMovimentiTra(da, a);
}

/** Movimenti dal giorno `da` al giorno `a` compresi (es. un mese di budget). */
export function useMovimentiTra(da: string, a: string) {
  return useQuery({
    queryKey: [...MODULO, 'movimenti', da, a],
    queryFn: () =>
      leggi(supabase.from('soldi_movimenti').select('*').gte('data', da).lte('data', a)),
  });
}

/** Ultimi 100 movimenti inseriti: servono per proposte, "Ripeti l'ultima" e categorie più usate. */
export function useRecenti() {
  return useQuery({
    queryKey: [...MODULO, 'recenti'],
    queryFn: () =>
      leggi(
        supabase
          .from('soldi_movimenti')
          .select('*')
          .order('creato_il', { ascending: false })
          .limit(100),
      ),
  });
}

const schemaId = z.uuid();

/** Un movimento con le sue righe figlie (es. la commissione di un prelievo). */
export function useMovimento(id: string | null) {
  const valido = schemaId.safeParse(id).success;
  return useQuery({
    queryKey: [...MODULO, 'movimento', id],
    enabled: valido,
    queryFn: async () => {
      // id già validato come uuid: sicuro dentro il filtro
      const righe = await leggi(
        supabase.from('soldi_movimenti').select('*').or(`id.eq.${id},movimento_padre_id.eq.${id}`),
      );
      const movimento = righe.find((r) => r.id === id);
      if (!movimento) throw new Error('Movimento non trovato');
      return { movimento, figli: righe.filter((r) => r.movimento_padre_id === id) };
    },
  });
}

// ───────────── Scritture ─────────────

/** Mutazione che, finita, ricarica i dati del modulo. */
export function useScrittura<A, R>(funzione: (argomenti: A) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: funzione,
    onSettled: () => queryClient.invalidateQueries({ queryKey: MODULO }),
  });
}

/** Campi di un movimento come li compila il modulo (tutti presenti: vedi nota in salvaMovimento). */
export type DatiMovimento = Required<
  Pick<
    NuovaRiga<'soldi_movimenti'>,
    | 'tipo'
    | 'importo_cent'
    | 'data'
    | 'ora'
    | 'conto_id'
    | 'conto_arrivo_id'
    | 'categoria_id'
    | 'descrizione'
    | 'nota'
    | 'tag'
    | 'controparte'
  >
>;

export async function salvaMovimento({
  id,
  dati,
  commissione,
}: {
  id?: string;
  dati: DatiMovimento;
  /** Solo per i trasferimenti: importo e categoria "Commissioni". */
  commissione?: { importoCent: number; categoriaId: string };
}): Promise<string> {
  const idMovimento = id ?? crypto.randomUUID();
  // Nell'inserimento di più righe, le colonne mancanti diventano null: ogni riga ha tutti i campi.
  const figlio = commissione && {
    ...dati,
    id: crypto.randomUUID(),
    tipo: 'uscita',
    importo_cent: commissione.importoCent,
    conto_arrivo_id: null,
    categoria_id: commissione.categoriaId,
    descrizione: 'Commissione',
    nota: null,
    tag: [],
    controparte: null,
    movimento_padre_id: idMovimento,
  };

  if (!id) {
    const righe: NuovaRiga<'soldi_movimenti'>[] = [
      { ...dati, id: idMovimento, movimento_padre_id: null },
    ];
    if (figlio) righe.push(figlio);
    await esegui(supabase.from('soldi_movimenti').insert(righe));
    return idMovimento;
  }

  await esegui(supabase.from('soldi_movimenti').update(dati).eq('id', id));
  // shortcut: la commissione si sostituisce in due passi (non atomici); se mai fallisse a metà, passare a una funzione SQL.
  await esegui(supabase.from('soldi_movimenti').delete().eq('movimento_padre_id', id));
  if (figlio) await esegui(supabase.from('soldi_movimenti').insert(figlio));
  return id;
}

/** Elimina un movimento; le righe figlie (es. la commissione) se ne vanno con lui. */
export async function eliminaMovimento(id: string): Promise<void> {
  await esegui(supabase.from('soldi_movimenti').delete().eq('id', id));
}

export async function creaConto(dati: NuovaRiga<'soldi_conti'>): Promise<void> {
  await esegui(supabase.from('soldi_conti').insert(dati));
}

export async function aggiornaConto({
  id,
  dati,
}: {
  id: string;
  dati: ModificaRiga<'soldi_conti'>;
}): Promise<void> {
  await esegui(supabase.from('soldi_conti').update(dati).eq('id', id));
}

export async function creaCategoria(dati: NuovaRiga<'soldi_categorie'>): Promise<void> {
  await esegui(supabase.from('soldi_categorie').insert(dati));
}

export async function aggiornaCategoria({
  id,
  dati,
}: {
  id: string;
  dati: ModificaRiga<'soldi_categorie'>;
}): Promise<void> {
  await esegui(supabase.from('soldi_categorie').update(dati).eq('id', id));
}

/** Si può solo se la categoria non è mai stata usata (altrimenti il database rifiuta: 23503). */
export async function eliminaCategoria(id: string): Promise<void> {
  await esegui(supabase.from('soldi_categorie').delete().eq('id', id));
}

/** Nuovo ordine di conti o categorie: la posizione nell'elenco diventa "ordine". */
export async function riordina({
  tabella,
  ids,
}: {
  tabella: 'soldi_conti' | 'soldi_categorie' | 'soldi_preferiti';
  ids: string[];
}): Promise<void> {
  await Promise.all(
    ids.map((id, ordine) => esegui(supabase.from(tabella).update({ ordine }).eq('id', id))),
  );
}

export type Preferito = Riga<'soldi_preferiti'>;

export async function salvaPreferito(dati: NuovaRiga<'soldi_preferiti'>): Promise<void> {
  await esegui(supabase.from('soldi_preferiti').insert(dati));
}

export async function eliminaPreferito(id: string): Promise<void> {
  await esegui(supabase.from('soldi_preferiti').delete().eq('id', id));
}

/**
 * Primo avvio: crea Carta prepagata e Contanti con il saldo di oggi e le categorie predefinite.
 * Si può ripetere senza doppioni: crea solo quello che manca.
 */
export async function preparaSoldi({
  cartaCent,
  contantiCent,
  data,
}: {
  cartaCent: number;
  contantiCent: number;
  data: string;
}): Promise<void> {
  const conti = await leggi(supabase.from('soldi_conti').select('id').limit(1));
  if (conti.length === 0) {
    await esegui(
      supabase.from('soldi_conti').insert([
        {
          nome: 'Carta prepagata',
          tipo: 'prepagata',
          saldo_iniziale_cent: cartaCent,
          data_saldo_iniziale: data,
          icona: 'credit-card',
          colore: 'blue',
          ordine: 0,
        },
        {
          nome: 'Contanti',
          tipo: 'contanti',
          saldo_iniziale_cent: contantiCent,
          data_saldo_iniziale: data,
          icona: 'banknote',
          colore: 'green',
          ordine: 1,
        },
      ]),
    );
  }
  const categorie = await leggi(supabase.from('soldi_categorie').select('id').limit(1));
  if (categorie.length === 0) {
    await esegui(
      supabase.from('soldi_categorie').insert(categoriePredefinite(() => crypto.randomUUID())),
    );
  }
}

// ───────────── Fase 3: da confermare e ricorrenze ─────────────

/** Movimenti "da confermare" di tutti i mesi (es. creati dalle ricorrenze). */
export function useDaConfermare() {
  return useQuery({
    queryKey: [...MODULO, 'da_confermare'],
    queryFn: () =>
      leggi(
        supabase.from('soldi_movimenti').select('*').eq('stato', 'da_confermare').order('data'),
      ),
  });
}

export async function confermaMovimento(id: string): Promise<void> {
  await esegui(supabase.from('soldi_movimenti').update({ stato: 'confermato' }).eq('id', id));
}

export type Ricorrenza = Riga<'soldi_ricorrenze'>;

export function useRicorrenze() {
  return useQuery({
    queryKey: [...MODULO, 'ricorrenze'],
    queryFn: () => leggi(supabase.from('soldi_ricorrenze').select('*').order('prossima_data')),
  });
}

export async function salvaRicorrenza({
  id,
  dati,
}: {
  id?: string;
  dati: NuovaRiga<'soldi_ricorrenze'>;
}): Promise<void> {
  if (id) await esegui(supabase.from('soldi_ricorrenze').update(dati).eq('id', id));
  else await esegui(supabase.from('soldi_ricorrenze').insert(dati));
  await generaRicorrenti();
}

/** I movimenti già creati restano: perdono solo il legame con la ricorrenza. */
export async function eliminaRicorrenza(id: string): Promise<void> {
  await esegui(supabase.from('soldi_ricorrenze').delete().eq('id', id));
}

/**
 * Crea i movimenti "da confermare" delle ricorrenze scadute fino a oggi.
 * Si può ripetere: il database ignora i doppioni (ricorrenza, data). Restituisce quanti ne ha creati.
 */
export async function generaRicorrenti(dataOggi = oggi()): Promise<number> {
  const scadute = await leggi(
    supabase.from('soldi_ricorrenze').select('*').eq('attiva', true).lte('prossima_data', dataOggi),
  );
  let creati = 0;
  for (const r of scadute) {
    const { date, prossima } = scadenze(r, dataOggi);
    if (date.length > 0) {
      const righe: NuovaRiga<'soldi_movimenti'>[] = date.map((data) => ({
        tipo: r.tipo,
        importo_cent: r.importo_cent,
        data,
        conto_id: r.conto_id,
        conto_arrivo_id: r.conto_arrivo_id,
        categoria_id: r.categoria_id,
        descrizione: r.descrizione,
        stato: 'da_confermare',
        origine: 'ricorrente',
        ricorrenza_id: r.id,
        data_prevista: data,
      }));
      await esegui(
        supabase
          .from('soldi_movimenti')
          .upsert(righe, { onConflict: 'ricorrenza_id,data_prevista', ignoreDuplicates: true }),
      );
      creati += righe.length;
    }
    if (prossima !== r.prossima_data)
      await esegui(
        supabase.from('soldi_ricorrenze').update({ prossima_data: prossima }).eq('id', r.id),
      );
  }
  return creati;
}

let generazione: Promise<number> | null = null;

/** All'apertura dell'app crea una volta i movimenti delle ricorrenze scadute. */
export function useGeneraRicorrenti() {
  const queryClient = useQueryClient();
  useEffect(() => {
    // Una sola volta per apertura; se fallisce (es. senza rete) si riprova alla prossima pagina.
    generazione ??= generaRicorrenti().catch(() => {
      generazione = null;
      return 0;
    });
    void generazione.then((creati) => {
      if (creati > 0) void queryClient.invalidateQueries({ queryKey: MODULO });
    });
  }, [queryClient]);
}

// ───────────── Fase 3: buste paga ─────────────

export type BustaPaga = Riga<'soldi_buste_paga'>;
export type Voce = { categoria_id: string; importo_cent: number; descrizione: string | null };

export function useBustePaga() {
  return useQuery({
    queryKey: [...MODULO, 'buste'],
    queryFn: () =>
      leggi(
        supabase
          .from('soldi_buste_paga')
          .select('*')
          .order('mese_riferimento', { ascending: false }),
      ),
  });
}

/** Le voci (entrate) di una busta. */
export function useVociBusta(id: string | null | undefined) {
  return useQuery({
    queryKey: [...MODULO, 'voci', id],
    enabled: schemaId.safeParse(id).success,
    queryFn: () =>
      leggi(
        supabase
          .from('soldi_movimenti')
          .select('*')
          .eq('busta_paga_id', id as string)
          .order('importo_cent', { ascending: false }),
      ),
  });
}

/** Busta e voci in un solo passo: il database controlla che le voci facciano il netto. */
export async function salvaBustaPaga(b: {
  id?: string;
  meseRiferimento: string;
  dataAccredito: string;
  contoId: string;
  nettoCent: number;
  nota: string;
  voci: Voce[];
}): Promise<string> {
  return leggi(
    supabase.rpc('soldi_salva_busta_paga', {
      p_id: b.id ?? crypto.randomUUID(),
      p_mese_riferimento: b.meseRiferimento,
      p_data_accredito: b.dataAccredito,
      p_conto_id: b.contoId,
      p_netto_cent: b.nettoCent,
      p_nota: b.nota,
      p_voci: b.voci,
    }),
  );
}

/** Le voci se ne vanno con la busta. */
export async function eliminaBustaPaga(id: string): Promise<void> {
  await esegui(supabase.from('soldi_buste_paga').delete().eq('id', id));
}

// ───────────── Fase 3: budget, obiettivi, quadrature ─────────────

export function useBudget() {
  return useQuery({
    queryKey: [...MODULO, 'budget'],
    queryFn: () => leggi(supabase.from('soldi_budget').select('*')),
  });
}

/** Con `id` cambia il budget già fissato per quel mese; senza, ne aggiunge uno nuovo da `valido_dal`. */
export async function salvaBudget({
  id,
  dati,
}: {
  id?: string;
  dati: NuovaRiga<'soldi_budget'>;
}): Promise<void> {
  if (id)
    await esegui(
      supabase
        .from('soldi_budget')
        .update({ importo_mensile_cent: dati.importo_mensile_cent })
        .eq('id', id),
    );
  else await esegui(supabase.from('soldi_budget').insert(dati));
}

export type Obiettivo = Riga<'soldi_obiettivi'>;

export function useObiettivi() {
  return useQuery({
    queryKey: [...MODULO, 'obiettivi'],
    queryFn: () => leggi(supabase.from('soldi_obiettivi').select('*').order('creato_il')),
  });
}

export async function salvaObiettivo({
  id,
  dati,
}: {
  id?: string;
  dati: NuovaRiga<'soldi_obiettivi'>;
}): Promise<void> {
  if (id) await esegui(supabase.from('soldi_obiettivi').update(dati).eq('id', id));
  else await esegui(supabase.from('soldi_obiettivi').insert(dati));
}

export type Quadratura = Riga<'soldi_quadrature'>;

export function useQuadrature() {
  return useQuery({
    queryKey: [...MODULO, 'quadrature'],
    queryFn: () =>
      leggi(supabase.from('soldi_quadrature').select('*').order('momento', { ascending: false })),
  });
}

/**
 * Registra una quadratura. Con `correzione`, prima crea il movimento che porta il saldo
 * dell'app a quello vero (categoria "Non registrato" di uscita o di entrata).
 */
export async function salvaQuadratura(q: {
  contoId: string;
  previstoCent: number;
  realeCent: number;
  correzione?: { categoriaId: string; data: string };
}): Promise<void> {
  const differenza = q.realeCent - q.previstoCent;
  let idCorrezione: string | null = null;
  if (q.correzione && differenza !== 0) {
    idCorrezione = crypto.randomUUID();
    await esegui(
      supabase.from('soldi_movimenti').insert({
        id: idCorrezione,
        tipo: differenza > 0 ? 'entrata' : 'uscita',
        importo_cent: Math.abs(differenza),
        data: q.correzione.data,
        conto_id: q.contoId,
        categoria_id: q.correzione.categoriaId,
        descrizione: 'Correzione dopo la quadratura',
        origine: 'quadratura',
      }),
    );
  }
  // shortcut: due inserimenti non atomici; se il secondo fallisce il saldo è giusto ma manca la riga nello storico.
  await esegui(
    supabase.from('soldi_quadrature').insert({
      conto_id: q.contoId,
      saldo_previsto_cent: q.previstoCent,
      saldo_reale_cent: q.realeCent,
      movimento_correzione_id: idCorrezione,
    }),
  );
}
