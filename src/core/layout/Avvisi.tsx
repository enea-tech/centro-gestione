import { useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Pulsante } from '@/ui/Pulsante';

function iscriviti(avvisa: () => void) {
  window.addEventListener('online', avvisa);
  window.addEventListener('offline', avvisa);
  return () => {
    window.removeEventListener('online', avvisa);
    window.removeEventListener('offline', avvisa);
  };
}

/** Avvisa chiaramente quando manca la rete. */
export function AvvisoOffline() {
  const online = useSyncExternalStore(iscriviti, () => navigator.onLine);
  if (online) return null;
  return (
    <div
      role="status"
      className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-black"
    >
      Sei offline: non posso salvare finché non torna la connessione.
    </div>
  );
}

const UN_ORA = 60 * 60 * 1000;

/** Quando è pubblicata una nuova versione, propone di aggiornare (non lo fa da solo). */
export function AvvisoAggiornamento() {
  const {
    needRefresh: [nuovaVersione],
    updateServiceWorker,
  } = useRegisterSW({
    // L'app installata resta aperta a lungo: controlla gli aggiornamenti ogni ora.
    onRegisteredSW(_url, registrazione) {
      if (registrazione) setInterval(() => registrazione.update(), UN_ORA);
    },
  });

  if (!nuovaVersione) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 bg-accento px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-white dark:text-sfondo"
    >
      <span className="text-sm font-medium">Nuova versione disponibile</span>
      <Pulsante variante="secondario" onClick={() => updateServiceWorker(true)}>
        Aggiorna
      </Pulsante>
    </div>
  );
}
