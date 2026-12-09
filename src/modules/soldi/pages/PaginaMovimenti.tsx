import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { Pagina } from '@/ui/Pagina';
import { SchermataVuota } from '@/ui/SchermataVuota';
import { useCategorie, useConti, useMovimentiMese, useSaldi } from '../dati';
import { saldoTotale, type Conto } from '../logic/conti';
import {
  etichettaGiorno,
  formattaEuro,
  meseDi,
  nomeMese,
  oggi,
  spostaMese,
} from '../logic/formati';
import {
  alberoCategorie,
  effetto,
  filtraMovimenti,
  nomeCompleto,
  raggruppaPerGiorno,
  tagUsati,
  totali,
  type Categoria,
  type Filtri,
  type Movimento,
} from '../logic/movimenti';
import { Avviso } from '../ui/Avviso';
import { Bollino } from '../ui/Bollino';
import { useInEliminazione } from '../ui/eliminazioni';
import { DaFare } from './DaFare';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaMovimenti() {
  return (
    <ConSoldiPronto>
      <Movimenti />
    </ConSoldiPronto>
  );
}

function Movimenti() {
  const dataOggi = oggi();
  const [mese, setMese] = useState(meseDi(dataOggi));
  const [filtri, setFiltri] = useState<Filtri>({});
  const [mostraFiltri, setMostraFiltri] = useState(false);
  const movimenti = useMovimentiMese(mese);
  const conti = useConti();
  const categorie = useCategorie();
  const saldi = useSaldi();

  const letture = [movimenti, conti, categorie, saldi];
  const fallita = letture.find((l) => l.isError);
  const pronti = movimenti.data && conti.data && categorie.data && saldi.data;

  const nascosti = useInEliminazione();
  const filtrati = pronti
    ? filtraMovimenti(
        movimenti.data.filter(
          (m) =>
            // I da confermare stanno a parte, in cima (DaFare)
            m.stato === 'confermato' &&
            !nascosti.has(m.id) &&
            !nascosti.has(m.movimento_padre_id ?? ''),
        ),
        filtri,
        categorie.data,
      )
    : [];
  const giorni = raggruppaPerGiorno(filtrati);
  const { entrateCent, usciteCent } = totali(filtrati);
  const filtriAttivi = Object.values(filtri).filter(Boolean).length;

  return (
    <Pagina titolo="Movimenti">
      {conti.data && saldi.data && (
        <Link
          to="/soldi/conti"
          className="mb-4 flex min-h-11 items-center justify-between rounded-2xl border border-bordo bg-superficie px-4 py-3"
        >
          <span className="text-sm text-tenue">Totale nei conti</span>
          <span className="text-lg font-semibold tabular-nums">
            {formattaEuro(saldoTotale(conti.data, saldi.data))}
          </span>
        </Link>
      )}
      {conti.data && saldi.data && categorie.data && (
        <DaFare conti={conti.data} saldi={saldi.data} categorie={categorie.data} />
      )}

      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mese precedente"
          onClick={() => setMese(spostaMese(mese, -1))}
          className="flex size-11 items-center justify-center rounded-xl"
        >
          <ChevronLeft aria-hidden />
        </button>
        <h2 className="font-semibold capitalize">{nomeMese(mese)}</h2>
        <button
          type="button"
          aria-label="Mese successivo"
          onClick={() => setMese(spostaMese(mese, 1))}
          className="flex size-11 items-center justify-center rounded-xl"
        >
          <ChevronRight aria-hidden />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 text-center text-sm">
        <div className="rounded-xl bg-superficie p-2">
          <div className="text-tenue">Entrate</div>
          <div className="font-semibold text-entrata tabular-nums">{formattaEuro(entrateCent)}</div>
        </div>
        <div className="rounded-xl bg-superficie p-2">
          <div className="text-tenue">Uscite</div>
          <div className="font-semibold text-uscita tabular-nums">{formattaEuro(usciteCent)}</div>
        </div>
      </div>

      <div className="mb-3 flex gap-2">
        <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-bordo bg-superficie px-3">
          <Search aria-hidden size={18} className="text-tenue" />
          <span className="sr-only">Cerca</span>
          <input
            type="search"
            placeholder="Cerca"
            value={filtri.testo ?? ''}
            onChange={(e) => setFiltri({ ...filtri, testo: e.target.value })}
            className="min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <button
          type="button"
          aria-expanded={mostraFiltri}
          onClick={() => setMostraFiltri(!mostraFiltri)}
          className={`flex min-h-11 items-center gap-1 rounded-xl border px-3 text-sm ${filtriAttivi && !filtri.testo ? 'border-accento text-accento' : 'border-bordo'}`}
        >
          <SlidersHorizontal aria-hidden size={18} />
          Filtri
        </button>
      </div>

      {mostraFiltri && conti.data && categorie.data && movimenti.data && (
        <PannelloFiltri
          filtri={filtri}
          onChange={setFiltri}
          conti={conti.data}
          categorie={categorie.data}
          tag={tagUsati(movimenti.data)}
        />
      )}

      {fallita ? (
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      ) : !pronti ? (
        <p className="text-tenue">Caricamento…</p>
      ) : giorni.length === 0 ? (
        <SchermataVuota
          titolo={
            filtriAttivi ? 'Nessun movimento con questi filtri' : 'Nessun movimento in questo mese'
          }
        >
          {filtriAttivi
            ? 'Prova a togliere qualche filtro.'
            : 'Tocca + in basso per aggiungere una spesa.'}
        </SchermataVuota>
      ) : (
        <div className="flex flex-col gap-4">
          {giorni.map((g) => (
            <section key={g.data}>
              <h3 className="mb-1 flex justify-between px-1 text-sm text-tenue">
                <span className="first-letter:uppercase">{etichettaGiorno(g.data, dataOggi)}</span>
                <span className="tabular-nums">{formattaEuro(g.totaleCent)}</span>
              </h3>
              <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
                {g.movimenti.map((m) => (
                  <RigaMovimento
                    key={m.id}
                    movimento={m}
                    conti={conti.data}
                    categorie={categorie.data}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <Avviso />
    </Pagina>
  );
}

function RigaMovimento({
  movimento: m,
  conti,
  categorie,
}: {
  movimento: Movimento;
  conti: Conto[];
  categorie: Categoria[];
}) {
  const categoria = categorie.find((c) => c.id === m.categoria_id);
  const nomeConto = (id: string | null) => conti.find((c) => c.id === id)?.nome ?? '?';
  const trasferimento = m.tipo === 'trasferimento';
  const titolo =
    m.descrizione ?? (categoria ? nomeCompleto(categoria, categorie) : 'Trasferimento');
  const dettaglio = trasferimento
    ? `${nomeConto(m.conto_id)} → ${nomeConto(m.conto_arrivo_id)}`
    : [m.descrizione && categoria && nomeCompleto(categoria, categorie), nomeConto(m.conto_id)]
        .filter(Boolean)
        .join(' · ');
  const importo = effetto(m);

  return (
    <li>
      <Link
        // Le voci della busta paga si cambiano solo dalla busta: la somma deve fare il netto.
        to={
          m.busta_paga_id ? `/soldi/busta?id=${m.busta_paga_id}` : `/soldi/nuovo?modifica=${m.id}`
        }
        className="flex min-h-14 items-center gap-3 px-3 py-2"
      >
        {categoria ? (
          <Bollino nomeIcona={categoria.icona} nomeColore={categoria.colore} />
        ) : (
          <span
            aria-hidden
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-bordo"
          >
            <ArrowLeftRight size={18} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate">{titolo}</span>
          <span className="block truncate text-sm text-tenue">{dettaglio}</span>
        </span>
        <span
          className={`font-semibold tabular-nums ${importo > 0 ? 'text-entrata' : importo < 0 ? 'text-uscita' : ''}`}
        >
          {importo > 0 ? '+' : ''}
          {formattaEuro(trasferimento ? m.importo_cent : importo)}
        </span>
      </Link>
    </li>
  );
}

function PannelloFiltri({
  filtri,
  onChange,
  conti,
  categorie,
  tag,
}: {
  filtri: Filtri;
  onChange: (filtri: Filtri) => void;
  conti: Conto[];
  categorie: Categoria[];
  tag: string[];
}) {
  const albero = alberoCategorie(categorie);
  const scegli = (
    etichetta: string,
    valore: string | undefined,
    opzioni: [string, string][],
    cambia: (v: string | undefined) => void,
  ) => (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-tenue">{etichetta}</span>
      <select
        value={valore ?? ''}
        onChange={(e) => cambia(e.target.value || undefined)}
        className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
      >
        <option value="">Tutti</option>
        {opzioni.map(([v, nome]) => (
          <option key={v} value={v}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-bordo p-3">
      {scegli(
        'Tipo',
        filtri.tipo,
        [
          ['uscita', 'Spese'],
          ['entrata', 'Entrate'],
          ['trasferimento', 'Trasferimenti'],
        ],
        (tipo) => onChange({ ...filtri, tipo: tipo as Filtri['tipo'] }),
      )}
      {scegli(
        'Conto',
        filtri.contoId,
        conti.map((c) => [c.id, c.nome]),
        (contoId) => onChange({ ...filtri, contoId }),
      )}
      {scegli(
        'Categoria',
        filtri.categoriaId,
        albero.flatMap(({ categoria, figlie }) => [
          [categoria.id, categoria.nome] as [string, string],
          ...figlie.map((f) => [f.id, `— ${f.nome}`] as [string, string]),
        ]),
        (categoriaId) => onChange({ ...filtri, categoriaId }),
      )}
      {scegli(
        'Tag',
        filtri.tag,
        tag.map((t) => [t, t]),
        (t) => onChange({ ...filtri, tag: t }),
      )}
      <button
        type="button"
        onClick={() => onChange({ testo: filtri.testo })}
        className="col-span-2 min-h-11 rounded-xl text-sm text-accento"
      >
        Togli i filtri
      </button>
    </div>
  );
}
