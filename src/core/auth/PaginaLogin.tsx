import { useState, type FormEvent } from 'react';
import { supabase } from '@/core/supabase';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pulsante } from '@/ui/Pulsante';

/**
 * Login con email e password.
 * Niente recupero via email: con il piano gratuito di Supabase le email non si possono
 * personalizzare. La password si reimposta dal pannello di Supabase (vedi README).
 */
export function PaginaLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errore, setErrore] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);

  async function accedi(e: FormEvent) {
    e.preventDefault();
    setErrore(null);
    setInvio(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setErrore(messaggioErrore(error));
    } catch (err) {
      setErrore(messaggioErrore(err));
    } finally {
      setInvio(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="mb-4 size-14" />
        <h1 className="text-2xl font-bold">Accedi</h1>
      </div>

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
      </form>

      {errore && (
        <p role="alert" className="rounded-xl bg-uscita/10 p-3 text-sm text-uscita">
          {errore}
        </p>
      )}

      <p className="text-center text-sm text-tenue">
        Password dimenticata? Si reimposta dal computer, nel pannello di Supabase.
      </p>
    </main>
  );
}
