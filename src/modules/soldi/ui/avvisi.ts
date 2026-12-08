import { useSyncExternalStore } from 'react';

// Un avviso alla volta in basso ("Salvato", "Movimento eliminato · Annulla").
// Vive fuori dai componenti: resta visibile anche quando si cambia pagina.

export type Avviso = {
  id: number;
  testo: string;
  azione?: { etichetta: string; esegui: () => void };
};

/** Tempo per toccare "Annulla" (uguale al ritardo delle eliminazioni). */
export const DURATA_ANNULLA = 8000;

let attuale: Avviso | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const ascoltatori = new Set<() => void>();

function cambia(avviso: Avviso | null) {
  attuale = avviso;
  ascoltatori.forEach((avvisa) => avvisa());
}

export function mostraAvviso(testo: string, azione?: Avviso['azione']) {
  clearTimeout(timer);
  cambia({ id: Date.now(), testo, azione });
  // Con "Annulla" resta più a lungo: il tempo di accorgersi dell'errore.
  timer = setTimeout(() => cambia(null), azione ? DURATA_ANNULLA : 3000);
}

export function chiudiAvviso() {
  clearTimeout(timer);
  cambia(null);
}

export function useAvviso(): Avviso | null {
  return useSyncExternalStore(
    (avvisa) => {
      ascoltatori.add(avvisa);
      return () => ascoltatori.delete(avvisa);
    },
    () => attuale,
  );
}
