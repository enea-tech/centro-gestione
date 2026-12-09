import { Link } from 'react-router-dom';
import { Bell, ChevronRight, Wallet } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import {
  confermaMovimento,
  useBustePaga,
  useDaConfermare,
  useQuadrature,
  useScrittura,
} from '../dati';
import { useImpostazioniSoldi } from '../impostazioni';
import { saldoTotale, type Conto, type Saldo } from '../logic/conti';
import { bustaDaProporre } from '../logic/controllo';
import { aggiungiGiorni, formattaData, formattaEuro, nomeMese, oggi } from '../logic/formati';
import { effetto, nomeCompleto, type Categoria } from '../logic/movimenti';
import { useInEliminazione } from '../ui/eliminazioni';

const classeAvviso =
  'mb-3 flex min-h-11 items-center gap-3 rounded-2xl border border-accento bg-superficie px-4 py-3 text-sm';

/** In cima alla lista: busta paga da registrare, promemoria quadratura, movimenti da confermare. */
export function DaFare({
  conti,
  saldi,
  categorie,
}: {
  conti: Conto[];
  saldi: Saldo[];
  categorie: Categoria[];
}) {
  const dataOggi = oggi();
  const { lettura } = useImpostazioniSoldi();
  const buste = useBustePaga();
  const quadrature = useQuadrature();
  const daConfermare = useDaConfermare();
  const conferma = useScrittura(confermaMovimento);
  const nascosti = useInEliminazione();

  const impostazioni = lettura.data;
  const inizioConti = conti.map((c) => c.data_saldo_iniziale).sort()[0] ?? dataOggi;
  const busta =
    impostazioni && buste.data
      ? bustaDaProporre(
          dataOggi,
          impostazioni.giornoPaga,
          buste.data.map((b) => b.mese_riferimento),
          inizioConti,
        )
      : null;
  const ultima = quadrature.data?.[0];
  const quadraturaDaFare =
    impostazioni?.promemoriaQuadratura &&
    quadrature.data &&
    (!ultima || aggiungiGiorni(oggi(new Date(ultima.momento)), 7) <= dataOggi);
  const sospesi = (daConfermare.data ?? []).filter((m) => !nascosti.has(m.id));
  const nomeConto = (id: string) => conti.find((c) => c.id === id)?.nome ?? '?';

  return (
    <>
      {busta && (
        <Link to={`/soldi/busta?mese=${busta}`} className={classeAvviso}>
          <Wallet aria-hidden size={20} className="text-accento" />
          <span className="flex-1">
            È arrivato lo stipendio? Registra la busta paga di {nomeMese(busta.slice(0, 7))}.
          </span>
          <ChevronRight aria-hidden size={18} className="text-tenue" />
        </Link>
      )}
      {quadraturaDaFare && (
        <Link to="/soldi/quadratura" className={classeAvviso}>
          <Bell aria-hidden size={20} className="text-accento" />
          <span className="flex-1">
            È passata una settimana: conta i contanti e controlla la carta.
          </span>
          <ChevronRight aria-hidden size={18} className="text-tenue" />
        </Link>
      )}
      {sospesi.length > 0 && (
        <section className="mb-4" aria-labelledby="da-confermare">
          <h2 id="da-confermare" className="mb-1 flex justify-between px-1 text-sm text-tenue">
            <span>Da confermare ({sospesi.length})</span>
            <span className="tabular-nums">
              Saldo previsto {formattaEuro(saldoTotale(conti, saldi, 'previsto'))}
            </span>
          </h2>
          <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-dashed border-bordo bg-superficie">
            {sospesi.map((m) => {
              const categoria = categorie.find((c) => c.id === m.categoria_id);
              const importo = effetto(m);
              return (
                <li key={m.id} className="flex items-center gap-2 pr-2">
                  <Link
                    to={`/soldi/nuovo?modifica=${m.id}`}
                    className="flex min-h-14 min-w-0 flex-1 flex-col justify-center px-3 py-2"
                  >
                    <span className="truncate">
                      {m.descrizione ??
                        (categoria ? nomeCompleto(categoria, categorie) : 'Trasferimento')}
                    </span>
                    <span className="truncate text-sm text-tenue">
                      {formattaData(m.data)} · {nomeConto(m.conto_id)} ·{' '}
                      <span className="tabular-nums">
                        {formattaEuro(importo === 0 ? m.importo_cent : importo)}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    disabled={conferma.isPending}
                    onClick={() => conferma.mutate(m.id)}
                    className="min-h-11 rounded-xl bg-accento px-3 text-sm font-medium text-white disabled:opacity-50 dark:text-sfondo"
                  >
                    Conferma
                  </button>
                </li>
              );
            })}
          </ul>
          {conferma.isError && (
            <p role="alert" className="mt-2 text-sm text-uscita">
              {messaggioErrore(conferma.error)}
            </p>
          )}
        </section>
      )}
    </>
  );
}
