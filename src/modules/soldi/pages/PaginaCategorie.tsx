import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import {
  aggiornaCategoria,
  creaCategoria,
  eliminaCategoria,
  riordina,
  useCategorie,
  useScrittura,
} from '../dati';
import { alberoCategorie, type Categoria } from '../logic/movimenti';
import { Bollino } from '../ui/Bollino';
import { BottoneSposta } from '../ui/BottoneSposta';
import { SceltaAspetto } from '../ui/SceltaAspetto';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

type Tipo = 'uscita' | 'entrata';

export default function PaginaCategorie() {
  return (
    <ConSoldiPronto>
      <Categorie />
    </ConSoldiPronto>
  );
}

function Categorie() {
  const categorie = useCategorie();
  const [tipo, setTipo] = useState<Tipo>('uscita');
  const [aperta, setAperta] = useState<string | null>(null);
  const riordino = useScrittura(riordina);

  if (categorie.isError)
    return (
      <Pagina titolo="Categorie">
        <Errore errore={categorie.error} riprova={() => void categorie.refetch()} />
      </Pagina>
    );
  if (!categorie.data) return <p className="p-6 text-tenue">Caricamento…</p>;

  const tutte = categorie.data;
  const delTipo = tutte.filter((c) => c.tipo === tipo);
  const albero = alberoCategorie(delTipo.filter((c) => !c.archiviata));
  const archiviate = delTipo.filter((c) => c.archiviata);

  function sposta(fratelli: Categoria[], indice: number, verso: -1 | 1) {
    const ids = fratelli.map((c) => c.id);
    const altro = ids[indice + verso];
    const questa = ids[indice];
    if (!altro || !questa) return;
    [ids[indice], ids[indice + verso]] = [altro, questa];
    riordino.mutate({ tabella: 'soldi_categorie', ids });
  }

  const riga = (c: Categoria, fratelli?: Categoria[], indice = 0, figlia = false) => (
    <li key={c.id}>
      <div className={`flex items-center gap-1 pr-1 ${figlia ? 'pl-8' : ''}`}>
        <button
          type="button"
          aria-expanded={aperta === c.id}
          onClick={() => setAperta(aperta === c.id ? null : c.id)}
          className="flex min-h-12 flex-1 items-center gap-3 px-3 py-1.5 text-left"
        >
          <Bollino nomeIcona={c.icona} nomeColore={c.colore} />
          <span className="min-w-0 flex-1 truncate">{c.nome}</span>
          {c.chiave_sistema && <span className="text-xs text-tenue">di sistema</span>}
        </button>
        {fratelli && (
          <>
            <BottoneSposta
              etichetta={`Sposta ${c.nome} su`}
              disabled={indice === 0 || riordino.isPending}
              onClick={() => sposta(fratelli, indice, -1)}
            >
              <ArrowUp aria-hidden size={18} />
            </BottoneSposta>
            <BottoneSposta
              etichetta={`Sposta ${c.nome} giù`}
              disabled={indice === fratelli.length - 1 || riordino.isPending}
              onClick={() => sposta(fratelli, indice, 1)}
            >
              <ArrowDown aria-hidden size={18} />
            </BottoneSposta>
          </>
        )}
      </div>
      {aperta === c.id && (
        <ModuloCategoria categoria={c} tutte={tutte} tipo={tipo} onFine={() => setAperta(null)} />
      )}
    </li>
  );

  const madri = albero.map((r) => r.categoria);

  return (
    <Pagina titolo="Categorie">
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-bordo/50 p-1">
        {(['uscita', 'entrata'] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tipo === t}
            onClick={() => {
              setTipo(t);
              setAperta(null);
            }}
            className={`min-h-11 rounded-lg text-sm font-medium ${tipo === t ? 'bg-superficie font-semibold shadow-sm ring-1 ring-bordo' : 'text-tenue'}`}
          >
            {t === 'uscita' ? 'Spese' : 'Entrate'}
          </button>
        ))}
      </div>

      <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
        {albero.map(({ categoria, figlie }, i) => [
          riga(categoria, madri, i),
          ...figlie.map((f, j) => riga(f, figlie, j, true)),
        ])}
      </ul>
      {riordino.isError && (
        <p role="alert" className="mt-2 text-sm text-uscita">
          {messaggioErrore(riordino.error)}
        </p>
      )}

      {aperta === 'nuova' ? (
        <div className="mt-4 rounded-2xl border border-bordo bg-superficie">
          <ModuloCategoria tutte={tutte} tipo={tipo} onFine={() => setAperta(null)} />
        </div>
      ) : (
        <Pulsante
          variante="secondario"
          className="mt-4 flex w-full items-center justify-center gap-2"
          onClick={() => setAperta('nuova')}
        >
          <Plus aria-hidden size={18} /> Nuova categoria
        </Pulsante>
      )}

      {archiviate.length > 0 && (
        <details className="mt-6">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-tenue">
            Archiviate ({archiviate.length})
          </summary>
          <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
            {archiviate.map((c) => riga(c))}
          </ul>
        </details>
      )}
    </Pagina>
  );
}

function ModuloCategoria({
  categoria,
  tutte,
  tipo,
  onFine,
}: {
  categoria?: Categoria;
  tutte: Categoria[];
  tipo: Tipo;
  onFine: () => void;
}) {
  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [padreId, setPadreId] = useState(categoria?.padre_id ?? '');
  const [aspetto, setAspetto] = useState({
    icona: categoria?.icona ?? 'tag',
    colore: categoria?.colore ?? 'slate',
  });
  const [errore, setErrore] = useState<string | null>(null);
  const creazione = useScrittura(creaCategoria);
  const modifica = useScrittura(aggiornaCategoria);
  const eliminazione = useScrittura(eliminaCategoria);
  const inCorso = creazione.isPending || modifica.isPending || eliminazione.isPending;
  const erroreServer = creazione.error ?? modifica.error;

  const haFiglie = Boolean(categoria && tutte.some((c) => c.padre_id === categoria.id));
  // Due livelli al massimo: la madre può essere solo una categoria principale, attiva, dello stesso tipo.
  const madriPossibili = tutte.filter(
    (c) => c.tipo === tipo && !c.padre_id && !c.archiviata && c.id !== categoria?.id,
  );

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    if (!nome.trim()) return setErrore('Scrivi il nome della categoria.');
    const dati = {
      nome: nome.trim().slice(0, 40),
      padre_id: padreId || null,
      icona: aspetto.icona,
      colore: aspetto.colore,
    };
    try {
      if (categoria) await modifica.mutateAsync({ id: categoria.id, dati });
      else await creazione.mutateAsync({ ...dati, tipo, ordine: 999 });
      onFine();
    } catch {
      // il messaggio lo mostra la mutazione
    }
  }

  function archivia() {
    if (!categoria) return;
    modifica.mutate(
      { id: categoria.id, dati: { archiviata: !categoria.archiviata } },
      { onSuccess: onFine },
    );
  }

  function elimina() {
    if (!categoria || !window.confirm(`Eliminare la categoria "${categoria.nome}"?`)) return;
    eliminazione.mutate(categoria.id, {
      onSuccess: onFine,
      onError: (e) =>
        setErrore(
          (e as { code?: string }).code === '23503'
            ? 'È già usata da qualche movimento o sottocategoria: puoi archiviarla.'
            : messaggioErrore(e),
        ),
    });
  }

  return (
    <form onSubmit={salva} className="flex flex-col gap-4 border-t border-bordo p-4" noValidate>
      <Campo
        etichetta="Nome"
        maxLength={40}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      {!haFiglie && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-tenue">Dentro a</span>
          <select
            value={padreId}
            onChange={(e) => setPadreId(e.target.value)}
            className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
          >
            <option value="">Nessuna (categoria principale)</option>
            {madriPossibili.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <SceltaAspetto
        icona={aspetto.icona}
        colore={aspetto.colore}
        onChange={(scelta) => setAspetto({ ...aspetto, ...scelta })}
      />
      {(errore ?? erroreServer) && (
        <p role="alert" className="text-sm text-uscita">
          {errore ?? messaggioErrore(erroreServer)}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Pulsante variante="secondario" onClick={onFine}>
          Chiudi
        </Pulsante>
        <Pulsante type="submit" disabled={inCorso}>
          {inCorso ? 'Salvo…' : 'Salva'}
        </Pulsante>
      </div>
      {categoria &&
        (categoria.chiave_sistema ? (
          <p className="text-xs text-tenue">
            È una categoria di sistema: puoi rinominarla, ma non archiviarla né eliminarla.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Pulsante variante="secondario" disabled={inCorso} onClick={archivia}>
              {categoria.archiviata ? 'Ripristina' : 'Archivia'}
            </Pulsante>
            <Pulsante variante="pericolo" disabled={inCorso} onClick={elimina}>
              Elimina
            </Pulsante>
          </div>
        ))}
    </form>
  );
}
