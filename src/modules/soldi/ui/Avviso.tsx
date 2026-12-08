import { X } from 'lucide-react';
import { chiudiAvviso, useAvviso } from './avvisi';

/** L'avviso in basso, sopra la barra di navigazione. */
export function Avviso() {
  const avviso = useAvviso();
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md"
    >
      {avviso && (
        <div className="flex items-center gap-2 rounded-2xl bg-testo py-1 pr-1 pl-4 text-sfondo shadow-lg">
          <span className="flex-1">{avviso.testo}</span>
          {avviso.azione && (
            <button
              type="button"
              className="min-h-11 rounded-xl px-3 font-semibold text-accento"
              onClick={() => {
                avviso.azione?.esegui();
                chiudiAvviso();
              }}
            >
              {avviso.azione.etichetta}
            </button>
          )}
          <button
            type="button"
            aria-label="Chiudi avviso"
            className="flex size-11 items-center justify-center"
            onClick={chiudiAvviso}
          >
            <X aria-hidden size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
