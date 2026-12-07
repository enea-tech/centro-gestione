import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { etichetta: string };

/** Campo di testo con etichetta collegata (VoiceOver legge l'etichetta). */
export function Campo({ etichetta, className = '', ...resto }: Props) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-tenue">{etichetta}</span>
      <input
        id={id}
        className={`min-h-11 rounded-xl border border-bordo bg-superficie px-3 text-testo outline-none focus:border-accento ${className}`}
        {...resto}
      />
    </label>
  );
}
