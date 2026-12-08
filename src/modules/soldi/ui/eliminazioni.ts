import { useSyncExternalStore } from 'react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { DURATA_ANNULLA, mostraAvviso } from './avvisi';

// Eliminazione ritardata (vedi DECISIONI): il movimento sparisce subito dalla lista,
// ma si cancella davvero solo se "Annulla" non viene toccato in tempo.
// Se l'app si chiude prima, il movimento resta: nessun dato perso per sbaglio.

const inAttesa = new Map<string, ReturnType<typeof setTimeout>>();
let istantanea: ReadonlySet<string> = new Set();
const ascoltatori = new Set<() => void>();

function avvisa() {
  istantanea = new Set(inAttesa.keys());
  ascoltatori.forEach((a) => a());
}

export function eliminaDopo(id: string, elimina: () => Promise<unknown>) {
  const timer = setTimeout(() => {
    elimina()
      .catch((e: unknown) => mostraAvviso(`Non sono riuscito a eliminarlo. ${messaggioErrore(e)}`))
      .finally(() => {
        inAttesa.delete(id);
        avvisa();
      });
  }, DURATA_ANNULLA);
  inAttesa.set(id, timer);
  avvisa();
}

export function annullaEliminazione(id: string) {
  clearTimeout(inAttesa.get(id));
  inAttesa.delete(id);
  avvisa();
}

/** Gli id dei movimenti in attesa di eliminazione: la lista li nasconde. */
export function useInEliminazione(): ReadonlySet<string> {
  return useSyncExternalStore(
    (a) => {
      ascoltatori.add(a);
      return () => ascoltatori.delete(a);
    },
    () => istantanea,
  );
}
