import { describe, expect, it } from 'vitest';
import { leggiImpostazioni, schemaImpostazioniCore } from './schema';

const leggi = (dati: unknown) => leggiImpostazioni(schemaImpostazioniCore, dati);

describe('impostazioni del nucleo', () => {
  it('usa i valori predefiniti se non ci sono dati', () => {
    expect(leggi(null)).toEqual({ tema: 'sistema' });
    expect(leggi(undefined)).toEqual({ tema: 'sistema' });
    expect(leggi({})).toEqual({ tema: 'sistema' });
  });

  it('legge i valori validi', () => {
    expect(leggi({ tema: 'scuro' })).toEqual({ tema: 'scuro' });
  });

  it('non si rompe con dati sbagliati o di versioni vecchie', () => {
    expect(leggi({ tema: 'viola' })).toEqual({ tema: 'sistema' });
    expect(leggi('testo a caso')).toEqual({ tema: 'sistema' });
    expect(leggi({ tema: 'chiaro', campoVecchio: 1 })).toEqual({ tema: 'chiaro' });
  });
});
