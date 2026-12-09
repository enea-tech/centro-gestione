import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { SchermataVuota } from '@/ui/SchermataVuota';
import {
  eliminaRicorrenza,
  salvaRicorrenza,
  useCategorie,
  useConti,
  useRicorrenze,
  useScrittura,
  type Ricorrenza,
} from '../dati';
import { contiAttivi, type Conto } from '../logic/conti';
import { finita, scadenze, UNITA, type Unita } from '../logic/controllo';
import {
  aggiungiGiorni,
  formattaData,
  formattaEuro,
  importoPerCampo,
  leggiImporto,
  oggi,
} from '../logic/formati';
import { alberoCategorie, type Categoria, type TipoMovimento } from '../logic/movimenti';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaRicorrenti() {
  return (
    <ConSoldiPronto>
      <Ricorrenti />
    </ConSoldiPronto>
  );
}

const FREQUENZE = {
  settimanale: { etichetta: 'Ogni settimana', unita: 'settimane' },
  mensile: { etichetta: 'Ogni mese', unita: 'mesi' },
  annuale: { etichetta: 'Ogni anno', unita: 'anni' },
  personalizzata: { etichetta: 'Personalizzata', unita: null },
} as const;
type Frequenza = keyof typeof FREQUENZE;

const NOMI_UNITA: Record<Unita, [string, string]> = {
  giorni: ['giorno', 'giorni'],
  settimane: ['settimana', 'settimane'],
  mesi: ['mese', 'mesi'],
  anni: ['anno', 'anni'],
};

function descriviFrequenza(r: Pick<Ricorrenza, 'intervallo' | 'unita'>): string {
  const [uno, tanti] = NOMI_UNITA[r.unita as Unita] ?? ['', ''];
  return r.intervallo === 1 ? `Ogni ${uno}` : `Ogni ${r.intervallo} ${tanti}`;
}

function Ricorrenti() {
  const ricorrenze = useRicorrenze();
  const conti = useConti();
  const categorie = useCategorie();
  const [aperta, setAperta] = useState<string | null>(null);

  const letture = [ricorrenze, conti, categorie];
  const fallita = letture.find((l) => l.isError);
  if (fallita)
    return (
      <Pagina titolo="Ricorrenti">
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      </Pagina>
    );
  if (!ricorrenze.data || !conti.data || !categorie.data)
    return <p className="p-6 text-tenue">Caricamento…</p>;

  const dati = { conti: conti.data, categorie: categorie.data };

  return (
    <Pagina titolo="Ricorrenti">
      <p className="mb-4 text-sm text-tenue">
        Alla data giusta l’app crea il movimento <strong>da confermare</strong>: lo trovi in cima ai
        Movimenti. Non conferma mai niente da sola.
      </p>

      {ricorrenze.data.length === 0 ? (
        <SchermataVuota titolo="Nessuna spesa o entrata ricorrente">
          Per esempio l’abbonamento del telefono, l’affitto o la paghetta settimanale.
        </SchermataVuota>
      ) : (
        <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
          {ricorrenze.data.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-expanded={aperta === r.id}
                onClick={() => setAperta(aperta === r.id ? null : r.id)}
                className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.descrizione}</span>
                  <span className="block text-sm text-tenue">
                    {descriviFrequenza(r)} ·{' '}
                    {!r.attiva
                      ? 'in pausa'
                      : finita(r)
                        ? 'finita'
                        : `prossima ${formattaData(r.prossima_data)}`}
                  </span>
                </span>
                <span
                  className={`font-semibold tabular-nums ${r.tipo === 'entrata' ? 'text-entrata' : r.tipo === 'uscita' ? 'text-uscita' : ''}`}
                >
                  {formattaEuro(r.importo_cent)}
                </span>
              </button>
              {aperta === r.id && (
                <ModuloRicorrenza ricorrenza={r} {...dati} onFine={() => setAperta(null)} />
              )}
            </li>
          ))}
        </ul>
      )}

      {aperta === 'nuova' ? (
        <div className="mt-4 rounded-2xl border border-bordo bg-superficie">
          <ModuloRicorrenza {...dati} onFine={() => setAperta(null)} />
        </div>
      ) : (
        <Pulsante
          variante="secondario"
          className="mt-4 flex w-full items-center justify-center gap-2"
          onClick={() => setAperta('nuova')}
        >
          <Plus aria-hidden size={18} /> Nuova ricorrente
        </Pulsante>
      )}
    </Pagina>
  );
}

function frequenzaDi(r?: Ricorrenza): Frequenza {
  if (!r) return 'mensile';
  if (r.intervallo !== 1) return 'personalizzata';
  if (r.unita === 'settimane') return 'settimanale';
  if (r.unita === 'mesi') return 'mensile';
  if (r.unita === 'anni') return 'annuale';
  return 'personalizzata';
}

function ModuloRicorrenza({
  ricorrenza: r,
  conti,
  categorie,
  onFine,
}: {
  ricorrenza?: Ricorrenza;
  conti: Conto[];
  categorie: Categoria[];
  onFine: () => void;
}) {
  const attivi = contiAttivi(conti);
  const [tipo, setTipo] = useState<TipoMovimento>((r?.tipo as TipoMovimento) ?? 'uscita');
  const [importo, setImporto] = useState(r ? importoPerCampo(r.importo_cent) : '');
  const [descrizione, setDescrizione] = useState(r?.descrizione ?? '');
  const [contoId, setContoId] = useState(r?.conto_id ?? attivi[0]?.id ?? '');
  const [arrivoId, setArrivoId] = useState(r?.conto_arrivo_id ?? attivi[1]?.id ?? '');
  const [categoriaId, setCategoriaId] = useState(r?.categoria_id ?? '');
  const [frequenza, setFrequenza] = useState<Frequenza>(frequenzaDi(r));
  const [intervallo, setIntervallo] = useState(String(r?.intervallo ?? 2));
  const [unita, setUnita] = useState<Unita>((r?.unita as Unita) ?? 'settimane');
  const [inizio, setInizio] = useState(r?.data_inizio ?? oggi());
  const [fine, setFine] = useState(r?.data_fine ?? '');
  const [attiva, setAttiva] = useState(r?.attiva ?? true);
  const [errore, setErrore] = useState<string | null>(null);
  const salvataggio = useScrittura(salvaRicorrenza);
  const eliminazione = useScrittura(eliminaRicorrenza);

  const albero = alberoCategorie(categorie.filter((c) => c.tipo === tipo && !c.archiviata));
  const categoriaValida = albero.some(
    (ramo) => ramo.categoria.id === categoriaId || ramo.figlie.some((f) => f.id === categoriaId),
  );

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const importoCent = leggiImporto(importo);
    const personalizzata = frequenza === 'personalizzata';
    const ogni = personalizzata ? Number(intervallo) : 1;
    const unitaScelta = FREQUENZE[frequenza].unita ?? unita;
    if (importoCent === null) return setErrore('Importo non valido, per esempio 9,99.');
    if (!descrizione.trim()) return setErrore('Scrivi una descrizione, per esempio "Telefono".');
    if (tipo === 'trasferimento' && (!arrivoId || arrivoId === contoId))
      return setErrore('Scegli due conti diversi.');
    if (tipo !== 'trasferimento' && !categoriaValida) return setErrore('Scegli una categoria.');
    if (!Number.isInteger(ogni) || ogni < 1 || ogni > 365)
      return setErrore('Il numero della frequenza va da 1 a 365.');
    if (!inizio) return setErrore('Scegli la data della prima volta.');
    if (fine && fine < inizio) return setErrore('La data di fine viene prima dell’inizio.');

    const regola = { data_inizio: inizio, intervallo: ogni, unita: unitaScelta };
    const regolaCambiata =
      !r || r.data_inizio !== inizio || r.intervallo !== ogni || r.unita !== unitaScelta;
    // Regola nuova su una ricorrenza esistente: si riparte da oggi, senza ricreare il passato.
    const prossima = !regolaCambiata
      ? r.prossima_data
      : !r || inizio >= oggi()
        ? inizio
        : scadenze(
            { ...regola, data_fine: null, prossima_data: inizio },
            aggiungiGiorni(oggi(), -1),
          ).prossima;
    try {
      await salvataggio.mutateAsync({
        id: r?.id,
        dati: {
          tipo,
          importo_cent: importoCent,
          descrizione: descrizione.trim().slice(0, 200),
          conto_id: contoId,
          conto_arrivo_id: tipo === 'trasferimento' ? arrivoId : null,
          categoria_id: tipo === 'trasferimento' ? null : categoriaId,
          ...regola,
          data_fine: fine || null,
          prossima_data: prossima,
          attiva,
        },
      });
      onFine();
    } catch (e) {
      setErrore(messaggioErrore(e));
    }
  }

  async function elimina() {
    if (!r || !window.confirm('Eliminare la ricorrenza? I movimenti già creati restano.')) return;
    try {
      await eliminazione.mutateAsync(r.id);
      onFine();
    } catch (e) {
      setErrore(messaggioErrore(e));
    }
  }

  const sceltaConto = (etichetta: string, valore: string, cambia: (v: string) => void) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-tenue">{etichetta}</span>
      <select
        value={valore}
        onChange={(e) => cambia(e.target.value)}
        className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
      >
        {attivi.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form onSubmit={salva} className="flex flex-col gap-4 border-t border-bordo p-4" noValidate>
      <div
        role="radiogroup"
        aria-label="Tipo"
        className="grid grid-cols-3 gap-1 rounded-xl bg-sfondo p-1"
      >
        {(
          [
            ['uscita', 'Spesa'],
            ['entrata', 'Entrata'],
            ['trasferimento', 'Trasferim.'],
          ] as const
        ).map(([valore, etichetta]) => (
          <button
            key={valore}
            type="button"
            role="radio"
            aria-checked={tipo === valore}
            onClick={() => setTipo(valore)}
            className={`min-h-11 rounded-lg text-sm ${tipo === valore ? 'bg-superficie font-semibold shadow-sm' : 'text-tenue'}`}
          >
            {etichetta}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo
          etichetta="Importo (€)"
          inputMode="decimal"
          placeholder="0,00"
          value={importo}
          onChange={(e) => setImporto(e.target.value)}
        />
        <Campo
          etichetta="Descrizione"
          maxLength={200}
          value={descrizione}
          onChange={(e) => setDescrizione(e.target.value)}
        />
      </div>
      {tipo === 'trasferimento' ? (
        <div className="grid grid-cols-2 gap-3">
          {sceltaConto('Da', contoId, setContoId)}
          {sceltaConto('A', arrivoId, setArrivoId)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {sceltaConto('Conto', contoId, setContoId)}
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-tenue">Categoria</span>
            <select
              value={categoriaValida ? categoriaId : ''}
              onChange={(e) => setCategoriaId(e.target.value)}
              className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
            >
              <option value="" disabled>
                Scegli…
              </option>
              {albero.flatMap(({ categoria, figlie }) => [
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>,
                ...figlie.map((f) => (
                  <option key={f.id} value={f.id}>
                    — {f.nome}
                  </option>
                )),
              ])}
            </select>
          </label>
        </div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-tenue">Frequenza</span>
        <select
          value={frequenza}
          onChange={(e) => setFrequenza(e.target.value as Frequenza)}
          className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
        >
          {Object.entries(FREQUENZE).map(([valore, { etichetta }]) => (
            <option key={valore} value={valore}>
              {etichetta}
            </option>
          ))}
        </select>
      </label>
      {frequenza === 'personalizzata' && (
        <div className="grid grid-cols-2 gap-3">
          <Campo
            etichetta="Ogni"
            inputMode="numeric"
            value={intervallo}
            onChange={(e) => setIntervallo(e.target.value)}
          />
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-tenue">Unità</span>
            <select
              value={unita}
              onChange={(e) => setUnita(e.target.value as Unita)}
              className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
            >
              {UNITA.filter((u) => u !== 'anni').map((u) => (
                <option key={u} value={u}>
                  {NOMI_UNITA[u][1]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo
          etichetta="Prima volta il"
          type="date"
          value={inizio}
          onChange={(e) => setInizio(e.target.value)}
        />
        <Campo
          etichetta="Fine (facoltativa)"
          type="date"
          value={fine}
          onChange={(e) => setFine(e.target.value)}
        />
      </div>
      <p className="-mt-2 text-xs text-tenue">
        Se il giorno non esiste nel mese (es. il 31), si usa l’ultimo giorno del mese.
      </p>
      {r && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={attiva}
            onChange={(e) => setAttiva(e.target.checked)}
          />
          Attiva (togli la spunta per metterla in pausa)
        </label>
      )}
      {errore && (
        <p role="alert" className="text-sm text-uscita">
          {errore}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Pulsante variante="secondario" onClick={onFine}>
          Chiudi
        </Pulsante>
        <Pulsante type="submit" disabled={salvataggio.isPending}>
          {salvataggio.isPending ? 'Salvo…' : 'Salva'}
        </Pulsante>
      </div>
      {r && (
        <Pulsante variante="pericolo" disabled={eliminazione.isPending} onClick={elimina}>
          Elimina la ricorrenza
        </Pulsante>
      )}
    </form>
  );
}
