import type { ReactNode } from 'react';

/** Schermata vuota che spiega cosa fare. */
export function SchermataVuota({ titolo, children }: { titolo: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-bordo p-6 text-center">
      <p className="font-medium">{titolo}</p>
      {children && <div className="mt-1 text-sm text-tenue">{children}</div>}
    </div>
  );
}
