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
  pagine: {
    percorso: string;
    titolo: string;
    componente: Componente;
    /** true = non compare nel menu Altro (es. il modulo di aggiunta, aperto dal "+"). */
    nascosta?: boolean;
  }[];
  /** Voce nella barra in basso (al massimo due moduli ce l'hanno: a sinistra e a destra del "+"). */
  navigazione?: Collegamento;
  /** Dove porta subito il "+" (vale quella del primo modulo che la dichiara). */
  aggiuntaRapida?: string;
  /** Altre azioni, nella pagina /aggiungi. */
  azioniRapide?: Collegamento[];
  /** Riquadri della Home. */
  riquadri?: { id: string; componente: Componente }[];
};
