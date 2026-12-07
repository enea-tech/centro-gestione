import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { ConfineErrori } from '@/core/errori/ConfineErrori';
import { AvvisoAggiornamento, AvvisoOffline } from './Avvisi';
import { BarraNavigazione } from './BarraNavigazione';

/** Struttura comune a tutte le schermate dopo il login. */
export function Struttura() {
  return (
    <div className="min-h-dvh pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <AvvisoAggiornamento />
      <AvvisoOffline />
      <ConfineErrori>
        <Suspense fallback={<p className="p-6 text-tenue">Caricamento…</p>}>
          <Outlet />
        </Suspense>
      </ConfineErrori>
      <BarraNavigazione />
    </div>
  );
}
