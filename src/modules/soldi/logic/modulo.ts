import { z } from 'zod';
import { leggiImporto } from './formati';

/**
 * Il modulo di aggiunta/modifica come lo compila Enea: tutto testo.
 * Serve anche a ricontrollare la bozza salvata sul telefono.
 */
export const schemaCampi = z.object({
  tipo: z.enum(['uscita', 'entrata', 'trasferimento']),
  importo: z.string(),
  contoId: z.string(),
  contoArrivoId: z.string(),
  categoriaId: z.string(),
  data: z.string(),
  ora: z.string(),
  descrizione: z.string(),
  controparte: z.string(),
  tag: z.string(),
  nota: z.string(),
  /** Solo trasferimenti: es. 2 € di prelievo. */
  commissione: z.string(),
});

export type CampiModulo = z.infer<typeof schemaCampi>;

const testoFacoltativo = (massimo: number, nome: string) =>
  z
    .string()
    .trim()
    .max(massimo, `${nome}: al massimo ${massimo} caratteri.`)
    .transform((t) => t || null);

const importo = (messaggio: string) =>
  z.string().transform((t, ctx) => {
    const cent = leggiImporto(t);
    if (cent === null) {
      ctx.addIssue({ code: 'custom', message: messaggio });
      return z.NEVER;
    }
    return cent;
  });

export const schemaModulo = z
  .object({
    tipo: z.enum(['uscita', 'entrata', 'trasferimento']),
    importo: importo("Scrivi l'importo, per esempio 12,50."),
    contoId: z.string().min(1, 'Scegli il conto.'),
    contoArrivoId: z.string(),
    categoriaId: z.string(),
    data: z.iso.date('Scegli la data.'),
    ora: z
      .string()
      .regex(/^(\d{2}:\d{2})?$/, 'Ora non valida.')
      .transform((t) => t || null),
    descrizione: testoFacoltativo(200, 'Descrizione'),
    controparte: testoFacoltativo(100, 'Negozio o persona'),
    nota: testoFacoltativo(1000, 'Nota'),
    tag: z.string().transform((t) => [
      ...new Set(
        t
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ]),
    // Vuota = nessuna commissione; si controlla solo per i trasferimenti (vedi sotto).
    commissione: z.string().trim(),
  })
  .superRefine((m, ctx) => {
    if (m.tipo === 'trasferimento') {
      if (!m.contoArrivoId) ctx.addIssue({ code: 'custom', message: 'Scegli il conto di arrivo.' });
      else if (m.contoArrivoId === m.contoId)
        ctx.addIssue({ code: 'custom', message: 'I due conti devono essere diversi.' });
      else if (m.commissione && leggiImporto(m.commissione) === null)
        ctx.addIssue({ code: 'custom', message: 'Commissione non valida, per esempio 2,00.' });
    } else if (!m.categoriaId) {
      ctx.addIssue({ code: 'custom', message: 'Scegli la categoria.' });
    }
  })
  .transform((m) => {
    const trasferimento = m.tipo === 'trasferimento';
    return {
      dati: {
        tipo: m.tipo,
        importo_cent: m.importo,
        data: m.data,
        ora: m.ora,
        conto_id: m.contoId,
        conto_arrivo_id: trasferimento ? m.contoArrivoId : null,
        categoria_id: trasferimento ? null : m.categoriaId,
        descrizione: m.descrizione,
        nota: m.nota,
        tag: m.tag,
        controparte: m.controparte,
      },
      commissioneCent: trasferimento && m.commissione ? leggiImporto(m.commissione) : null,
    };
  });

/** Controlla il modulo: dati pronti per il database oppure il primo errore, in italiano. */
export function leggiModulo(
  campi: CampiModulo,
): { ok: true; valore: z.output<typeof schemaModulo> } | { ok: false; errore: string } {
  const esito = schemaModulo.safeParse(campi);
  if (esito.success) return { ok: true, valore: esito.data };
  return { ok: false, errore: esito.error.issues[0]?.message ?? 'Controlla i campi.' };
}
