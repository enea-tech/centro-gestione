import { describe, expect, it } from 'vitest';
import { messaggioErrore } from './messaggi';

describe('messaggioErrore', () => {
  it('traduce i codici noti di Supabase', () => {
    expect(messaggioErrore({ code: 'invalid_credentials' })).toBe('Email o password sbagliate.');
    expect(messaggioErrore({ code: 'same_password' })).toMatch(/diversa/);
  });

  it('riconosce gli errori di rete', () => {
    expect(messaggioErrore({ name: 'AuthRetryableFetchError' })).toMatch(/Connessione/);
  });

  it('ha sempre un messaggio di riserva', () => {
    expect(messaggioErrore(null)).toMatch(/Riprova/);
    expect(messaggioErrore({ code: 'sconosciuto' })).toMatch(/Riprova/);
    expect(messaggioErrore('stringa')).toMatch(/Riprova/);
  });
});
