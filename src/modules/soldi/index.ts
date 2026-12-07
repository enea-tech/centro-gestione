import { lazy } from 'react';
import { ArrowLeftRight, Wallet } from 'lucide-react';
import type { ManifestoModulo } from '../tipi';

export const soldi: ManifestoModulo = {
  id: 'soldi',
  nome: 'Soldi',
  icona: Wallet,
  navigazione: { etichetta: 'Movimenti', percorso: '/soldi/movimenti', icona: ArrowLeftRight },
  pagine: [
    {
      percorso: '/soldi/movimenti',
      titolo: 'Movimenti',
      componente: lazy(() => import('./pages/PaginaMovimenti')),
    },
  ],
};
