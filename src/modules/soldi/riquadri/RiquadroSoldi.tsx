import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useConti, useGeneraRicorrenti, useSaldi } from '../dati';
import { useImpostazioniSoldi } from '../impostazioni';
import { contiAttivi, saldiPerConto, saldoTotale } from '../logic/conti';
import { formattaEuro } from '../logic/formati';
import { Bollino } from '../ui/Bollino';

/** Riquadro della Home: quanti soldi ho e dove sono. */
export default function RiquadroSoldi() {
  const { lettura } = useImpostazioniSoldi();
  const conti = useConti();
  const saldi = useSaldi();
  useGeneraRicorrenti();
  const classe = 'block rounded-2xl border border-bordo bg-superficie p-4';

  if (lettura.data && !lettura.data.primoAvvioCompletato)
    return (
      <Link to="/soldi/movimenti" className={`${classe} flex items-center justify-between`}>
        <span>
          <span className="block font-semibold">Soldi</span>
          <span className="text-sm text-tenue">Inizia: crea i conti con il saldo di oggi</span>
        </span>
        <ChevronRight aria-hidden className="text-tenue" />
      </Link>
    );
  if (!conti.data || !saldi.data)
    return (
      <div className={classe}>
        <span className="font-semibold">Soldi</span>
        <p className="text-sm text-tenue">
          {conti.isError || saldi.isError ? 'Saldi non disponibili ora.' : 'Caricamento…'}
        </p>
      </div>
    );

  const perConto = saldiPerConto(saldi.data);
  return (
    <Link to="/soldi/conti" className={classe}>
      <span className="flex items-baseline justify-between">
        <span className="font-semibold">Soldi</span>
        <span className="text-2xl font-bold tabular-nums">
          {formattaEuro(saldoTotale(conti.data, saldi.data))}
        </span>
      </span>
      <span className="mt-3 flex flex-col gap-2">
        {contiAttivi(conti.data).map((c) => (
          <span key={c.id} className="flex items-center gap-3 text-sm">
            <Bollino nomeIcona={c.icona} nomeColore={c.colore} />
            <span className="flex-1">{c.nome}</span>
            <span className="tabular-nums">{formattaEuro(perConto.get(c.id)?.attuale ?? 0)}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
