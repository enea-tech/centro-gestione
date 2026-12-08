import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { ModificaRiga, NuovaRiga, Riga } from '@/core/database.types';
import { supabase } from '@/core/supabase';
import { limitiMese } from './logic/formati';
import type { Movimento } from './logic/movimenti';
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
  return useQuery({
    queryKey: [...MODULO, 'movimenti', mese],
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

/** Elimina un movimento (e le sue righe figlie). Restituisce le righe per poterle rimettere con "Annulla". */
export async function eliminaMovimento(id: string): Promise<Movimento[]> {
  const sicuro = schemaId.parse(id);
  const righe = await leggi(
    supabase
      .from('soldi_movimenti')
      .select('*')
      .or(`id.eq.${sicuro},movimento_padre_id.eq.${sicuro}`),
  );
  await esegui(supabase.from('soldi_movimenti').delete().eq('id', sicuro));
  // Prima il movimento, poi i figli che lo puntano.
  return [...righe.filter((r) => r.id === sicuro), ...righe.filter((r) => r.id !== sicuro)];
}

export async function ripristinaMovimenti(righe: Movimento[]): Promise<void> {
  await esegui(supabase.from('soldi_movimenti').insert(righe));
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
