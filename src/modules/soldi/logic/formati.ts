// Formati italiani per soldi e date. Gli importi sono sempre centesimi interi: mai float.

const FUSO = 'Europe/Rome';
const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const MESI_LUNGHI = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];

/** Massimo accettato dal database: 999.999.999,99 €. */
export const IMPORTO_MASSIMO_CENT = 99_999_999_999;

/** 123456 → "1.234,56 €"; -500 → "-5,00 €". */
export function formattaEuro(cent: number): string {
  const assoluto = Math.abs(cent);
  const euro = Math.trunc(assoluto / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centesimi = (assoluto % 100).toString().padStart(2, '0');
  return `${cent < 0 ? '-' : ''}${euro},${centesimi} €`;
}

/** 1250 → "12,50": il testo da rimettere nel campo quando si modifica un movimento. */
export function importoPerCampo(cent: number): string {
  const assoluto = Math.abs(cent);
  const testo = `${Math.trunc(assoluto / 100)},${(assoluto % 100).toString().padStart(2, '0')}`;
  return cent < 0 ? `-${testo}` : testo;
}

/**
 * Legge quello che Enea scrive nel campo importo e restituisce i centesimi, o null se non va bene.
 * Accetta "12", "12,5", "12,50", "1.234,56", "12.50" (punto decimale) e "1.234" (migliaia).
 */
export function leggiImporto(testo: string): number | null {
  let t = testo.replace(/[\s€]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const parti = /^(\d+)(?:\.(\d{1,2}))?$/.exec(t);
  if (!parti) return null;
  const cent = Number(parti[1]) * 100 + Number((parti[2] ?? '').padEnd(2, '0'));
  return cent > 0 && cent <= IMPORTO_MASSIMO_CENT ? cent : null;
}

/**
 * Come leggiImporto, ma per un saldo: vuoto o zero valgono 0 e si accetta il meno davanti
 * (un conto corrente può andare in rosso). null se non è un numero valido.
 */
export function leggiSaldo(testo: string): number | null {
  const t = testo.trim();
  if (/^-?0*([.,]0*)?$/.test(t)) return 0;
  const negativo = t.startsWith('-');
  const cent = leggiImporto(negativo ? t.slice(1) : t);
  return cent === null ? null : negativo ? -cent : cent;
}

/** Data di oggi a Roma, "AAAA-MM-GG" (come la colonna date del database). */
export function oggi(adesso = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(adesso);
}

/** Ora attuale a Roma, "HH:MM". */
export function oraAdesso(adesso = new Date()): string {
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: FUSO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(adesso);
}

// Le date "AAAA-MM-GG" si trattano come giorni di calendario in UTC: niente sorprese con l'ora legale.
function comeData(data: string): Date {
  return new Date(`${data}T00:00:00Z`);
}

/** "2026-12-07" → "lun 7 dic 2026". */
export function formattaData(data: string): string {
  const d = comeData(data);
  return `${GIORNI[d.getUTCDay()]} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "Oggi", "Ieri" o la data completa. */
export function etichettaGiorno(data: string, dataOggi: string): string {
  if (data === dataOggi) return 'Oggi';
  if (data === aggiungiGiorni(dataOggi, -1)) return 'Ieri';
  return formattaData(data);
}

export function aggiungiGiorni(data: string, giorni: number): string {
  const d = comeData(data);
  d.setUTCDate(d.getUTCDate() + giorni);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-07" → "2026-12". */
export function meseDi(data: string): string {
  return data.slice(0, 7);
}

/** Primo e ultimo giorno di un mese "AAAA-MM". */
export function limitiMese(mese: string): { da: string; a: string } {
  const [anno, numero] = mese.split('-').map(Number) as [number, number];
  const ultimo = new Date(Date.UTC(anno, numero, 0)).getUTCDate();
  return { da: `${mese}-01`, a: `${mese}-${String(ultimo).padStart(2, '0')}` };
}

/** Mese spostato di n mesi: ("2026-01", -1) → "2025-12". */
export function spostaMese(mese: string, n: number): string {
  const [anno, numero] = mese.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(anno, numero - 1 + n, 1)).toISOString().slice(0, 7);
}

/** "2026-12" → "dicembre 2026". */
export function nomeMese(mese: string): string {
  const [anno, numero] = mese.split('-').map(Number) as [number, number];
  return `${MESI_LUNGHI[numero - 1]} ${anno}`;
}
