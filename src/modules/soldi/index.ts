import { lazy } from 'react';
import { ArrowLeftRight, Wallet } from 'lucide-react';
import type { ManifestoModulo } from '../tipi';

export const soldi: ManifestoModulo = {
  id: 'soldi',
  nome: 'Soldi',
  icona: Wallet,
  navigazione: { etichetta: 'Movimenti', percorso: '/soldi/movimenti', icona: ArrowLeftRight },
  aggiuntaRapida: '/soldi/nuovo',
  pagine: [
    {
      percorso: '/soldi/movimenti',
      titolo: 'Movimenti',
      componente: lazy(() => import('./pages/PaginaMovimenti')),
    },
    {
      percorso: '/soldi/nuovo',
      titolo: 'Nuovo movimento',
      componente: lazy(() => import('./pages/PaginaNuovo')),
      nascosta: true,
    },
    {
      percorso: '/soldi/conti',
      titolo: 'Conti',
      componente: lazy(() => import('./pages/PaginaConti')),
    },
    {
      percorso: '/soldi/categorie',
      titolo: 'Categorie',
      componente: lazy(() => import('./pages/PaginaCategorie')),
    },
    {
      percorso: '/soldi/preferiti',
      titolo: 'Preferiti',
      componente: lazy(() => import('./pages/PaginaPreferiti')),
    },
  ],
  riquadri: [{ id: 'soldi-saldi', componente: lazy(() => import('./riquadri/RiquadroSoldi')) }],
};
