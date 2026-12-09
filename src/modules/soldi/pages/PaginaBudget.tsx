import { useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { SchermataVuota } from '@/ui/SchermataVuota';
import { salvaBudget, useBudget, useCategorie, useMovimentiTra, useScrittura } from '../dati';
import { useImpostazioniSoldi, type ImpostazioniSoldi } from '../impostazioni';
import { budgetIn, limitiPeriodo, livello, meseDiBudget } from '../logic/controllo';
import {
  formattaData,
  formattaEuro,
  importoPerCampo,
  leggiSaldo,
  nomeMese,
  oggi,
  spostaMese,
} from '../logic/formati';
import { alberoCategorie, filtraMovimenti, totali } from '../logic/movimenti';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaBudget() {
  return (
    <ConSoldiPronto>
      <ConImpostazioni />
    </ConSoldiPronto>
  );
}

function ConImpostazioni() {
  const { lettura } = useImpostazioniSoldi();
  // Dentro ConSoldiPronto le impostazioni sono già caricate.
  return lettura.data ? <Budget impostazioni={lettura.data} /> : null;
}

const COLORI_BARRA = { ok: 'bg-accento', attenzione: 'bg-attenzione', superato: 'bg-uscita' };

function Barra({
  nome,
  spesoCent,
  budgetCent,
}: {
  nome: string;
  spesoCent: number;
  budgetCent: number;
}) {
  const stato = livello(spesoCent, budgetCent);
  const percentuale = Math.round((spesoCent * 100) / budgetCent);
  const resto = budgetCent - spesoCent;
  return (
    <li className="flex flex-col gap-1.5 px-3 py-3">
      <span className="flex justify-between gap-2">
        <span className="truncate">{nome}</span>
        <span className="tabular-nums">
          {formattaEuro(spesoCent)}{' '}
          <span className="text-tenue">di {formattaEuro(budgetCent)}</span>
        </span>
      </span>
      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-bordo">
        <span
          className={`block h-full rounded-full ${COLORI_BARRA[stato]}`}
          style={{ width: `${Math.min(100, percentuale)}%` }}
        />
      </span>
      <span
        className={`text-sm ${stato === 'superato' ? 'text-uscita' : stato === 'attenzione' ? 'text-attenzione' : 'text-tenue'}`}
      >
        {percentuale}% ·{' '}
        {resto >= 0 ? `restano ${formattaEuro(resto)}` : `superato di ${formattaEuro(-resto)}`}
      </span>
    </li>
  );
}

function Budget({ impostazioni }: { impostazioni: ImpostazioniSoldi }) {
  const { giornoPaga } = impostazioni;
  const [mese, setMese] = useState(() => meseDiBudget(oggi(), giornoPaga));
  const { da, a } = limitiPeriodo(mese, giornoPaga);
  const movimenti = useMovimentiTra(da, a);
  const budget = useBudget();
  const categorie = useCategorie();

  const letture = [movimenti, budget, categorie];
  const fallita = letture.find((l) => l.isError);
  const pronti = movimenti.data && budget.data && categorie.data;

  const uscite = categorie.data
    ? alberoCategorie(categorie.data.filter((c) => c.tipo === 'uscita' && !c.archiviata))
    : [];
  const righe = pronti
    ? [
        { id: null, nome: 'Totale' },
        ...uscite.map(({ categoria }) => ({ id: categoria.id, nome: categoria.nome })),
      ]
        .map((r) => ({
          ...r,
          budgetCent: budgetIn(budget.data, r.id, da),
          spesoCent: totali(
            r.id
              ? filtraMovimenti(movimenti.data, { categoriaId: r.id }, categorie.data)
              : movimenti.data,
          ).usciteCent,
        }))
        .filter((r) => r.budgetCent > 0)
    : [];

  return (
    <Pagina titolo="Budget">
      <div className="mb-1 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mese di budget precedente"
          onClick={() => setMese(spostaMese(mese, -1))}
          className="flex size-11 items-center justify-center rounded-xl"
        >
          <ChevronLeft aria-hidden />
        </button>
        <h2 className="font-semibold capitalize">{nomeMese(mese)}</h2>
        <button
          type="button"
          aria-label="Mese di budget successivo"
          onClick={() => setMese(spostaMese(mese, 1))}
          className="flex size-11 items-center justify-center rounded-xl"
        >
          <ChevronRight aria-hidden />
        </button>
      </div>
      <p className="mb-4 text-center text-sm text-tenue">
        dal {formattaData(da)} al {formattaData(a)}
      </p>

      {fallita ? (
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      ) : !pronti ? (
        <p className="text-tenue">Caricamento…</p>
      ) : (
        <>
          {righe.length === 0 ? (
            <SchermataVuota titolo="Nessun budget per questo mese">
              Fissa quanto vuoi spendere al massimo, in totale o per categoria.
            </SchermataVuota>
          ) : (
            <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
              {righe.map((r) => (
                <Barra
                  key={r.id ?? 'totale'}
                  nome={r.nome}
                  spesoCent={r.spesoCent}
                  budgetCent={r.budgetCent}
                />
              ))}
            </ul>
          )}
          <ModuloBudget
            key={mese}
            da={da}
            mese={mese}
            budget={budget.data}
            scelte={[
              { id: '', nome: 'Totale' },
              ...uscite.map(({ categoria: c }) => ({ id: c.id, nome: c.nome })),
            ]}
          />
        </>
      )}
      <GiornoPaga impostazioni={impostazioni} />
    </Pagina>
  );
}

function ModuloBudget({
  da,
  mese,
  budget,
  scelte,
}: {
  da: string;
  mese: string;
  budget: NonNullable<ReturnType<typeof useBudget>['data']>;
  scelte: { id: string; nome: string }[];
}) {
  const [categoriaId, setCategoriaId] = useState('');
  const attuale = budgetIn(budget, categoriaId || null, da);
  const [importo, setImporto] = useState(attuale ? importoPerCampo(attuale) : '');
  const [errore, setErrore] = useState<string | null>(null);
  const salvataggio = useScrittura(salvaBudget);

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const cent = leggiSaldo(importo);
    if (cent === null || cent < 0)
      return setErrore('Importo non valido, per esempio 300 (0 = nessun budget).');
    const id = categoriaId || null;
    const esistente = budget.find((b) => b.categoria_id === id && b.valido_dal === da);
    try {
      await salvataggio.mutateAsync({
        id: esistente?.id,
        dati: { categoria_id: id, importo_mensile_cent: cent, valido_dal: da },
      });
      setErrore(null);
    } catch (e) {
      setErrore(messaggioErrore(e));
    }
  }

  return (
    <form
      onSubmit={salva}
      className="mt-4 flex flex-col gap-3 rounded-2xl border border-bordo bg-superficie p-4"
      noValidate
    >
      <h3 className="font-semibold">Fissa un budget</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-tenue">Per</span>
          <select
            value={categoriaId}
            onChange={(e) => {
              setCategoriaId(e.target.value);
              const valore = budgetIn(budget, e.target.value || null, da);
              setImporto(valore ? importoPerCampo(valore) : '');
            }}
            className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
          >
            {scelte.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </select>
        </label>
        <Campo
          etichetta="Al mese (€)"
          inputMode="decimal"
          placeholder="0,00"
          value={importo}
          onChange={(e) => setImporto(e.target.value)}
        />
      </div>
      <p className="text-xs text-tenue">
        Vale da {nomeMese(mese)} in poi. I mesi prima restano con il budget di allora. Scrivi 0 per
        toglierlo.
      </p>
      {errore && (
        <p role="alert" className="text-sm text-uscita">
          {errore}
        </p>
      )}
      <Pulsante type="submit" disabled={salvataggio.isPending}>
        {salvataggio.isPending ? 'Salvo…' : 'Salva il budget'}
      </Pulsante>
    </form>
  );
}

function GiornoPaga({ impostazioni }: { impostazioni: ImpostazioniSoldi }) {
  const { salvataggio } = useImpostazioniSoldi();
  return (
    <label className="mt-4 flex min-h-11 items-center justify-between gap-3 text-sm">
      <span className="text-tenue">
        Il mese di budget parte dal giorno di paga (sabato e domenica: il venerdì prima)
      </span>
      <select
        value={impostazioni.giornoPaga}
        disabled={salvataggio.isPending}
        onChange={(e) =>
          salvataggio.mutate({ ...impostazioni, giornoPaga: Number(e.target.value) })
        }
        className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
      >
        {Array.from({ length: 31 }, (_, i) => i + 1).map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </label>
  );
}
