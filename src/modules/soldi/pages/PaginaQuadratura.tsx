import { useState } from 'react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import {
  salvaQuadratura,
  useCategorie,
  useConti,
  useQuadrature,
  useSaldi,
  useScrittura,
} from '../dati';
import { useImpostazioniSoldi } from '../impostazioni';
import { contiAttivi, saldiPerConto } from '../logic/conti';
import { formattaData, formattaEuro, leggiSaldo, oggi } from '../logic/formati';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaQuadratura() {
  return (
    <ConSoldiPronto>
      <Quadratura />
    </ConSoldiPronto>
  );
}

function Quadratura() {
  const conti = useConti();
  const saldi = useSaldi();
  const categorie = useCategorie();
  const quadrature = useQuadrature();
  const { lettura, salvataggio: impostazioni } = useImpostazioniSoldi();
  const [scelto, setScelto] = useState<string | null>(null);
  const [reale, setReale] = useState('');
  const [esito, setEsito] = useState<string | null>(null);
  const salvataggio = useScrittura(salvaQuadratura);

  const letture = [conti, saldi, categorie, quadrature];
  const fallita = letture.find((l) => l.isError);
  if (fallita)
    return (
      <Pagina titolo="Quadratura">
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      </Pagina>
    );
  if (!conti.data || !saldi.data || !categorie.data || !quadrature.data)
    return <p className="p-6 text-tenue">Caricamento…</p>;

  const attivi = contiAttivi(conti.data);
  const conto =
    attivi.find((c) => c.id === scelto) ?? attivi.find((c) => c.tipo === 'contanti') ?? attivi[0];
  const previstoCent = conto ? (saldiPerConto(saldi.data).get(conto.id)?.attuale ?? 0) : 0;
  const realeCent = reale.trim() ? leggiSaldo(reale) : null;
  const differenza = realeCent === null ? null : realeCent - previstoCent;
  const nomeConto = (id: string) => conti.data.find((c) => c.id === id)?.nome ?? '?';

  async function registra(correggi: boolean) {
    if (!conto || realeCent === null || differenza === null) return;
    const chiave = differenza > 0 ? 'non_registrato_entrata' : 'non_registrato';
    const categoria = categorie.data?.find((c) => c.chiave_sistema === chiave);
    if (correggi && !categoria)
      return setEsito('Manca la categoria "Non registrato": controlla le Categorie.');
    try {
      await salvataggio.mutateAsync({
        contoId: conto.id,
        previstoCent,
        realeCent,
        correzione: correggi && categoria ? { categoriaId: categoria.id, data: oggi() } : undefined,
      });
      setReale('');
      setEsito(
        differenza === 0
          ? 'Perfetto: i conti tornano.'
          : correggi
            ? `Saldo corretto: ora ${conto.nome} segna ${formattaEuro(realeCent)}.`
            : 'Quadratura salvata senza correzione.',
      );
    } catch (e) {
      setEsito(messaggioErrore(e));
    }
  }

  return (
    <Pagina titolo="Quadratura">
      <p className="mb-4 text-sm text-tenue">
        Conta i contanti o guarda il saldo della carta nell’app della banca, e scrivi quanto hai
        davvero.
      </p>

      <div role="radiogroup" aria-label="Conto" className="mb-4 flex flex-wrap gap-2">
        {attivi.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === conto?.id}
            onClick={() => {
              setScelto(c.id);
              setReale('');
              setEsito(null);
            }}
            className={`min-h-11 rounded-full border px-4 text-sm ${c.id === conto?.id ? 'border-accento bg-accento text-white dark:text-sfondo' : 'border-bordo bg-superficie'}`}
          >
            {c.nome}
          </button>
        ))}
      </div>

      {conto && (
        <div className="flex flex-col gap-3 rounded-2xl border border-bordo bg-superficie p-4">
          <p className="flex justify-between">
            <span className="text-tenue">Secondo l’app</span>
            <span className="font-semibold tabular-nums">{formattaEuro(previstoCent)}</span>
          </p>
          <Campo
            etichetta={
              conto.tipo === 'contanti' ? 'Quanti contanti hai davvero (€)' : 'Saldo vero (€)'
            }
            inputMode="decimal"
            placeholder="0,00"
            value={reale}
            onChange={(e) => {
              setReale(e.target.value);
              setEsito(null);
            }}
          />
          {reale.trim() && realeCent === null && (
            <p role="alert" className="text-sm text-uscita">
              Importo non valido, per esempio 42,50.
            </p>
          )}
          {differenza !== null && (
            <p aria-live="polite" className="flex justify-between">
              <span className="text-tenue">Differenza</span>
              <span
                className={`font-semibold tabular-nums ${differenza > 0 ? 'text-entrata' : differenza < 0 ? 'text-uscita' : ''}`}
              >
                {differenza > 0 ? '+' : ''}
                {formattaEuro(differenza)}
              </span>
            </p>
          )}
          {differenza !== null && differenza !== 0 && (
            <p className="text-sm text-tenue">
              {differenza < 0
                ? 'Hai meno soldi di quelli registrati: forse una spesa dimenticata.'
                : 'Hai più soldi di quelli registrati: forse un’entrata dimenticata.'}{' '}
              La correzione aggiunge un movimento “Non registrato” di{' '}
              {formattaEuro(Math.abs(differenza))}.
            </p>
          )}
          {differenza === 0 && (
            <Pulsante disabled={salvataggio.isPending} onClick={() => void registra(false)}>
              Salva: i conti tornano
            </Pulsante>
          )}
          {differenza !== null && differenza !== 0 && (
            <div className="grid grid-cols-2 gap-3">
              <Pulsante
                variante="secondario"
                disabled={salvataggio.isPending}
                onClick={() => void registra(false)}
              >
                Salva senza correggere
              </Pulsante>
              <Pulsante disabled={salvataggio.isPending} onClick={() => void registra(true)}>
                Correggi il saldo
              </Pulsante>
            </div>
          )}
          {esito && (
            <p role="status" className="text-sm">
              {esito}
            </p>
          )}
        </div>
      )}

      {lettura.data && (
        <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={lettura.data.promemoriaQuadratura}
            disabled={impostazioni.isPending}
            onChange={(e) =>
              lettura.data &&
              impostazioni.mutate({ ...lettura.data, promemoriaQuadratura: e.target.checked })
            }
          />
          Ricordamelo ogni settimana (avviso nei Movimenti)
        </label>
      )}

      <h2 className="mt-6 mb-2 font-semibold">Storico</h2>
      {quadrature.data.length === 0 ? (
        <p className="text-sm text-tenue">Ancora nessuna quadratura.</p>
      ) : (
        <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
          {quadrature.data.map((q) => {
            const diff = q.differenza_cent ?? 0;
            return (
              <li key={q.id} className="flex min-h-14 items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {nomeConto(q.conto_id)} · {formattaData(oggi(new Date(q.momento)))}
                  </span>
                  <span className="block text-sm text-tenue tabular-nums">
                    app {formattaEuro(q.saldo_previsto_cent)} · vero{' '}
                    {formattaEuro(q.saldo_reale_cent)}
                    {q.movimento_correzione_id && ' · corretto'}
                  </span>
                </span>
                <span
                  className={`font-semibold tabular-nums ${diff > 0 ? 'text-entrata' : diff < 0 ? 'text-uscita' : 'text-tenue'}`}
                >
                  {diff > 0 ? '+' : ''}
                  {formattaEuro(diff)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Pagina>
  );
}
