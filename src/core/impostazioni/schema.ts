import { z } from 'zod';

/**
 * Impostazioni del nucleo, salvate nella riga `impostazioni` con modulo = 'core'.
 * Ogni campo ha un valore di riserva (.catch): dati vecchi o rovinati non bloccano mai l'app.
 */
export const schemaImpostazioniCore = z.object({
  tema: z.enum(['sistema', 'chiaro', 'scuro']).catch('sistema'),
});

export type ImpostazioniCore = z.infer<typeof schemaImpostazioniCore>;
export type Tema = ImpostazioniCore['tema'];

/** Legge i dati grezzi dal database applicando lo schema; se sono illeggibili usa i valori predefiniti. */
export function leggiImpostazioni<T>(schema: z.ZodType<T>, dati: unknown): T {
  const risultato = schema.safeParse(dati ?? {});
  return risultato.success ? risultato.data : schema.parse({});
}
