import type { ReactNode } from 'react';

/** Contenitore di una schermata: titolo in alto e contenuto. Rispetta il notch (safe area). */
export function Pagina({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <h1 className="mb-4 text-2xl font-bold">{titolo}</h1>
      {children}
    </main>
  );
}
