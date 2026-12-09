// File GENERATO da Supabase (generate_typescript_types). Non modificarlo a mano:
// dopo ogni migrazione si rigenera. "Relationships" omesse: l'app non usa join annidati.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      impostazioni: {
        Row: {
          aggiornato_il: string;
          creato_il: string;
          dati: NonNullable<Json>;
          modulo: string;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          creato_il?: string;
          dati?: NonNullable<Json>;
          modulo: string;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          creato_il?: string;
          dati?: NonNullable<Json>;
          modulo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_categorie: {
        Row: {
          aggiornato_il: string;
          archiviata: boolean;
          chiave_sistema: string | null;
          colore: string;
          creato_il: string;
          icona: string;
          id: string;
          nome: string;
          ordine: number;
          padre_id: string | null;
          tipo: string;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          archiviata?: boolean;
          chiave_sistema?: string | null;
          colore?: string;
          creato_il?: string;
          icona?: string;
          id?: string;
          nome: string;
          ordine?: number;
          padre_id?: string | null;
          tipo: string;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          archiviata?: boolean;
          chiave_sistema?: string | null;
          colore?: string;
          creato_il?: string;
          icona?: string;
          id?: string;
          nome?: string;
          ordine?: number;
          padre_id?: string | null;
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_conti: {
        Row: {
          aggiornato_il: string;
          archiviato: boolean;
          colore: string;
          creato_il: string;
          data_saldo_iniziale: string;
          icona: string;
          id: string;
          incluso_nel_totale: boolean;
          nome: string;
          ordine: number;
          saldo_iniziale_cent: number;
          tipo: string;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          archiviato?: boolean;
          colore?: string;
          creato_il?: string;
          data_saldo_iniziale?: string;
          icona?: string;
          id?: string;
          incluso_nel_totale?: boolean;
          nome: string;
          ordine?: number;
          saldo_iniziale_cent?: number;
          tipo: string;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          archiviato?: boolean;
          colore?: string;
          creato_il?: string;
          data_saldo_iniziale?: string;
          icona?: string;
          id?: string;
          incluso_nel_totale?: boolean;
          nome?: string;
          ordine?: number;
          saldo_iniziale_cent?: number;
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_movimenti: {
        Row: {
          busta_paga_id: string | null;
          data_prevista: string | null;
          ricorrenza_id: string | null;
          aggiornato_il: string;
          categoria_id: string | null;
          collegamento_id: string | null;
          collegamento_modulo: string | null;
          conto_arrivo_id: string | null;
          conto_id: string;
          controparte: string | null;
          creato_il: string;
          data: string;
          descrizione: string | null;
          id: string;
          importo_cent: number;
          movimento_padre_id: string | null;
          nota: string | null;
          ora: string | null;
          origine: string;
          stato: string;
          tag: string[];
          tipo: string;
          user_id: string;
        };
        Insert: {
          busta_paga_id?: string | null;
          data_prevista?: string | null;
          ricorrenza_id?: string | null;
          aggiornato_il?: string;
          categoria_id?: string | null;
          collegamento_id?: string | null;
          collegamento_modulo?: string | null;
          conto_arrivo_id?: string | null;
          conto_id: string;
          controparte?: string | null;
          creato_il?: string;
          data?: string;
          descrizione?: string | null;
          id?: string;
          importo_cent: number;
          movimento_padre_id?: string | null;
          nota?: string | null;
          ora?: string | null;
          origine?: string;
          stato?: string;
          tag?: string[];
          tipo: string;
          user_id?: string;
        };
        Update: {
          busta_paga_id?: string | null;
          data_prevista?: string | null;
          ricorrenza_id?: string | null;
          aggiornato_il?: string;
          categoria_id?: string | null;
          collegamento_id?: string | null;
          collegamento_modulo?: string | null;
          conto_arrivo_id?: string | null;
          conto_id?: string;
          controparte?: string | null;
          creato_il?: string;
          data?: string;
          descrizione?: string | null;
          id?: string;
          importo_cent?: number;
          movimento_padre_id?: string | null;
          nota?: string | null;
          ora?: string | null;
          origine?: string;
          stato?: string;
          tag?: string[];
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_preferiti: {
        Row: {
          aggiornato_il: string;
          categoria_id: string | null;
          conto_arrivo_id: string | null;
          conto_id: string;
          creato_il: string;
          descrizione: string | null;
          id: string;
          importo_cent: number | null;
          nome: string;
          ordine: number;
          tipo: string;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          categoria_id?: string | null;
          conto_arrivo_id?: string | null;
          conto_id: string;
          creato_il?: string;
          descrizione?: string | null;
          id?: string;
          importo_cent?: number | null;
          nome: string;
          ordine?: number;
          tipo: string;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          categoria_id?: string | null;
          conto_arrivo_id?: string | null;
          conto_id?: string;
          creato_il?: string;
          descrizione?: string | null;
          id?: string;
          importo_cent?: number | null;
          nome?: string;
          ordine?: number;
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_budget: {
        Row: {
          aggiornato_il: string;
          categoria_id: string | null;
          creato_il: string;
          id: string;
          importo_mensile_cent: number;
          user_id: string;
          valido_dal: string;
        };
        Insert: {
          aggiornato_il?: string;
          categoria_id?: string | null;
          creato_il?: string;
          id?: string;
          importo_mensile_cent: number;
          user_id?: string;
          valido_dal: string;
        };
        Update: {
          aggiornato_il?: string;
          categoria_id?: string | null;
          creato_il?: string;
          id?: string;
          importo_mensile_cent?: number;
          user_id?: string;
          valido_dal?: string;
        };
        Relationships: [];
      };
      soldi_buste_paga: {
        Row: {
          aggiornato_il: string;
          conto_id: string;
          creato_il: string;
          data_accredito: string;
          id: string;
          mese_riferimento: string;
          netto_cent: number;
          nota: string | null;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          conto_id: string;
          creato_il?: string;
          data_accredito: string;
          id?: string;
          mese_riferimento: string;
          netto_cent: number;
          nota?: string | null;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          conto_id?: string;
          creato_il?: string;
          data_accredito?: string;
          id?: string;
          mese_riferimento?: string;
          netto_cent?: number;
          nota?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_obiettivi: {
        Row: {
          aggiornato_il: string;
          archiviato: boolean;
          conto_id: string;
          creato_il: string;
          id: string;
          nome: string;
          obiettivo_cent: number;
          scadenza: string | null;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          archiviato?: boolean;
          conto_id: string;
          creato_il?: string;
          id?: string;
          nome: string;
          obiettivo_cent: number;
          scadenza?: string | null;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          archiviato?: boolean;
          conto_id?: string;
          creato_il?: string;
          id?: string;
          nome?: string;
          obiettivo_cent?: number;
          scadenza?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_quadrature: {
        Row: {
          aggiornato_il: string;
          conto_id: string;
          creato_il: string;
          differenza_cent: number | null;
          id: string;
          momento: string;
          movimento_correzione_id: string | null;
          nota: string | null;
          saldo_previsto_cent: number;
          saldo_reale_cent: number;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          conto_id: string;
          creato_il?: string;
          differenza_cent?: never;
          id?: string;
          momento?: string;
          movimento_correzione_id?: string | null;
          nota?: string | null;
          saldo_previsto_cent: number;
          saldo_reale_cent: number;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          conto_id?: string;
          creato_il?: string;
          differenza_cent?: never;
          id?: string;
          momento?: string;
          movimento_correzione_id?: string | null;
          nota?: string | null;
          saldo_previsto_cent?: number;
          saldo_reale_cent?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      soldi_ricorrenze: {
        Row: {
          aggiornato_il: string;
          attiva: boolean;
          categoria_id: string | null;
          conto_arrivo_id: string | null;
          conto_id: string;
          creato_il: string;
          data_fine: string | null;
          data_inizio: string;
          descrizione: string;
          id: string;
          importo_cent: number;
          intervallo: number;
          prossima_data: string;
          tipo: string;
          unita: string;
          user_id: string;
        };
        Insert: {
          aggiornato_il?: string;
          attiva?: boolean;
          categoria_id?: string | null;
          conto_arrivo_id?: string | null;
          conto_id: string;
          creato_il?: string;
          data_fine?: string | null;
          data_inizio: string;
          descrizione: string;
          id?: string;
          importo_cent: number;
          intervallo?: number;
          prossima_data: string;
          tipo: string;
          unita: string;
          user_id?: string;
        };
        Update: {
          aggiornato_il?: string;
          attiva?: boolean;
          categoria_id?: string | null;
          conto_arrivo_id?: string | null;
          conto_id?: string;
          creato_il?: string;
          data_fine?: string | null;
          data_inizio?: string;
          descrizione?: string;
          id?: string;
          importo_cent?: number;
          intervallo?: number;
          prossima_data?: string;
          tipo?: string;
          unita?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      soldi_saldi: {
        Row: {
          conto_id: string | null;
          saldo_cent: number | null;
          saldo_previsto_cent: number | null;
          user_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      soldi_salva_busta_paga: {
        Args: {
          p_conto_id: string;
          p_data_accredito: string;
          p_id: string;
          p_mese_riferimento: string;
          p_netto_cent: number;
          p_nota: string;
          p_voci: Json;
        };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type Pubblico = Database['public'];

/** Riga di una tabella o vista, es. Riga<'soldi_conti'>. */
export type Riga<T extends keyof Pubblico['Tables'] | keyof Pubblico['Views']> =
  T extends keyof Pubblico['Tables']
    ? Pubblico['Tables'][T]['Row']
    : T extends keyof Pubblico['Views']
      ? Pubblico['Views'][T]['Row']
      : never;

/** Dati per inserire una riga, es. NuovaRiga<'soldi_movimenti'>. */
export type NuovaRiga<T extends keyof Pubblico['Tables']> = Pubblico['Tables'][T]['Insert'];

/** Campi da cambiare in una riga (tutti facoltativi), es. ModificaRiga<'soldi_conti'>. */
export type ModificaRiga<T extends keyof Pubblico['Tables']> = Pubblico['Tables'][T]['Update'];
