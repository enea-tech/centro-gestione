import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';

type Componente = LazyExoticComponent<ComponentType>;

/** Collegamento con icona (barra in basso, pulsante "+", menu Altro). */
export type Collegamento = { etichetta: string; percorso: string; icona: LucideIcon };

/** Quello che un modulo dichiara di sé nel registro. */
export type ManifestoModulo = {
  id: string;
  nome: string;
  icona: LucideIcon;
  /** Pagine del modulo. Il percorso inizia con "/<id>/". */
  pagine: { percorso: string; titolo: string; componente: Componente }[];
  /** Voce nella barra in basso (al massimo due moduli ce l'hanno: a sinistra e a destra del "+"). */
  navigazione?: Collegamento;
  /** Azioni proposte dal pulsante "+". */
  azioniRapide?: Collegamento[];
  /** Riquadri della Home. */
  riquadri?: { id: string; componente: Componente }[];
};
