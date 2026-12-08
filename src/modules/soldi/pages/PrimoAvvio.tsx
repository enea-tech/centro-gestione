import { useState, type ReactNode } from 'react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { preparaSoldi, useScrittura } from '../dati';
import { useImpostazioniSoldi } from '../impostazioni';
import { leggiImporto, oggi } from '../logic/formati';
import { categoriePredefinite } from '../logic/predefiniti';

/** Mostra le pagine Soldi solo dopo il primo avvio guidato. */
export function ConSoldiPronto({ children }: { children: ReactNode }) {
  const { lettura } = useImpostazioniSoldi();
  if (lettura.isPending) return <p className="p-6 text-tenue">Caricamento…</p>;
  if (lettura.isError)
    return (
      <Pagina titolo="Soldi">
        <Errore errore={lettura.error} riprova={() => lettura.refetch()} />
      </Pagina>
    );
  return lettura.data.primoAvvioCompletato ? children : <PrimoAvvio />;
}

export function Errore({ errore, riprova }: { errore: unknown; riprova: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-bordo p-4">
      <p className="text-uscita">{messaggioErrore(errore)}</p>
      <Pulsante variante="secondario" onClick={riprova}>
        Riprova
      </Pulsante>
    </div>
  );
}

// Vuoto vale 0: si può partire anche senza soldi su un conto.
function leggiSaldo(testo: string): number | null {
  return testo.trim() === '' || /^0+([.,]0*)?$/.test(testo.trim()) ? 0 : leggiImporto(testo);
}

const nomiCategorie = categoriePredefinite(() => '').filter((c) => !c.padre_id);

function PrimoAvvio() {
  const [passo, setPasso] = useState(1);
  const [carta, setCarta] = useState('');
  const [contanti, setContanti] = useState('');
  const [giornoPaga, setGiornoPaga] = useState(27);
  const { lettura, salvataggio } = useImpostazioniSoldi();
  const preparazione = useScrittura(preparaSoldi);

  const cartaCent = leggiSaldo(carta);
  const contantiCent = leggiSaldo(contanti);
  const inCorso = preparazione.isPending || salvataggio.isPending;
  const errore = preparazione.error ?? salvataggio.error;

  async function inizia() {
    if (cartaCent === null || contantiCent === null || !lettura.data) return;
    await preparazione.mutateAsync({ cartaCent, contantiCent, data: oggi() });
    await salvataggio.mutateAsync({ ...lettura.data, giornoPaga, primoAvvioCompletato: true });
  }

  return (
    <Pagina titolo="Benvenuto nei Soldi">
      <p className="mb-6 text-sm text-tenue">Passo {passo} di 3</p>

      {passo === 1 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">I tuoi conti</h2>
          <p className="text-sm text-tenue">
            Scrivi quanti soldi hai <strong>oggi</strong>. Da qui in avanti l&apos;app calcola il
            saldo da sola con i movimenti che registri.
          </p>
          <Campo
            etichetta="Carta prepagata (€)"
            inputMode="decimal"
            placeholder="0,00"
            value={carta}
            onChange={(e) => setCarta(e.target.value)}
            aria-invalid={cartaCent === null}
          />
          <Campo
            etichetta="Contanti (€)"
            inputMode="decimal"
            placeholder="0,00"
            value={contanti}
            onChange={(e) => setContanti(e.target.value)}
            aria-invalid={contantiCent === null}
          />
          {(cartaCent === null || contantiCent === null) && (
            <p role="alert" className="text-sm text-uscita">
              Scrivi un importo valido, per esempio 125,50.
            </p>
          )}
          <Pulsante
            disabled={cartaCent === null || contantiCent === null}
            onClick={() => setPasso(2)}
          >
            Avanti
          </Pulsante>
        </section>
      )}

      {passo === 2 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Giorno di paga</h2>
          <p className="text-sm text-tenue">
            Il giorno del mese in cui arriva lo stipendio. Se cade di sabato o domenica, l&apos;app
            lo anticipa al venerdì.
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-tenue">Giorno</span>
            <select
              value={giornoPaga}
              onChange={(e) => setGiornoPaga(Number(e.target.value))}
              className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
            >
              {Array.from({ length: 31 }, (_, i) => i + 1).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Pulsante variante="secondario" onClick={() => setPasso(1)}>
              Indietro
            </Pulsante>
            <Pulsante onClick={() => setPasso(3)}>Avanti</Pulsante>
          </div>
        </section>
      )}

      {passo === 3 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Categorie</h2>
          <p className="text-sm text-tenue">
            Partiamo da queste. Potrai rinominarle, aggiungerne, ordinarle o archiviarle quando vuoi
            da Altro → Categorie.
          </p>
          {(['uscita', 'entrata'] as const).map((tipo) => (
            <div key={tipo}>
              <h3 className="mb-1 text-sm font-semibold text-tenue uppercase">
                {tipo === 'uscita' ? 'Spese' : 'Entrate'}
              </h3>
              <p className="text-sm">
                {nomiCategorie
                  .filter((c) => c.tipo === tipo)
                  .map((c) => c.nome)
                  .join(' · ')}
              </p>
            </div>
          ))}
          {errore && (
            <p role="alert" className="text-sm text-uscita">
              {messaggioErrore(errore)}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Pulsante variante="secondario" disabled={inCorso} onClick={() => setPasso(2)}>
              Indietro
            </Pulsante>
            <Pulsante
              disabled={inCorso || !lettura.data}
              onClick={() => inizia().catch(() => undefined)}
            >
              {inCorso ? 'Preparo…' : 'Inizia'}
            </Pulsante>
          </div>
        </section>
      )}
    </Pagina>
  );
}
