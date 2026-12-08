import { createElement } from 'react';
import { colore, icona } from './aspetto';

/** Quadratino colorato con l'icona di una categoria o di un conto. */
export function Bollino({
  nomeIcona,
  nomeColore,
  grande = false,
}: {
  nomeIcona: string;
  nomeColore: string;
  grande?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-xl text-white ${grande ? 'size-11' : 'size-9'}`}
      style={{ backgroundColor: colore(nomeColore) }}
    >
      {createElement(icona(nomeIcona), { size: grande ? 22 : 18 })}
    </span>
  );
}
