import { Link } from 'react-router-dom';
import { moduli } from '@/modules/registro';
import { Pagina } from '@/ui/Pagina';
import { SchermataVuota } from '@/ui/SchermataVuota';

const azioni = moduli.flatMap((m) => m.azioniRapide ?? []);

/** Il "+": raccoglie le azioni rapide che i moduli registrano (spesa, entrata, viaggio…). */
export function PaginaAggiungi() {
  return (
    <Pagina titolo="Aggiungi">
      {azioni.length === 0 ? (
        <SchermataVuota titolo="Niente da aggiungere, per ora">
          Spese, entrate e viaggi arriveranno con la Fase 2.
        </SchermataVuota>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {azioni.map(({ percorso, etichetta, icona: Icona }) => (
            <Link
              key={percorso}
              to={percorso}
              className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-bordo bg-superficie"
            >
              <Icona aria-hidden size={28} />
              {etichetta}
            </Link>
          ))}
        </div>
      )}
    </Pagina>
  );
}
