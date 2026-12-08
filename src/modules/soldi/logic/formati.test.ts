import { describe, expect, it } from 'vitest';
import {
  aggiungiGiorni,
  etichettaGiorno,
  formattaData,
  formattaEuro,
  importoPerCampo,
  leggiImporto,
  leggiSaldo,
  limitiMese,
  nomeMese,
  oggi,
  oraAdesso,
  spostaMese,
} from './formati';

describe('formattaEuro', () => {
  it.each([
    [0, '0,00 €'],
    [5, '0,05 €'],
    [1250, '12,50 €'],
    [123456, '1.234,56 €'],
    [100000000, '1.000.000,00 €'],
    [-500, '-5,00 €'],
  ])('%i → %s', (cent, atteso) => expect(formattaEuro(cent)).toBe(atteso));
});

describe('leggiImporto', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50', 1250],
    ['0,05', 5],
    ['12.50', 1250],
    ['1.234,56', 123456],
    ['1.234', 123400],
    [' 7 € ', 700],
    ['0,1', 10],
    // 0,1 + 0,2 con i float fa 0,30000000000000004: qui non ci sono float
    ['0,30', 30],
  ])('"%s" → %i centesimi', (testo, atteso) => expect(leggiImporto(testo)).toBe(atteso));

  it.each(['', '0', '0,00', 'abc', '12,345', '-5', '1,2,3', '12,', '1000000000,00'])(
    '"%s" non è un importo valido',
    (testo) => expect(leggiImporto(testo)).toBeNull(),
  );

  it('importoPerCampo è il contrario di leggiImporto', () => {
    for (const cent of [5, 1250, 123456]) expect(leggiImporto(importoPerCampo(cent))).toBe(cent);
    for (const cent of [0, -5, -1230, 99]) expect(leggiSaldo(importoPerCampo(cent))).toBe(cent);
  });
});

describe('leggiSaldo', () => {
  it.each([
    ['', 0],
    ['0', 0],
    ['0,00', 0],
    ['125,50', 12550],
    ['-12,30', -1230],
    ['- 5', -500],
  ])('"%s" → %i', (testo, atteso) => expect(leggiSaldo(testo)).toBe(atteso));

  it('rifiuta il testo non numerico', () => expect(leggiSaldo('abc')).toBeNull());
});

describe('date', () => {
  it('formatta come "lun 7 dic 2026"', () => {
    expect(formattaData('2026-12-07')).toBe('lun 7 dic 2026');
    expect(formattaData('2027-01-03')).toBe('dom 3 gen 2027');
  });

  it('oggi e ora seguono il fuso di Roma, anche a cavallo della mezzanotte', () => {
    // 23:30 UTC del 31 dicembre = 00:30 del 1 gennaio a Roma (inverno, +1)
    const capodanno = new Date('2026-12-31T23:30:00Z');
    expect(oggi(capodanno)).toBe('2027-01-01');
    expect(oraAdesso(capodanno)).toBe('00:30');
    // D'estate Roma è +2
    expect(oraAdesso(new Date('2026-07-01T22:15:00Z'))).toBe('00:15');
  });

  it("aggiungiGiorni attraversa mesi, anni e il cambio dell'ora", () => {
    expect(aggiungiGiorni('2026-12-31', 1)).toBe('2027-01-01');
    expect(aggiungiGiorni('2028-03-01', -1)).toBe('2028-02-29');
    expect(aggiungiGiorni('2026-03-28', 2)).toBe('2026-03-30');
  });

  it('etichettaGiorno', () => {
    expect(etichettaGiorno('2026-12-08', '2026-12-08')).toBe('Oggi');
    expect(etichettaGiorno('2026-12-07', '2026-12-08')).toBe('Ieri');
    expect(etichettaGiorno('2026-12-06', '2026-12-08')).toBe('dom 6 dic 2026');
  });

  it('mesi', () => {
    expect(limitiMese('2026-12')).toEqual({ da: '2026-12-01', a: '2026-12-31' });
    expect(limitiMese('2028-02')).toEqual({ da: '2028-02-01', a: '2028-02-29' });
    expect(spostaMese('2026-01', -1)).toBe('2025-12');
    expect(spostaMese('2026-12', 1)).toBe('2027-01');
    expect(nomeMese('2026-12')).toBe('dicembre 2026');
  });
});
