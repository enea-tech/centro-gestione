import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'primario' | 'secondario' | 'pericolo';
};

const STILI = {
  primario: 'bg-accento text-white dark:text-sfondo',
  secondario: 'border border-bordo bg-superficie text-testo',
  pericolo: 'border border-bordo bg-superficie text-uscita',
};

/** Pulsante standard: alto almeno 44px, comodo da toccare col pollice. */
export function Pulsante({
  variante = 'primario',
  className = '',
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      className={`min-h-11 rounded-xl px-4 font-medium transition active:scale-[0.98] disabled:opacity-50 ${STILI[variante]} ${className}`}
      {...resto}
    />
  );
}
