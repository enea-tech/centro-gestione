import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { aggiornaConto, creaConto, riordina, useConti, useSaldi, useScrittura } from '../dati';
import {
  contiAttivi,
  saldiPerConto,
  saldoTotale,
  TIPI_CONTO,
  type Conto,
  type TipoConto,
} from '../logic/conti';
import { formattaData, formattaEuro, importoPerCampo, leggiSaldo, oggi } from '../logic/formati';
import { Bollino } from '../ui/Bollino';
import { BottoneSposta } from '../ui/BottoneSposta';
import { SceltaAspetto } from '../ui/SceltaAspetto';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaConti() {
  return (
    <ConSoldiPronto>
      <Conti />
    </ConSoldiPronto>
  );
}

function Conti() {
  const conti = useConti();
  const saldi = useSaldi();
  const [aperto, setAperto] = useState<string | null>(null);
  const riordino = useScrittura(riordina);

  if (conti.isError || saldi.isError)
    return (
      <Pagina titolo="Conti">
        <Errore
          errore={conti.error ?? saldi.error}
          riprova={() => {
            void conti.refetch();
            void saldi.refetch();
          }}
        />
      </Pagina>
    );
  if (!conti.data || !saldi.data) return <p className="p-6 text-tenue">Caricamento…</p>;

  const attivi = contiAttivi(conti.data);
  const archiviati = conti.data.filter((c) => c.archiviato);
  const perConto = saldiPerConto(saldi.data);

  function sposta(indice: number, verso: -1 | 1) {
    const ids = attivi.map((c) => c.id);
    const altro = ids[indice + verso];
    const questo = ids[indice];
    if (!altro || !questo) return;
    [ids[indice], ids[indice + verso]] = [altro, questo];
    riordino.mutate({ tabella: 'soldi_conti', ids });
  }

  const riga = (c: Conto, indice?: number) => {
    const saldo = perConto.get(c.id);
    return (
      <li key={c.id}>
        <div className="flex items-center gap-1 pr-1">
          <button
            type="button"
            aria-expanded={aperto === c.id}
            onClick={() => setAperto(aperto === c.id ? null : c.id)}
            className="flex min-h-14 flex-1 items-center gap-3 px-3 py-2 text-left"
          >
            <Bollino nomeIcona={c.icona} nomeColore={c.colore} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{c.nome}</span>
              <span className="block text-sm text-tenue">
                {TIPI_CONTO[c.tipo as TipoConto] ?? c.tipo}
                {!c.incluso_nel_totale && ' · fuori dal totale'}
              </span>
            </span>
            <span className="text-right tabular-nums">
              <span className="block font-semibold">{formattaEuro(saldo?.attuale ?? 0)}</span>
              {saldo && saldo.previsto !== saldo.attuale && (
                <span className="block text-xs text-tenue">
                  previsto {formattaEuro(saldo.previsto)}
                </span>
              )}
            </span>
          </button>
          {indice !== undefined && (
            <>
              <BottoneSposta
                etichetta={`Sposta ${c.nome} su`}
                disabled={indice === 0 || riordino.isPending}
                onClick={() => sposta(indice, -1)}
              >
                <ArrowUp aria-hidden size={18} />
              </BottoneSposta>
              <BottoneSposta
                etichetta={`Sposta ${c.nome} giù`}
                disabled={indice === attivi.length - 1 || riordino.isPending}
                onClick={() => sposta(indice, 1)}
              >
                <ArrowDown aria-hidden size={18} />
              </BottoneSposta>
            </>
          )}
        </div>
        {aperto === c.id && <ModuloConto conto={c} onFine={() => setAperto(null)} />}
      </li>
    );
  };

  return (
    <Pagina titolo="Conti">
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-bordo bg-superficie px-4 py-3">
        <span className="text-sm text-tenue">Totale</span>
        <span className="text-lg font-semibold tabular-nums">
          {formattaEuro(saldoTotale(conti.data, saldi.data))}
        </span>
      </div>

      <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
        {attivi.map((c, i) => riga(c, i))}
      </ul>
      {riordino.isError && (
        <p role="alert" className="mt-2 text-sm text-uscita">
          {messaggioErrore(riordino.error)}
        </p>
      )}

      {aperto === 'nuovo' ? (
        <div className="mt-4 rounded-2xl border border-bordo bg-superficie">
          <ModuloConto onFine={() => setAperto(null)} />
        </div>
      ) : (
        <Pulsante
          variante="secondario"
          className="mt-4 flex w-full items-center justify-center gap-2"
          onClick={() => setAperto('nuovo')}
        >
          <Plus aria-hidden size={18} /> Nuovo conto
        </Pulsante>
      )}

      {archiviati.length > 0 && (
        <details className="mt-6">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-tenue">
            Archiviati ({archiviati.length})
          </summary>
          <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
            {archiviati.map((c) => riga(c))}
          </ul>
        </details>
      )}
    </Pagina>
  );
}

function ModuloConto({ conto, onFine }: { conto?: Conto; onFine: () => void }) {
  const [nome, setNome] = useState(conto?.nome ?? '');
  const [tipo, setTipo] = useState<string>(conto?.tipo ?? 'conto_corrente');
  const [saldo, setSaldo] = useState(conto ? importoPerCampo(conto.saldo_iniziale_cent) : '');
  const [data, setData] = useState(conto?.data_saldo_iniziale ?? oggi());
  const [aspetto, setAspetto] = useState({
    icona: conto?.icona ?? 'wallet',
    colore: conto?.colore ?? 'slate',
  });
  const [incluso, setIncluso] = useState(conto?.incluso_nel_totale ?? true);
  const [errore, setErrore] = useState<string | null>(null);
  const creazione = useScrittura(creaConto);
  const modifica = useScrittura(aggiornaConto);
  const inCorso = creazione.isPending || modifica.isPending;
  const erroreServer = creazione.error ?? modifica.error;

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const saldoCent = leggiSaldo(saldo);
    if (!nome.trim()) return setErrore('Scrivi il nome del conto.');
    if (saldoCent === null) return setErrore('Saldo non valido, per esempio 125,50.');
    const dati = {
      nome: nome.trim().slice(0, 60),
      tipo,
      saldo_iniziale_cent: saldoCent,
      data_saldo_iniziale: data,
      icona: aspetto.icona,
      colore: aspetto.colore,
      incluso_nel_totale: incluso,
    };
    try {
      if (conto) await modifica.mutateAsync({ id: conto.id, dati });
      else await creazione.mutateAsync({ ...dati, ordine: 999 });
      onFine();
    } catch {
      // il messaggio lo mostra la mutazione
    }
  }

  function archivia() {
    if (!conto) return;
    modifica.mutate(
      { id: conto.id, dati: { archiviato: !conto.archiviato } },
      { onSuccess: onFine },
    );
  }

  return (
    <form onSubmit={salva} className="flex flex-col gap-4 border-t border-bordo p-4" noValidate>
      <Campo
        etichetta="Nome"
        maxLength={60}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-tenue">Tipo</span>
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
        >
          {Object.entries(TIPI_CONTO).map(([valore, etichetta]) => (
            <option key={valore} value={valore}>
              {etichetta}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Campo
          etichetta="Saldo iniziale (€)"
          inputMode="decimal"
          placeholder="0,00"
          value={saldo}
          onChange={(e) => setSaldo(e.target.value)}
        />
        <Campo
          etichetta="Alla data"
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
        />
      </div>
      <p className="-mt-2 text-xs text-tenue">
        Contano i movimenti dal {formattaData(data || oggi())} in poi.
      </p>
      <SceltaAspetto
        icona={aspetto.icona}
        colore={aspetto.colore}
        onChange={(scelta) => setAspetto({ ...aspetto, ...scelta })}
      />
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={incluso}
          onChange={(e) => setIncluso(e.target.checked)}
        />
        Conta nel totale
      </label>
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
      {conto && (
        <Pulsante variante="pericolo" disabled={inCorso} onClick={archivia}>
          {conto.archiviato ? 'Riattiva il conto' : 'Archivia il conto'}
        </Pulsante>
      )}
    </form>
  );
}
