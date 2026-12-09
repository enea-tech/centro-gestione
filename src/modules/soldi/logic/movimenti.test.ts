import { describe, expect, it } from 'vitest';
import { saldoTotale, type Conto } from './conti';
import {
  categoriePerUso,
  filtraMovimenti,
  proposta,
  raggruppaPerGiorno,
  totali,
  ultimoDaRipetere,
  type Categoria,
  type Movimento,
} from './movimenti';
import { CHIAVI_SISTEMA, categoriePredefinite } from './predefiniti';

let contatore = 0;
function mov(dati: Partial<Movimento>): Movimento {
  contatore += 1;
  return {
    id: `m${contatore}`,
    user_id: 'u',
    tipo: 'uscita',
    importo_cent: 100,
    data: '2026-12-07',
    ora: null,
    conto_id: 'carta',
    conto_arrivo_id: null,
    categoria_id: 'cibo',
    descrizione: null,
    nota: null,
    tag: [],
    controparte: null,
    stato: 'confermato',
    origine: 'manuale',
    movimento_padre_id: null,
    collegamento_modulo: null,
    collegamento_id: null,
    ricorrenza_id: null,
    data_prevista: null,
    busta_paga_id: null,
    creato_il: `2026-12-07T10:00:${String(contatore).padStart(2, '0')}+00:00`,
    aggiornato_il: '2026-12-07T10:00:00+00:00',
    ...dati,
  };
}

function cat(dati: Partial<Categoria> & { id: string }): Categoria {
  return {
    user_id: 'u',
    tipo: 'uscita',
    nome: dati.id,
    icona: 'tag',
    colore: 'slate',
    ordine: 0,
    padre_id: null,
    archiviata: false,
    chiave_sistema: null,
    creato_il: '',
    aggiornato_il: '',
    ...dati,
  };
}

const categorie = [
  cat({ id: 'cibo', nome: 'Cibo e spesa', ordine: 0 }),
  cat({ id: 'lavoro', nome: 'Lavoro', ordine: 1 }),
  cat({ id: 'attrezzi', nome: 'Attrezzi', padre_id: 'lavoro' }),
  cat({ id: 'bar', nome: 'Bar e ristoranti', ordine: 2 }),
  cat({ id: 'vecchia', nome: 'Vecchia', ordine: 3, archiviata: true }),
  cat({ id: 'stipendio', tipo: 'entrata', nome: 'Stipendio' }),
];

describe('raggruppaPerGiorno', () => {
  it('gruppi dal giorno più recente, con totale giornaliero senza trasferimenti né da confermare', () => {
    const giorni = raggruppaPerGiorno([
      mov({ data: '2026-12-06', importo_cent: 500 }),
      mov({ data: '2026-12-07', importo_cent: 1500 }),
      mov({ data: '2026-12-07', tipo: 'entrata', importo_cent: 10000, categoria_id: 'stipendio' }),
      mov({
        data: '2026-12-07',
        tipo: 'trasferimento',
        importo_cent: 5000,
        categoria_id: null,
        conto_arrivo_id: 'contanti',
      }),
      mov({ data: '2026-12-07', importo_cent: 999, stato: 'da_confermare' }),
    ]);
    expect(giorni.map((g) => g.data)).toEqual(['2026-12-07', '2026-12-06']);
    expect(giorni[0]?.movimenti).toHaveLength(4);
    expect(giorni[0]?.totaleCent).toBe(10000 - 1500);
    expect(giorni[1]?.totaleCent).toBe(-500);
  });

  it('nello stesso giorno ordina per ora, poi per inserimento', () => {
    const presto = mov({ ora: '08:00:00' });
    const tardi = mov({ ora: '20:00:00' });
    const senzaOraNuovo = mov({});
    const [giorno] = raggruppaPerGiorno([presto, senzaOraNuovo, tardi]);
    expect(giorno?.movimenti.map((m) => m.id)).toEqual([tardi.id, presto.id, senzaOraNuovo.id]);
  });

  it('totali del periodo', () => {
    expect(
      totali([
        mov({ importo_cent: 1000 }),
        mov({ tipo: 'entrata', importo_cent: 5000 }),
        mov({ tipo: 'trasferimento', importo_cent: 700 }),
        mov({ importo_cent: 300, stato: 'da_confermare' }),
      ]),
    ).toEqual({ entrateCent: 5000, usciteCent: 1000 });
  });
});

describe('filtraMovimenti', () => {
  const caffe = mov({ categoria_id: 'bar', descrizione: 'Caffè al bar', tag: ['colazione'] });
  const pinza = mov({
    categoria_id: 'attrezzi',
    controparte: 'Ferramenta Rossi',
    importo_cent: 1250,
  });
  const prelievo = mov({
    tipo: 'trasferimento',
    categoria_id: null,
    conto_id: 'carta',
    conto_arrivo_id: 'contanti',
  });
  const tutti = [caffe, pinza, prelievo];

  it('ricerca senza accenti né maiuscole, anche per categoria e importo', () => {
    expect(filtraMovimenti(tutti, { testo: 'CAFFE' }, categorie)).toEqual([caffe]);
    expect(filtraMovimenti(tutti, { testo: 'rossi' }, categorie)).toEqual([pinza]);
    expect(filtraMovimenti(tutti, { testo: 'lavoro' }, categorie)).toEqual([pinza]);
    expect(filtraMovimenti(tutti, { testo: '12,50' }, categorie)).toEqual([pinza]);
  });

  it('la categoria madre comprende le sottocategorie', () => {
    expect(filtraMovimenti(tutti, { categoriaId: 'lavoro' }, categorie)).toEqual([pinza]);
    expect(filtraMovimenti(tutti, { categoriaId: 'attrezzi' }, categorie)).toEqual([pinza]);
  });

  it('il conto vale sia in partenza sia in arrivo; tipo e tag', () => {
    expect(filtraMovimenti(tutti, { contoId: 'contanti' }, categorie)).toEqual([prelievo]);
    expect(filtraMovimenti(tutti, { tipo: 'trasferimento' }, categorie)).toEqual([prelievo]);
    expect(filtraMovimenti(tutti, { tag: 'colazione' }, categorie)).toEqual([caffe]);
  });
});

describe("proposte per l'aggiunta rapida", () => {
  it('propone conto e categoria più usati; a parità, il più recente', () => {
    const recenti = [
      mov({ categoria_id: 'cibo', conto_id: 'carta' }),
      mov({ categoria_id: 'bar', conto_id: 'contanti' }),
      mov({ categoria_id: 'bar', conto_id: 'contanti' }),
      mov({ tipo: 'entrata', categoria_id: 'stipendio' }),
    ];
    expect(proposta(recenti, 'uscita')).toEqual({
      contoId: 'contanti',
      contoArrivoId: undefined,
      categoriaId: 'bar',
    });
    expect(proposta([], 'uscita')).toEqual({
      contoId: undefined,
      contoArrivoId: undefined,
      categoriaId: undefined,
    });
  });

  it('le commissioni automatiche non contano e non si ripetono', () => {
    const spesa = mov({ categoria_id: 'cibo' });
    const commissione = mov({ categoria_id: 'bar', movimento_padre_id: 'x' });
    expect(ultimoDaRipetere([spesa, commissione])).toBe(spesa);
    expect(proposta([spesa, commissione], 'uscita').categoriaId).toBe('cibo');
  });

  it("categorie per uso: prima le più usate, poi l'ordine dell'albero; niente archiviate", () => {
    const recenti = [
      mov({ categoria_id: 'bar' }),
      mov({ categoria_id: 'bar' }),
      mov({ categoria_id: 'attrezzi' }),
    ];
    expect(categoriePerUso(categorie, recenti, 'uscita').map((c) => c.id)).toEqual([
      'bar',
      'attrezzi',
      'cibo',
      'lavoro',
    ]);
  });
});

describe('categorie predefinite', () => {
  it('ci sono tutte le categorie di sistema, una volta sola', () => {
    let n = 0;
    const righe = categoriePredefinite(() => `id${++n}`);
    const chiavi = righe.map((r) => r.chiave_sistema).filter(Boolean);
    expect([...chiavi].sort()).toEqual([...CHIAVI_SISTEMA].sort());
  });

  it('le sottocategorie puntano a una madre dello stesso tipo, inserita prima', () => {
    let n = 0;
    const righe = categoriePredefinite(() => `id${++n}`);
    righe.forEach((r, i) => {
      if (!r.padre_id) return;
      const madre = righe.findIndex((m) => m.id === r.padre_id);
      expect(madre).toBeGreaterThanOrEqual(0);
      expect(madre).toBeLessThan(i);
      expect(righe[madre]?.tipo).toBe(r.tipo);
    });
  });
});

describe('saldoTotale', () => {
  const conto = (id: string, dati: Partial<Conto> = {}): Conto => ({
    id,
    user_id: 'u',
    nome: id,
    tipo: 'contanti',
    saldo_iniziale_cent: 0,
    data_saldo_iniziale: '2026-12-01',
    colore: 'slate',
    icona: 'wallet',
    ordine: 0,
    incluso_nel_totale: true,
    archiviato: false,
    creato_il: '',
    aggiornato_il: '',
    ...dati,
  });

  it('somma solo i conti attivi e inclusi nel totale', () => {
    const conti = [
      conto('a'),
      conto('b', { incluso_nel_totale: false }),
      conto('c', { archiviato: true }),
      conto('d'),
    ];
    const saldi = ['a', 'b', 'c', 'd'].map((id, i) => ({
      conto_id: id,
      user_id: 'u',
      saldo_cent: (i + 1) * 1000,
      saldo_previsto_cent: 0,
    }));
    expect(saldoTotale(conti, saldi)).toBe(1000 + 4000);
  });
});
