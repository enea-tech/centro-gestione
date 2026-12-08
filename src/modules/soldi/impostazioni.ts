import { z } from 'zod';
import { useImpostazioni } from '@/core/impostazioni/dati';

/** Impostazioni del modulo Soldi (riga `impostazioni` con modulo = 'soldi'). */
export const schemaImpostazioniSoldi = z.object({
  giornoPaga: z.number().int().min(1).max(31).catch(27),
  primoAvvioCompletato: z.boolean().catch(false),
});

export type ImpostazioniSoldi = z.infer<typeof schemaImpostazioniSoldi>;

export function useImpostazioniSoldi() {
  return useImpostazioni('soldi', schemaImpostazioniSoldi);
}
