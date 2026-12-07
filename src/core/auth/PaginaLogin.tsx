import { useState, type FormEvent } from 'react';
import { supabase } from '@/core/supabase';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pulsante } from '@/ui/Pulsante';

type Passo = 'accesso' | 'recupero-email' | 'recupero-codice';

/**
 * Login con email e password.
 * "Password dimenticata": arriva un codice via email, lo digiti qui (niente link magico,
 * che su iPhone si aprirebbe in Safari invece che nell'app), poi imposti la nuova password.
 */
export function PaginaLogin() {
  const [passo, setPasso] = useState<Passo>('accesso');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [codice, setCodice] = useState('');
  const [errore, setErrore] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);

  async function esegui(azione: () => Promise<{ error: unknown }>) {
    setErrore(null);
    setInvio(true);
    try {
      const { error } = await azione();
      if (error) setErrore(messaggioErrore(error));
      return !error;
    } catch (e) {
      setErrore(messaggioErrore(e));
      return false;
    } finally {
      setInvio(false);
    }
  }

  async function accedi(e: FormEvent) {
    e.preventDefault();
    await esegui(() => supabase.auth.signInWithPassword({ email: email.trim(), password }));
  }

  async function chiediCodice(e: FormEvent) {
    e.preventDefault();
    const ok = await esegui(() =>
      supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } }),
    );
    if (ok) setPasso('recupero-codice');
  }

  async function verificaCodice(e: FormEvent) {
    e.preventDefault();
    const ok = await esegui(() =>
      supabase.auth.verifyOtp({ email: email.trim(), token: codice.trim(), type: 'email' }),
    );
    // Sei dentro: ti porto in Impostazioni per scegliere la nuova password.
    if (ok) window.location.hash = '#/impostazioni';
  }

  function vaiA(nuovo: Passo) {
    setErrore(null);
    setPasso(nuovo);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="mb-4 size-14" />
        <h1 className="text-2xl font-bold">
          {passo === 'accesso' ? 'Accedi' : 'Recupera la password'}
        </h1>
      </div>

      {passo === 'accesso' && (
        <form onSubmit={accedi} className="flex flex-col gap-4">
          <Campo
            etichetta="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Campo
            etichetta="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Pulsante type="submit" disabled={invio}>
            {invio ? 'Accesso in corso…' : 'Accedi'}
          </Pulsante>
          <button
            type="button"
            className="min-h-11 text-sm text-accento"
            onClick={() => vaiA('recupero-email')}
          >
            Password dimenticata?
          </button>
        </form>
      )}

      {passo === 'recupero-email' && (
        <form onSubmit={chiediCodice} className="flex flex-col gap-4">
          <Campo
            etichetta="Email del tuo account"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Pulsante type="submit" disabled={invio}>
            {invio ? 'Invio…' : 'Mandami il codice'}
          </Pulsante>
          <Pulsante variante="secondario" onClick={() => vaiA('accesso')}>
            Torna al login
          </Pulsante>
        </form>
      )}

      {passo === 'recupero-codice' && (
        <form onSubmit={verificaCodice} className="flex flex-col gap-4">
          <p className="text-sm text-tenue">
            Ti ho mandato un codice a {email.trim()}. Controlla anche lo spam.
          </p>
          <Campo
            etichetta="Codice ricevuto via email"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={codice}
            onChange={(e) => setCodice(e.target.value)}
          />
          <Pulsante type="submit" disabled={invio}>
            {invio ? 'Verifica…' : 'Verifica il codice'}
          </Pulsante>
          <Pulsante variante="secondario" onClick={() => vaiA('accesso')}>
            Torna al login
          </Pulsante>
        </form>
      )}

      {errore && (
        <p role="alert" className="rounded-xl bg-uscita/10 p-3 text-sm text-uscita">
          {errore}
        </p>
      )}
    </main>
  );
}
