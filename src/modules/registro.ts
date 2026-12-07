import type { ManifestoModulo } from './tipi';
import { soldi } from './soldi';
import { spostamenti } from './spostamenti';

export type { Collegamento, ManifestoModulo } from './tipi';

/**
 * Registro dei moduli: l'UNICO posto dove un modulo si collega all'app.
 * Nuovo modulo = nuova cartella in src/modules + una riga qui.
 */
export const moduli: ManifestoModulo[] = [soldi, spostamenti];
