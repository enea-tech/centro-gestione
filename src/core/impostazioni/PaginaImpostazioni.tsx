import { useState, type FormEvent } from 'react';
import { supabase } from '@/core/supabase';
import { useSessione } from '@/core/auth/sessione';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { useImpostazioni } from './dati';
import { schemaImpostazioniCore, type Tema } from './schema';

const TEMI: { valore: Tema; etichetta: string }[] = [
  { valore: 'sistema', etichetta: 'Come iPhone' },
  { valore: 'chiaro', etichetta: 'Chiaro' },
  { valore: 'scuro', etichetta: 'Scuro' },
];

export function PaginaImpostazioni() {
  const { sessione } = useSessione();
  const { lettura, salvataggio } = useImpostazioni('core', schemaImpostazioniCore);

  return (
    <Pagina titolo="Impostazioni">
      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-tenue uppercase">Aspetto</h2>
        {lettura.isError ? (
          <div role="alert" className="flex flex-col gap-2">
            <p className="text-uscita">{messaggioErrore(lettura.error)}</p>
            <Pulsante variante="secondario" onClick={() => lettura.refetch()}>
              Riprova
            </Pulsante>
          </div>
        ) : (
          <fieldset
            className="grid grid-cols-3 gap-2"
            disabled={lettura.isPending || salvataggio.isPending}
          >
            <legend className="sr-only">Tema</legend>
            {TEMI.map((t) => (
              <Pulsante
                key={t.valore}
                variante={lettura.data?.tema === t.valore ? 'primario' : 'secondario'}
                aria-pressed={lettura.data?.tema === t.valore}
                onClick={() =>
                  lettura.data && salvataggio.mutate({ ...lettura.data, tema: t.valore })
                }
              >
                {t.etichetta}
              </Pulsante>
            ))}
          </fieldset>
        )}
        {salvataggio.isError && (
          <p role="alert" className="mt-2 text-sm text-uscita">
            {messaggioErrore(salvataggio.error)}
          </p>
        )}
      </section>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-tenue uppercase">Account</h2>
        <p className="mb-4 text-sm">
          Accesso come <strong>{sessione?.user.email}</strong>
        </p>
        <CambiaPassword />
        <Pulsante
          variante="pericolo"
          className="mt-6 w-full"
          onClick={() => supabase.auth.signOut()}
        >
          Esci
        </Pulsante>
      </section>
    </Pagina>
  );
}

function CambiaPassword() {
  const [password, setPassword] = useState('');
  const [conferma, setConferma] = useState('');
  const [esito, setEsito] = useState<{ ok: boolean; testo: string } | null>(null);
  const [invio, setInvio] = useState(false);

  async function salva(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setEsito({ ok: false, testo: 'Usa almeno 8 caratteri.' });
    if (password !== conferma)
      return setEsito({ ok: false, testo: 'Le due password non coincidono.' });
    setInvio(true);
    const { error } = await supabase.auth.updateUser({ password });
    setInvio(false);
    if (error) return setEsito({ ok: false, testo: messaggioErrore(error) });
    setPassword('');
    setConferma('');
    setEsito({ ok: true, testo: 'Password aggiornata.' });
  }

  return (
    <form onSubmit={salva} className="flex flex-col gap-3">
      <Campo
        etichetta="Nuova password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Campo
        etichetta="Ripeti la nuova password"
        type="password"
        autoComplete="new-password"
        value={conferma}
        onChange={(e) => setConferma(e.target.value)}
      />
      <Pulsante type="submit" variante="secondario" disabled={invio || !password}>
        {invio ? 'Salvataggio…' : 'Cambia password'}
      </Pulsante>
      {esito && (
        <p role="status" className={`text-sm ${esito.ok ? 'text-entrata' : 'text-uscita'}`}>
          {esito.testo}
        </p>
      )}
    </form>
  );
}
