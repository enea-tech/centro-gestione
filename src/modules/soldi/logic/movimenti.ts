import type { Riga } from '@/core/database.types';
import { importoPerCampo } from './formati';

export type Movimento = Riga<'soldi_movimenti'>;
export type Categoria = Riga<'soldi_categorie'>;
export type TipoMovimento = 'uscita' | 'entrata' | 'trasferimento';

/** Quanto un movimento sposta il totale di entrate e uscite. I trasferimenti non contano mai. */
export function effetto(m: Pick<Movimento, 'tipo' | 'importo_cent'>): number {
  if (m.tipo === 'entrata') return m.importo_cent;
  if (m.tipo === 'uscita') return -m.importo_cent;
  return 0;
}

/** Ordine della lista: giorno, poi ora, poi inserimento; il più recente prima. */
export function piuRecentePrima(a: Movimento, b: Movimento): number {
  return (
    b.data.localeCompare(a.data) ||
    (b.ora ?? '').localeCompare(a.ora ?? '') ||
    b.creato_il.localeCompare(a.creato_il)
  );
}

export type Giorno = { data: string; movimenti: Movimento[]; totaleCent: number };

/** Lista raggruppata per giorno, con il totale del giorno (solo movimenti confermati). */
export function raggruppaPerGiorno(movimenti: Movimento[]): Giorno[] {
  const giorni: Giorno[] = [];
  for (const m of [...movimenti].sort(piuRecentePrima)) {
    let giorno = giorni.at(-1);
    if (giorno?.data !== m.data) {
      giorno = { data: m.data, movimenti: [], totaleCent: 0 };
      giorni.push(giorno);
    }
    giorno.movimenti.push(m);
    if (m.stato === 'confermato') giorno.totaleCent += effetto(m);
  }
  return giorni;
}

/** Entrate e uscite confermate di un insieme di movimenti (es. il mese mostrato). */
export function totali(movimenti: Movimento[]): { entrateCent: number; usciteCent: number } {
  let entrateCent = 0;
  let usciteCent = 0;
  for (const m of movimenti) {
    if (m.stato !== 'confermato') continue;
    if (m.tipo === 'entrata') entrateCent += m.importo_cent;
    if (m.tipo === 'uscita') usciteCent += m.importo_cent;
  }
  return { entrateCent, usciteCent };
}

export type Filtri = {
  testo?: string;
  tipo?: TipoMovimento;
  contoId?: string;
  /** Una categoria comprende anche le sue sottocategorie. */
  categoriaId?: string;
  tag?: string;
};

/** Minuscole e senza accenti: "caffè" si trova anche scrivendo "caffe". */
export function normalizza(testo: string): string {
  return testo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function filtraMovimenti(
  movimenti: Movimento[],
  filtri: Filtri,
  categorie: Categoria[],
): Movimento[] {
  const perId = new Map(categorie.map((c) => [c.id, c]));
  const cerca = normalizza(filtri.testo ?? '');
  return movimenti.filter((m) => {
    if (filtri.tipo && m.tipo !== filtri.tipo) return false;
    if (filtri.contoId && m.conto_id !== filtri.contoId && m.conto_arrivo_id !== filtri.contoId)
      return false;
    if (filtri.tag && !m.tag.includes(filtri.tag)) return false;
    const categoria = m.categoria_id ? perId.get(m.categoria_id) : undefined;
    if (
      filtri.categoriaId &&
      categoria?.id !== filtri.categoriaId &&
      categoria?.padre_id !== filtri.categoriaId
    )
      return false;
    if (!cerca) return true;
    const madre = categoria?.padre_id ? perId.get(categoria.padre_id) : undefined;
    const dove = [
      m.descrizione,
      m.nota,
      m.controparte,
      ...m.tag,
      categoria?.nome,
      madre?.nome,
      importoPerCampo(m.importo_cent),
    ];
    return dove.some((v) => v && normalizza(v).includes(cerca));
  });
}

/** Tutti i tag usati, in ordine alfabetico (per il filtro). */
export function tagUsati(movimenti: Movimento[]): string[] {
  return [...new Set(movimenti.flatMap((m) => m.tag))].sort((a, b) => a.localeCompare(b, 'it'));
}

// Valore più frequente; a parità vince il primo incontrato, cioè il più recente.
function piuUsato(valori: (string | null)[]): string | undefined {
  const conteggi = new Map<string, number>();
  for (const v of valori) if (v) conteggi.set(v, (conteggi.get(v) ?? 0) + 1);
  let migliore: string | undefined;
  let massimo = 0;
  for (const [v, n] of conteggi) {
    if (n > massimo) [migliore, massimo] = [v, n];
  }
  return migliore;
}

/** Solo i movimenti inseriti da Enea (niente commissioni automatiche), dal più recente. */
function inseritiDaEnea(recenti: Movimento[]): Movimento[] {
  return recenti
    .filter((m) => !m.movimento_padre_id)
    .sort((a, b) => b.creato_il.localeCompare(a.creato_il));
}

/**
 * Conto e categoria proposti nell'aggiunta rapida: i più usati negli ultimi 30 movimenti di quel tipo.
 * Se non c'è storico, restano vuoti e decide l'interfaccia (primo conto, prima categoria).
 */
export function proposta(
  recenti: Movimento[],
  tipo: TipoMovimento,
): { contoId?: string; contoArrivoId?: string; categoriaId?: string } {
  const stessoTipo = inseritiDaEnea(recenti)
    .filter((m) => m.tipo === tipo)
    .slice(0, 30);
  return {
    contoId: piuUsato(stessoTipo.map((m) => m.conto_id)),
    contoArrivoId: piuUsato(stessoTipo.map((m) => m.conto_arrivo_id)),
    categoriaId: piuUsato(stessoTipo.map((m) => m.categoria_id)),
  };
}

/** Il movimento da copiare con "Ripeti l'ultima". */
export function ultimoDaRipetere(recenti: Movimento[]): Movimento | undefined {
  return inseritiDaEnea(recenti)[0];
}

/** Categorie attive di un tipo (nessuna per i trasferimenti), le più usate di recente per prime (le altre nell'ordine scelto da Enea). */
export function categoriePerUso(
  categorie: Categoria[],
  recenti: Movimento[],
  tipo: TipoMovimento,
): Categoria[] {
  const uso = new Map<string, number>();
  for (const m of inseritiDaEnea(recenti).slice(0, 100))
    if (m.categoria_id) uso.set(m.categoria_id, (uso.get(m.categoria_id) ?? 0) + 1);
  // sort è stabile: a parità di uso resta l'ordine dell'albero.
  return alberoCategorie(categorie.filter((c) => c.tipo === tipo && !c.archiviata))
    .flatMap(({ categoria, figlie }) => [categoria, ...figlie])
    .sort((a, b) => (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0));
}

export type RamoCategoria = { categoria: Categoria; figlie: Categoria[] };

/** Categorie in due livelli, ordinate per "ordine" e poi per nome. */
export function alberoCategorie(categorie: Categoria[]): RamoCategoria[] {
  const perOrdine = (a: Categoria, b: Categoria) =>
    a.ordine - b.ordine || a.nome.localeCompare(b.nome, 'it');
  return categorie
    .filter((c) => !c.padre_id)
    .sort(perOrdine)
    .map((categoria) => ({
      categoria,
      figlie: categorie.filter((c) => c.padre_id === categoria.id).sort(perOrdine),
    }));
}

/** "Lavoro › Attrezzi" per una sottocategoria, "Lavoro" per una categoria. */
export function nomeCompleto(categoria: Categoria, categorie: Categoria[]): string {
  const madre = categoria.padre_id ? categorie.find((c) => c.id === categoria.padre_id) : undefined;
  return madre ? `${madre.nome} › ${categoria.nome}` : categoria.nome;
}
