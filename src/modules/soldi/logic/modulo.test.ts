import { describe, expect, it } from 'vitest';
import { leggiModulo, type CampiModulo } from './modulo';

const base: CampiModulo = {
  tipo: 'uscita',
  importo: '12,50',
  contoId: 'carta',
  contoArrivoId: '',
  categoriaId: 'cibo',
  data: '2026-12-08',
  ora: '',
  descrizione: '  Spesa  ',
  controparte: '',
  tag: 'casa, , casa,  sabato ',
  nota: '',
  commissione: '',
};

describe('leggiModulo', () => {
  it('trasforma i campi nei dati del database', () => {
    const esito = leggiModulo(base);
    expect(esito).toEqual({
      ok: true,
      valore: {
        dati: {
          tipo: 'uscita',
          importo_cent: 1250,
          data: '2026-12-08',
          ora: null,
          conto_id: 'carta',
          conto_arrivo_id: null,
          categoria_id: 'cibo',
          descrizione: 'Spesa',
          nota: null,
          tag: ['casa', 'sabato'],
          controparte: null,
        },
        commissioneCent: null,
      },
    });
  });

  it('errori in italiano', () => {
    expect(leggiModulo({ ...base, importo: '' })).toEqual({
      ok: false,
      errore: "Scrivi l'importo, per esempio 12,50.",
    });
    expect(leggiModulo({ ...base, categoriaId: '' })).toEqual({
      ok: false,
      errore: 'Scegli la categoria.',
    });
    expect(leggiModulo({ ...base, data: '' })).toEqual({ ok: false, errore: 'Scegli la data.' });
  });

  it('trasferimento: due conti diversi, niente categoria, commissione facoltativa', () => {
    const trasferimento = { ...base, tipo: 'trasferimento' as const, contoArrivoId: 'contanti' };
    expect(leggiModulo({ ...trasferimento, contoArrivoId: '' })).toMatchObject({
      errore: 'Scegli il conto di arrivo.',
    });
    expect(leggiModulo({ ...trasferimento, contoArrivoId: 'carta' })).toMatchObject({
      errore: 'I due conti devono essere diversi.',
    });
    expect(leggiModulo({ ...trasferimento, commissione: 'x' })).toMatchObject({
      errore: 'Commissione non valida, per esempio 2,00.',
    });
    const esito = leggiModulo({ ...trasferimento, commissione: '2' });
    expect(esito).toMatchObject({
      ok: true,
      valore: { dati: { categoria_id: null, conto_arrivo_id: 'contanti' }, commissioneCent: 200 },
    });
  });

  it('una spesa ignora conto di arrivo e commissione rimasti nel modulo', () => {
    const esito = leggiModulo({ ...base, contoArrivoId: 'contanti', commissione: '2' });
    expect(esito).toMatchObject({
      ok: true,
      valore: { dati: { conto_arrivo_id: null }, commissioneCent: null },
    });
  });
});
