import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Pagina } from '@/ui/Pagina';
import { SchermataVuota } from '@/ui/SchermataVuota';
import { eliminaPreferito, riordina, usePreferiti, useScrittura } from '../dati';
import { formattaEuro } from '../logic/formati';
import { BottoneSposta } from '../ui/BottoneSposta';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaPreferiti() {
  return (
    <ConSoldiPronto>
      <Preferiti />
    </ConSoldiPronto>
  );
}

function Preferiti() {
  const preferiti = usePreferiti();
  const eliminazione = useScrittura(eliminaPreferito);
  const riordino = useScrittura(riordina);

  if (preferiti.isError)
    return (
      <Pagina titolo="Preferiti">
        <Errore errore={preferiti.error} riprova={() => void preferiti.refetch()} />
      </Pagina>
    );
  if (!preferiti.data) return <p className="p-6 text-tenue">Caricamento…</p>;
  const elenco = preferiti.data;

  function sposta(indice: number, verso: -1 | 1) {
    const ids = elenco.map((p) => p.id);
    const altro = ids[indice + verso];
    const questo = ids[indice];
    if (!altro || !questo) return;
    [ids[indice], ids[indice + verso]] = [altro, questo];
    riordino.mutate({ tabella: 'soldi_preferiti', ids });
  }

  return (
    <Pagina titolo="Preferiti">
      {elenco.length === 0 ? (
        <SchermataVuota titolo="Nessun preferito">
          Quando aggiungi una spesa che fai spesso, spunta &quot;Aggiungi anche ai preferiti&quot;:
          la ritrovi in cima al modulo, pronta con un tocco.
        </SchermataVuota>
      ) : (
        <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
          {elenco.map((p, i) => (
            <li key={p.id} className="flex items-center gap-1 pr-1 pl-4">
              <span className="min-w-0 flex-1 py-3">
                <span className="block truncate">{p.nome}</span>
                {p.importo_cent !== null && (
                  <span className="block text-sm text-tenue tabular-nums">
                    {formattaEuro(p.importo_cent)}
                  </span>
                )}
              </span>
              <BottoneSposta
                etichetta={`Sposta ${p.nome} su`}
                disabled={i === 0 || riordino.isPending}
                onClick={() => sposta(i, -1)}
              >
                <ArrowUp aria-hidden size={18} />
              </BottoneSposta>
              <BottoneSposta
                etichetta={`Sposta ${p.nome} giù`}
                disabled={i === elenco.length - 1 || riordino.isPending}
                onClick={() => sposta(i, 1)}
              >
                <ArrowDown aria-hidden size={18} />
              </BottoneSposta>
              <BottoneSposta
                etichetta={`Elimina ${p.nome}`}
                disabled={eliminazione.isPending}
                onClick={() => {
                  if (window.confirm(`Eliminare il preferito "${p.nome}"?`))
                    eliminazione.mutate(p.id);
                }}
              >
                <Trash2 aria-hidden size={18} />
              </BottoneSposta>
            </li>
          ))}
        </ul>
      )}
      {(eliminazione.isError || riordino.isError) && (
        <p role="alert" className="mt-2 text-sm text-uscita">
          {messaggioErrore(eliminazione.error ?? riordino.error)}
        </p>
      )}
    </Pagina>
  );
}
