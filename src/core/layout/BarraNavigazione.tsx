import { NavLink } from 'react-router-dom';
import { Ellipsis, House, Plus } from 'lucide-react';
import { moduli, type Collegamento } from '@/modules/registro';

const home: Collegamento = { etichetta: 'Home', percorso: '/', icona: House };
const altro: Collegamento = { etichetta: 'Altro', percorso: '/altro', icona: Ellipsis };

// I primi due moduli con una voce di navigazione vanno ai lati del "+"; gli altri stanno in "Altro".
const [sinistra, destra] = moduli.flatMap((m) => (m.navigazione ? [m.navigazione] : []));
const destinazionePiu = moduli.find((m) => m.aggiuntaRapida)?.aggiuntaRapida ?? '/aggiungi';

// Safari su iPhone apre la tastiera solo se il focus arriva dentro il tocco: lo diamo a un campo
// nascosto e la pagina di arrivo lo sposta sul suo campo importo (la tastiera resta aperta).
function apriTastiera() {
  document.getElementById('tastiera-anticipata')?.focus();
}

function Voce({ voce }: { voce: Collegamento | undefined }) {
  if (!voce) return <span />;
  const Icona = voce.icona;
  return (
    <NavLink
      to={voce.percorso}
      end={voce.percorso === '/'}
      className={({ isActive }) =>
        `flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'text-accento' : 'text-tenue'}`
      }
    >
      <Icona aria-hidden size={22} />
      {voce.etichetta}
    </NavLink>
  );
}

/** Barra in basso: Home, Movimenti, +, Spostamenti, Altro. */
export function BarraNavigazione() {
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-bordo bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5 items-center px-2 py-1">
        <Voce voce={home} />
        <Voce voce={sinistra} />
        <input
          id="tastiera-anticipata"
          inputMode="decimal"
          aria-hidden
          tabIndex={-1}
          className="pointer-events-none fixed top-0 left-0 size-px opacity-0"
        />
        <NavLink
          to={destinazionePiu}
          onClick={apriTastiera}
          aria-label="Aggiungi"
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-accento text-white shadow-lg dark:text-sfondo"
        >
          <Plus aria-hidden size={28} />
        </NavLink>
        <Voce voce={destra} />
        <Voce voce={altro} />
      </div>
    </nav>
  );
}
