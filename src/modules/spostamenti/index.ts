import { lazy } from 'react';
import { BusFront } from 'lucide-react';
import type { ManifestoModulo } from '../tipi';

export const spostamenti: ManifestoModulo = {
  id: 'spostamenti',
  nome: 'Spostamenti',
  icona: BusFront,
  navigazione: { etichetta: 'Spostamenti', percorso: '/spostamenti/viaggi', icona: BusFront },
  pagine: [
    {
      percorso: '/spostamenti/viaggi',
      titolo: 'Viaggi',
      componente: lazy(() => import('./pages/PaginaViaggi')),
    },
  ],
};
