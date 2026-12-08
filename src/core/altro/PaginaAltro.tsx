import { Link } from 'react-router-dom';
import { ChevronRight, Settings } from 'lucide-react';
import { moduli } from '@/modules/registro';
import { Pagina } from '@/ui/Pagina';

type Riga = { percorso: string; titolo: string; Icona: typeof Settings };

const righe: Riga[] = [
  ...moduli.flatMap((m) =>
    m.pagine
      .filter((p) => !p.nascosta)
      .map((p) => ({
        percorso: p.percorso,
        titolo: `${m.nome} · ${p.titolo}`,
        Icona: m.icona,
      })),
  ),
  { percorso: '/impostazioni', titolo: 'Impostazioni', Icona: Settings },
];

/** Menu con tutte le pagine dei moduli e le impostazioni. */
export function PaginaAltro() {
  return (
    <Pagina titolo="Altro">
      <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
        {righe.map(({ percorso, titolo, Icona }) => (
          <li key={percorso}>
            <Link to={percorso} className="flex min-h-12 items-center gap-3 px-4">
              <Icona aria-hidden size={20} className="text-tenue" />
              <span className="flex-1">{titolo}</span>
              <ChevronRight aria-hidden size={18} className="text-tenue" />
            </Link>
          </li>
        ))}
      </ul>
    </Pagina>
  );
}
