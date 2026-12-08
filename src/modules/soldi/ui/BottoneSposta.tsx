import type { ReactNode } from 'react';

/** Freccia su/giù per riordinare conti, categorie e preferiti (44px, con etichetta per VoiceOver). */
export function BottoneSposta({
  etichetta,
  disabled,
  onClick,
  children,
}: {
  etichetta: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={etichetta}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-xl text-tenue disabled:opacity-30"
    >
      {children}
    </button>
  );
}
