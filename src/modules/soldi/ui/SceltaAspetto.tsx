import { createElement } from 'react';
import { COLORI, ICONE } from './aspetto';

/** Griglia per scegliere icona e colore di un conto o di una categoria. */
export function SceltaAspetto({
  icona,
  colore,
  onChange,
}: {
  icona: string;
  colore: string;
  onChange: (scelta: { icona?: string; colore?: string }) => void;
}) {
  return (
    <>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-tenue">Icona</legend>
        <div className="grid grid-cols-6 gap-1">
          {Object.entries(ICONE).map(([nome, Icona]) => (
            <button
              key={nome}
              type="button"
              aria-label={nome}
              aria-pressed={icona === nome}
              onClick={() => onChange({ icona: nome })}
              className={`flex aspect-square min-h-11 items-center justify-center rounded-lg ${icona === nome ? 'bg-accento text-white dark:text-sfondo' : 'bg-sfondo'}`}
            >
              {createElement(Icona, { size: 20, 'aria-hidden': true })}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-tenue">Colore</legend>
        <div className="grid grid-cols-5 gap-2">
          {Object.entries(COLORI).map(([nome, { hex, nome: etichetta }]) => (
            <button
              key={nome}
              type="button"
              aria-label={etichetta}
              aria-pressed={colore === nome}
              onClick={() => onChange({ colore: nome })}
              className={`mx-auto size-11 rounded-full ${colore === nome ? 'ring-2 ring-testo ring-offset-2 ring-offset-superficie' : ''}`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </fieldset>
    </>
  );
}
