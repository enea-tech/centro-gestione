import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import {
  eliminaBustaPaga,
  salvaBustaPaga,
  useBustePaga,
  useCategorie,
  useConti,
  useScrittura,
  useVociBusta,
  type BustaPaga,
} from '../dati';
import { contiAttivi, type Conto } from '../logic/conti';
import { riferimentoPerAccredito } from '../logic/controllo';
import { formattaEuro, importoPerCampo, leggiImporto, nomeMese, oggi } from '../logic/formati';
import { alberoCategorie, type Categoria, type Movimento } from '../logic/movimenti';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaBusta() {
  return (
    <ConSoldiPronto>
      <Caricamento />
    </ConSoldiPronto>
  );
}

type RigaVoce = { chiave: string; categoriaId: string; importo: string; descrizione: string };

function Caricamento() {
  const [parametri] = useSearchParams();
  const id = parametri.get('id');
  const conti = useConti();
  const categorie = useCategorie();
  const buste = useBustePaga();
  const busta = buste.data?.find((b) => b.id === id);
  // Nuova busta: si parte dagli importi dell'ultima registrata (di solito il mese prima).
  const modello = busta ?? buste.data?.[0];
  const voci = useVociBusta(modello?.id);

  const letture = [conti, categorie, buste, voci];
  const fallita = letture.find((l) => l.isError);
  if (fallita)
    return (
      <Pagina titolo="Busta paga">
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      </Pagina>
    );
  if (!conti.data || !categorie.data || !buste.data || (modello && !voci.data))
    return <p className="p-6 text-tenue">Caricamento…</p>;

  return (
    <Modulo
      key={busta?.id ?? 'nuova'}
      busta={busta}
      modello={modello}
      voci={voci.data ?? []}
      mese={parametri.get('mese')}
      conti={conti.data}
      categorie={categorie.data}
    />
  );
}

function Modulo({
  busta,
  modello,
  voci,
  mese,
  conti,
  categorie,
}: {
  busta?: BustaPaga;
  modello?: BustaPaga;
  voci: Movimento[];
  mese: string | null;
  conti: Conto[];
  categorie: Categoria[];
}) {
  const navigate = useNavigate();
  const entrate = alberoCategorie(categorie.filter((c) => c.tipo === 'entrata' && !c.archiviata));
  const stipendio = categorie.find((c) => c.chiave_sistema === 'stipendio')?.id ?? '';
  const attivi = contiAttivi(conti);

  const [netto, setNetto] = useState(busta ? importoPerCampo(busta.netto_cent) : '');
  const [accredito, setAccredito] = useState(busta?.data_accredito ?? oggi());
  const [riferimento, setRiferimento] = useState(
    (
      busta?.mese_riferimento ??
      (mese && /^\d{4}-\d{2}-01$/.test(mese) ? mese : riferimentoPerAccredito(oggi()))
    ).slice(0, 7),
  );
  const [contoId, setContoId] = useState(modello?.conto_id ?? attivi[0]?.id ?? '');
  const [nota, setNota] = useState(busta?.nota ?? '');
  const [righe, setRighe] = useState<RigaVoce[]>(
    voci.length > 0
      ? voci.map((v) => ({
          chiave: v.id,
          categoriaId: v.categoria_id ?? stipendio,
          importo: importoPerCampo(v.importo_cent),
          descrizione: v.descrizione ?? '',
        }))
      : [{ chiave: 'prima', categoriaId: stipendio, importo: '', descrizione: '' }],
  );
  const [errore, setErrore] = useState<string | null>(null);
  const salvataggio = useScrittura(salvaBustaPaga);
  const eliminazione = useScrittura(eliminaBustaPaga);

  const nettoCent = leggiImporto(netto);
  const sommaCent = righe.reduce((s, r) => s + (leggiImporto(r.importo) ?? 0), 0);
  const cambia = (chiave: string, campi: Partial<RigaVoce>) =>
    setRighe(righe.map((r) => (r.chiave === chiave ? { ...r, ...campi } : r)));

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    setErrore(null);
    if (nettoCent === null) return setErrore('Scrivi il netto della busta, per esempio 1.450,00.');
    // Le voci senza importo (es. niente straordinari questo mese) non si salvano.
    const piene = righe.filter((r) => r.importo.trim());
    if (piene.some((r) => leggiImporto(r.importo) === null || !r.categoriaId))
      return setErrore('Ogni voce ha bisogno di una categoria e di un importo valido.');
    if (sommaCent !== nettoCent)
      return setErrore(
        `La somma delle voci (${formattaEuro(sommaCent)}) deve fare il netto (${formattaEuro(nettoCent)}).`,
      );
    if (!contoId) return setErrore('Scegli il conto su cui arriva lo stipendio.');
    try {
      await salvataggio.mutateAsync({
        id: busta?.id,
        meseRiferimento: `${riferimento}-01`,
        dataAccredito: accredito,
        contoId,
        nettoCent,
        nota: nota.trim().slice(0, 1000),
        voci: piene.map((r) => ({
          categoria_id: r.categoriaId,
          importo_cent: leggiImporto(r.importo) as number,
          descrizione: r.descrizione.trim().slice(0, 200) || null,
        })),
      });
      navigate('/soldi/buste');
    } catch (e) {
      const codice = e && typeof e === 'object' && 'code' in e ? e.code : null;
      setErrore(
        codice === '23505' ? `C'è già una busta per ${nomeMese(riferimento)}.` : messaggioErrore(e),
      );
    }
  }

  async function elimina() {
    if (!busta || !window.confirm('Eliminare la busta paga e tutte le sue voci?')) return;
    try {
      await eliminazione.mutateAsync(busta.id);
      navigate('/soldi/buste');
    } catch (e) {
      setErrore(messaggioErrore(e));
    }
  }

  return (
    <Pagina titolo={busta ? 'Busta paga' : 'Nuova busta paga'}>
      <form onSubmit={salva} className="flex flex-col gap-4" noValidate>
        <Campo
          etichetta="Netto in busta (€)"
          inputMode="decimal"
          placeholder="0,00"
          value={netto}
          onChange={(e) => setNetto(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Campo
            etichetta="Stipendio di"
            type="month"
            value={riferimento}
            onChange={(e) => e.target.value && setRiferimento(e.target.value)}
          />
          <Campo
            etichetta="Arrivato il"
            type="date"
            value={accredito}
            onChange={(e) => {
              if (!e.target.value) return;
              setAccredito(e.target.value);
              if (!busta) setRiferimento(riferimentoPerAccredito(e.target.value).slice(0, 7));
            }}
          />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-tenue">Sul conto</span>
          <select
            value={contoId}
            onChange={(e) => setContoId(e.target.value)}
            className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
          >
            {attivi.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-3 rounded-2xl border border-bordo p-3">
          <legend className="px-1 text-sm font-medium text-tenue">Voci</legend>
          {righe.map((r, i) => (
            <div
              key={r.chiave}
              className="flex flex-col gap-2 border-b border-bordo pb-3 last:border-0"
            >
              <div className="flex gap-2">
                <label className="flex flex-1 flex-col gap-1">
                  <span className="sr-only">Categoria della voce {i + 1}</span>
                  <select
                    value={r.categoriaId}
                    onChange={(e) => cambia(r.chiave, { categoriaId: e.target.value })}
                    className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
                  >
                    {entrate.flatMap(({ categoria, figlie }) => [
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
                <label className="w-28">
                  <span className="sr-only">Importo della voce {i + 1}</span>
                  <input
                    inputMode="decimal"
                    placeholder="0,00"
                    value={r.importo}
                    onChange={(e) => cambia(r.chiave, { importo: e.target.value })}
                    className="min-h-11 w-full rounded-xl border border-bordo bg-superficie px-3 text-right tabular-nums"
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Togli la voce ${i + 1}`}
                  disabled={righe.length === 1}
                  onClick={() => setRighe(righe.filter((x) => x.chiave !== r.chiave))}
                  className="flex size-11 items-center justify-center rounded-xl text-tenue disabled:opacity-30"
                >
                  <X aria-hidden size={18} />
                </button>
              </div>
              <input
                aria-label={`Descrizione della voce ${i + 1} (facoltativa)`}
                placeholder="Descrizione (facoltativa)"
                maxLength={200}
                value={r.descrizione}
                onChange={(e) => cambia(r.chiave, { descrizione: e.target.value })}
                className="min-h-11 rounded-xl border border-bordo bg-superficie px-3 text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setRighe([
                ...righe,
                {
                  chiave: crypto.randomUUID(),
                  categoriaId: stipendio,
                  importo: '',
                  descrizione: '',
                },
              ])
            }
            className="flex min-h-11 items-center justify-center gap-2 text-sm text-accento"
          >
            <Plus aria-hidden size={18} /> Aggiungi voce
          </button>
          <p
            aria-live="polite"
            className={`text-sm tabular-nums ${nettoCent !== null && sommaCent !== nettoCent ? 'text-uscita' : 'text-tenue'}`}
          >
            Somma delle voci: {formattaEuro(sommaCent)}
            {nettoCent !== null &&
              sommaCent !== nettoCent &&
              ` · differenza ${formattaEuro(nettoCent - sommaCent)}`}
          </p>
        </fieldset>

        <Campo
          etichetta="Nota (facoltativa)"
          maxLength={1000}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />

        {errore && (
          <p role="alert" className="text-sm text-uscita">
            {errore}
          </p>
        )}
        <Pulsante type="submit" disabled={salvataggio.isPending}>
          {salvataggio.isPending ? 'Salvo…' : 'Salva la busta'}
        </Pulsante>
        {busta && (
          <Pulsante variante="pericolo" disabled={eliminazione.isPending} onClick={elimina}>
            Elimina la busta
          </Pulsante>
        )}
      </form>
    </Pagina>
  );
}
