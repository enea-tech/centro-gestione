import type { NuovaRiga } from '@/core/database.types';

type Modello = {
  nome: string;
  icona: string;
  colore: string;
  chiave?: string;
  figlie?: { nome: string; icona: string }[];
};

// Elenco approvato nella Fase 0 (Prompt.md, "Categorie"), più Commissioni e Non registrato.
const USCITE: Modello[] = [
  { nome: 'Cibo e spesa', icona: 'shopping-cart', colore: 'green' },
  { nome: 'Bar e ristoranti', icona: 'coffee', colore: 'amber' },
  { nome: 'Trasporti', icona: 'bus', colore: 'blue', chiave: 'trasporti' },
  {
    nome: 'Lavoro',
    icona: 'hard-hat',
    colore: 'orange',
    figlie: [
      { nome: 'Attrezzi', icona: 'wrench' },
      { nome: 'Abbigliamento da lavoro', icona: 'shirt' },
    ],
  },
  { nome: 'Casa e famiglia', icona: 'house', colore: 'teal' },
  { nome: 'Telefono e abbonamenti', icona: 'smartphone', colore: 'indigo' },
  { nome: 'Svago e uscite', icona: 'party-popper', colore: 'pink' },
  { nome: 'Abbigliamento', icona: 'shirt', colore: 'purple' },
  { nome: 'Cura personale', icona: 'sparkles', colore: 'rose' },
  { nome: 'Regali', icona: 'gift', colore: 'red' },
  { nome: 'Altro', icona: 'ellipsis', colore: 'slate' },
  { nome: 'Commissioni', icona: 'receipt', colore: 'zinc', chiave: 'commissioni' },
  { nome: 'Non registrato', icona: 'circle-help', colore: 'stone', chiave: 'non_registrato' },
];

const ENTRATE: Modello[] = [
  { nome: 'Stipendio', icona: 'briefcase', colore: 'emerald', chiave: 'stipendio' },
  { nome: 'Straordinari', icona: 'clock', colore: 'lime', chiave: 'straordinari' },
  { nome: 'Tredicesima e quattordicesima', icona: 'calendar-plus', colore: 'cyan' },
  { nome: 'Rimborsi', icona: 'undo-2', colore: 'sky', chiave: 'rimborsi' },
  { nome: 'Lavoretti extra', icona: 'hammer', colore: 'yellow' },
  { nome: 'Regali ricevuti', icona: 'gift', colore: 'fuchsia' },
  { nome: 'Altro', icona: 'ellipsis', colore: 'slate' },
  // Quadrature con più soldi del previsto (decisione di Enea, 9 dic 2026)
  {
    nome: 'Non registrato',
    icona: 'circle-help',
    colore: 'stone',
    chiave: 'non_registrato_entrata',
  },
];

/**
 * Le righe da inserire al primo avvio, già con gli id: così madri e figlie
 * partono in un solo inserimento. `nuovoId` è crypto.randomUUID (nei test, un contatore).
 */
export function categoriePredefinite(nuovoId: () => string): NuovaRiga<'soldi_categorie'>[] {
  const righe: NuovaRiga<'soldi_categorie'>[] = [];
  for (const [tipo, elenco] of [
    ['uscita', USCITE],
    ['entrata', ENTRATE],
  ] as const) {
    elenco.forEach((m, ordine) => {
      const id = nuovoId();
      righe.push({
        id,
        tipo,
        nome: m.nome,
        icona: m.icona,
        colore: m.colore,
        ordine,
        chiave_sistema: m.chiave ?? null,
      });
      m.figlie?.forEach((f, ordineFiglia) =>
        righe.push({
          id: nuovoId(),
          tipo,
          nome: f.nome,
          icona: f.icona,
          colore: m.colore,
          ordine: ordineFiglia,
          padre_id: id,
        }),
      );
    });
  }
  return righe;
}

/** Chiavi delle categorie di sistema: il codice le cerca per chiave, non per nome. */
export const CHIAVI_SISTEMA = [
  'non_registrato',
  'non_registrato_entrata',
  'commissioni',
  'trasporti',
  'stipendio',
  'straordinari',
  'rimborsi',
] as const;
