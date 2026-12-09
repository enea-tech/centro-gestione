import { describe, expect, it } from 'vitest';
import type { Riga } from '@/core/database.types';
import {
  budgetIn,
  bustaDaProporre,
  finita,
  giornoDiPaga,
  limitiPeriodo,
  livello,
  mediaUltime,
  meseDiBudget,
  occorrenza,
  quotaRisparmio,
  riferimentoPerAccredito,
  scadenze,
} from './controllo';

describe('giorno di paga', () => {
  it.each([
    ['2026-11', 27, '2026-11-27'], // venerdì
    ['2026-12', 27, '2026-12-25'], // domenica → venerdì prima
    ['2027-03', 27, '2027-03-26'], // sabato → venerdì prima
    ['2027-02', 31, '2027-02-26'], // il 31 non c'è: 28, che è domenica → venerdì 26
    ['2026-02', 1, '2026-01-30'], // domenica 1° → venerdì del mese prima
  ])('%s con giorno %i → %s', (mese, giorno, atteso) => {
    expect(giornoDiPaga(mese, giorno)).toBe(atteso);
  });

  it('il mese di budget parte dal giorno di paga', () => {
    expect(meseDiBudget('2026-12-09', 27)).toBe('2026-11');
    expect(meseDiBudget('2026-12-24', 27)).toBe('2026-11');
    expect(meseDiBudget('2026-12-25', 27)).toBe('2026-12');
    expect(meseDiBudget('2026-01-30', 1)).toBe('2026-02');
    expect(meseDiBudget('2026-01-29', 1)).toBe('2026-01');
    expect(limitiPeriodo('2026-11', 27)).toEqual({ da: '2026-11-27', a: '2026-12-24' });
  });
});

describe('buste paga', () => {
  it('propone la busta del mese prima dal giorno di paga, se manca', () => {
    expect(bustaDaProporre('2026-12-25', 27, [], '2026-12-08')).toBe('2026-11-01');
    expect(bustaDaProporre('2026-12-30', 27, ['2026-11-01'], '2026-12-08')).toBeNull();
  });

  it("non propone gli stipendi arrivati prima dell'inizio dei conti", () => {
    expect(bustaDaProporre('2026-12-09', 27, [], '2026-12-08')).toBeNull();
  });

  it('riferimento proposto: il mese prima dell’accredito', () => {
    expect(riferimentoPerAccredito('2027-01-27')).toBe('2026-12-01');
  });

  it('media delle ultime n buste', () => {
    const buste = [
      { mese_riferimento: '2026-09-01', netto_cent: 100000 },
      { mese_riferimento: '2026-11-01', netto_cent: 150001 },
      { mese_riferimento: '2026-10-01', netto_cent: 140000 },
    ];
    expect(mediaUltime(buste, 2)).toBe(145001);
    expect(mediaUltime(buste, 12)).toBe(130000);
    expect(mediaUltime([], 6)).toBeNull();
  });
});

describe('ricorrenze', () => {
  const mensile = { data_inizio: '2027-01-31', intervallo: 1, unita: 'mesi' };

  it('il 31 diventa l’ultimo giorno del mese e poi torna 31', () => {
    expect([0, 1, 2, 3].map((k) => occorrenza(mensile, k))).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ]);
  });

  it('anni bisestili: il 29 febbraio diventa il 28 e torna 29', () => {
    const annuale = { data_inizio: '2028-02-29', intervallo: 1, unita: 'anni' };
    expect(occorrenza(annuale, 1)).toBe('2029-02-28');
    expect(occorrenza(annuale, 4)).toBe('2032-02-29');
  });

  it('ora legale: la settimana resta di 7 giorni anche il 29 marzo', () => {
    const settimanale = { data_inizio: '2026-03-23', intervallo: 1, unita: 'settimane' };
    expect(occorrenza(settimanale, 1)).toBe('2026-03-30');
    expect(occorrenza({ ...settimanale, intervallo: 2 }, 1)).toBe('2026-04-06');
    expect(occorrenza({ ...settimanale, unita: 'giorni', intervallo: 10 }, 1)).toBe('2026-04-02');
  });

  it('crea le date scadute fino a oggi, senza superare la fine', () => {
    const r = {
      data_inizio: '2026-11-30',
      intervallo: 1,
      unita: 'mesi',
      data_fine: null,
      prossima_data: '2026-11-30',
    };
    expect(scadenze(r, '2027-01-15')).toEqual({
      date: ['2026-11-30', '2026-12-30'],
      prossima: '2027-01-30',
    });
    expect(scadenze({ ...r, prossima_data: '2026-12-30' }, '2026-12-29')).toEqual({
      date: [],
      prossima: '2026-12-30',
    });
    const conFine = { ...r, data_fine: '2026-12-15' };
    const { date, prossima } = scadenze(conFine, '2027-01-15');
    expect(date).toEqual(['2026-11-30']);
    expect(finita({ ...conFine, prossima_data: prossima })).toBe(true);
    expect(finita(r)).toBe(false);
  });
});

describe('budget', () => {
  const riga = (categoria_id: string | null, importo: number, valido_dal: string) =>
    ({ categoria_id, importo_mensile_cent: importo, valido_dal }) as Riga<'soldi_budget'>;
  const budget = [
    riga(null, 80000, '2026-10-27'),
    riga(null, 90000, '2026-11-27'),
    riga('cibo', 20000, '2026-11-27'),
  ];

  it('vale il budget più recente iniziato entro il mese', () => {
    expect(budgetIn(budget, null, '2026-11-27')).toBe(90000);
    expect(budgetIn(budget, null, '2026-10-27')).toBe(80000);
    expect(budgetIn(budget, null, '2026-09-26')).toBe(0);
    expect(budgetIn(budget, 'cibo', '2026-10-27')).toBe(0);
    expect(budgetIn(budget, 'cibo', '2026-12-25')).toBe(20000);
  });

  it('barra gialla dall’80%, rossa dal 100%', () => {
    expect(livello(7999, 10000)).toBe('ok');
    expect(livello(8000, 10000)).toBe('attenzione');
    expect(livello(10000, 10000)).toBe('superato');
  });
});

describe('obiettivi', () => {
  it('quota a settimana e al mese, per eccesso', () => {
    expect(quotaRisparmio(120000, '2026-12-09', '2027-06-09')).toEqual({
      settimana: 4616,
      mese: 20000,
    });
    expect(quotaRisparmio(1000, '2026-12-09', '2026-12-20')).toEqual({
      settimana: 500,
      mese: 1000,
    });
  });

  it('obiettivo raggiunto o scadenza passata', () => {
    expect(quotaRisparmio(0, '2026-12-09', '2027-06-09')).toEqual({ settimana: 0, mese: 0 });
    expect(quotaRisparmio(500, '2026-12-09', '2026-12-01')).toEqual({ settimana: 500, mese: 500 });
  });
});
