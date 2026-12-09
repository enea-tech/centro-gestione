import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Repeat, Star, Trash2 } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import {
  eliminaMovimento,
  salvaMovimento,
  salvaPreferito,
  useCategorie,
  useConti,
  useMovimento,
  usePreferiti,
  useRecenti,
  useScrittura,
  type Preferito,
} from '../dati';
import { contiAttivi, type Conto } from '../logic/conti';
import { aggiungiGiorni, formattaEuro, importoPerCampo, oggi } from '../logic/formati';
import { leggiModulo, schemaCampi, type CampiModulo } from '../logic/modulo';
import {
  categoriePerUso,
  nomeCompleto,
  proposta,
  ultimoDaRipetere,
  type Categoria,
  type Movimento,
  type TipoMovimento,
} from '../logic/movimenti';
import { Avviso } from '../ui/Avviso';
import { mostraAvviso } from '../ui/avvisi';
import { annullaEliminazione, eliminaDopo } from '../ui/eliminazioni';
import { Bollino } from '../ui/Bollino';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

const CHIAVE_BOZZA = 'soldi-bozza';
const TIPI: { valore: TipoMovimento; etichetta: string }[] = [
  { valore: 'uscita', etichetta: 'Spesa' },
  { valore: 'entrata', etichetta: 'Entrata' },
  { valore: 'trasferimento', etichetta: 'Trasferimento' },
];

export default function PaginaNuovo() {
  return (
    <ConSoldiPronto>
      <Caricamento />
    </ConSoldiPronto>
  );
}

type Dati = { conti: Conto[]; categorie: Categoria[]; recenti: Movimento[] };

function Caricamento() {
  const [parametri] = useSearchParams();
  const idModifica = parametri.get('modifica');
  const idSorgente = idModifica ?? parametri.get('copia');
  const conti = useConti();
  const categorie = useCategorie();
  const recenti = useRecenti();
  const preferiti = usePreferiti();
  const sorgente = useMovimento(idSorgente);

  const letture = [conti, categorie, recenti, preferiti, sorgente];
  const fallita = letture.find((l) => l.isError);
  if (fallita)
    return (
      <Pagina titolo="Movimento">
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      </Pagina>
    );
  if (!conti.data || !categorie.data || !recenti.data || !preferiti.data || sorgente.isLoading)
    return <p className="p-6 text-tenue">Caricamento…</p>;

  const dati: Dati = { conti: conti.data, categorie: categorie.data, recenti: recenti.data };
  const tipoRichiesto = schemaCampi.shape.tipo.safeParse(parametri.get('tipo')).data;

  let iniziali: CampiModulo;
  if (sorgente.data) {
    const { movimento, figli } = sorgente.data;
    iniziali = daMovimento(movimento, figli[0]);
    if (!idModifica) iniziali = { ...iniziali, data: oggi(), ora: '' };
  } else {
    iniziali = leggiBozza() ?? predefiniti(tipoRichiesto ?? 'uscita', dati);
  }
  // ?a=<conto>: versamento verso un conto (es. dagli Obiettivi)
  const arrivo = parametri.get('a');
  const attivi = contiAttivi(dati.conti);
  if (!sorgente.data && arrivo && attivi.some((c) => c.id === arrivo)) {
    const base = predefiniti('trasferimento', dati);
    iniziali = {
      ...base,
      contoArrivoId: arrivo,
      contoId:
        base.contoId === arrivo ? (attivi.find((c) => c.id !== arrivo)?.id ?? '') : base.contoId,
    };
  }

  return (
    <Modulo
      key={idSorgente ?? 'nuovo'}
      idModifica={sorgente.data && idModifica ? idModifica : undefined}
      iniziali={iniziali}
      dati={dati}
      preferiti={preferiti.data}
    />
  );
}

/** Conto e categoria proposti dalle abitudini; senza storico, il primo conto e la prima categoria. */
function predefiniti(tipo: TipoMovimento, { conti, categorie, recenti }: Dati): CampiModulo {
  const p = proposta(recenti, tipo);
  const attivi = contiAttivi(conti);
  const esiste = (id?: string) => (id && attivi.some((c) => c.id === id) ? id : undefined);
  const contoId = esiste(p.contoId) ?? attivi[0]?.id ?? '';
  const arrivo = esiste(p.contoArrivoId);
  const scelte = categoriePerUso(categorie, recenti, tipo);
  return {
    tipo,
    importo: '',
    contoId,
    contoArrivoId:
      arrivo && arrivo !== contoId ? arrivo : (attivi.find((c) => c.id !== contoId)?.id ?? ''),
    categoriaId: scelte.find((c) => c.id === p.categoriaId)?.id ?? scelte[0]?.id ?? '',
    data: oggi(),
    ora: '',
    descrizione: '',
    controparte: '',
    tag: '',
    nota: '',
    commissione: '',
  };
}

function daMovimento(m: Movimento, commissione?: Movimento): CampiModulo {
  return {
    tipo: schemaCampi.shape.tipo.parse(m.tipo),
    importo: importoPerCampo(m.importo_cent),
    contoId: m.conto_id,
    contoArrivoId: m.conto_arrivo_id ?? '',
    categoriaId: m.categoria_id ?? '',
    data: m.data,
    ora: m.ora?.slice(0, 5) ?? '',
    descrizione: m.descrizione ?? '',
    controparte: m.controparte ?? '',
    tag: m.tag.join(', '),
    nota: m.nota ?? '',
    commissione: commissione ? importoPerCampo(commissione.importo_cent) : '',
  };
}

function leggiBozza(): CampiModulo | null {
  try {
    return schemaCampi.parse(JSON.parse(localStorage.getItem(CHIAVE_BOZZA) ?? 'null'));
  } catch {
    return null;
  }
}

function Modulo({
  idModifica,
  iniziali,
  dati,
  preferiti,
}: {
  idModifica?: string;
  iniziali: CampiModulo;
  dati: Dati;
  preferiti: Preferito[];
}) {
  const navigate = useNavigate();
  const [campi, setCampi] = useState(iniziali);
  const [errore, setErrore] = useState<string | null>(null);
  const [tutteLeCategorie, setTutteLeCategorie] = useState(false);
  const [nomePreferito, setNomePreferito] = useState<string | null>(null);
  const campoImporto = useRef<HTMLInputElement>(null);
  const salvataggio = useScrittura(salvaMovimento);
  const eliminazione = useScrittura(eliminaMovimento);
  const nuovoPreferito = useScrittura(salvaPreferito);

  const { conti, categorie, recenti } = dati;
  const attivi = contiAttivi(conti);
  const trasferimento = campi.tipo === 'trasferimento';
  const scelte = categoriePerUso(categorie, recenti, campi.tipo);
  const visibili = tutteLeCategorie ? scelte : scelte.slice(0, 8);
  // La categoria scelta resta visibile anche se non è tra le prime 8.
  const scelta = scelte.find((c) => c.id === campi.categoriaId);
  if (scelta && !visibili.includes(scelta)) visibili.push(scelta);
  const ultimo = idModifica ? undefined : ultimoDaRipetere(recenti);
  const idCommissioni = categorie.find((c) => c.chiave_sistema === 'commissioni')?.id;

  // Il "+" ha già aperto la tastiera su un campo nascosto: qui il focus passa all'importo.
  useEffect(() => campoImporto.current?.focus(), []);

  // Bozza: se manca la rete o si chiude l'app, il modulo resta compilato.
  useEffect(() => {
    if (idModifica) return;
    if (campi.importo || campi.descrizione)
      localStorage.setItem(CHIAVE_BOZZA, JSON.stringify(campi));
    else localStorage.removeItem(CHIAVE_BOZZA);
  }, [campi, idModifica]);

  function cambia(nuovi: Partial<CampiModulo>) {
    setErrore(null);
    setCampi((prima) => ({ ...prima, ...nuovi }));
  }

  function cambiaTipo(tipo: TipoMovimento) {
    const proposti = predefiniti(tipo, dati);
    cambia({
      tipo,
      contoId: proposti.contoId,
      contoArrivoId: proposti.contoArrivoId,
      categoriaId: proposti.categoriaId,
    });
  }

  function usa(
    modello: Pick<
      Movimento,
      'tipo' | 'conto_id' | 'conto_arrivo_id' | 'categoria_id' | 'descrizione'
    > & { importo_cent: number | null },
  ) {
    cambia({
      tipo: schemaCampi.shape.tipo.parse(modello.tipo),
      importo: modello.importo_cent ? importoPerCampo(modello.importo_cent) : '',
      contoId: modello.conto_id,
      contoArrivoId: modello.conto_arrivo_id ?? '',
      categoriaId: modello.categoria_id ?? '',
      descrizione: modello.descrizione ?? '',
    });
    campoImporto.current?.focus();
  }

  async function salva(evento: FormEvent) {
    evento.preventDefault();
    const esito = leggiModulo(campi);
    if (!esito.ok) return setErrore(esito.errore);
    const { dati: movimento, commissioneCent } = esito.valore;
    if (commissioneCent && !idCommissioni)
      return setErrore('Manca la categoria Commissioni: controlla in Altro → Categorie.');
    try {
      await salvataggio.mutateAsync({
        id: idModifica,
        dati: movimento,
        commissione:
          commissioneCent && idCommissioni
            ? { importoCent: commissioneCent, categoriaId: idCommissioni }
            : undefined,
      });
      if (nomePreferito?.trim())
        await nuovoPreferito.mutateAsync({
          nome: nomePreferito.trim().slice(0, 40),
          tipo: movimento.tipo,
          importo_cent: movimento.importo_cent,
          conto_id: movimento.conto_id,
          conto_arrivo_id: movimento.conto_arrivo_id,
          categoria_id: movimento.categoria_id,
          descrizione: movimento.descrizione,
        });
    } catch {
      return; // il messaggio lo mostra la mutazione; la bozza resta salvata
    }
    localStorage.removeItem(CHIAVE_BOZZA);
    mostraAvviso(
      idModifica ? 'Movimento aggiornato' : `Salvato: ${formattaEuro(movimento.importo_cent)}`,
    );
    navigate('/soldi/movimenti', { replace: true });
  }

  function elimina() {
    if (!idModifica || !window.confirm('Eliminare questo movimento?')) return;
    const id = idModifica;
    eliminaDopo(id, () => eliminazione.mutateAsync(id));
    mostraAvviso('Movimento eliminato', {
      etichetta: 'Annulla',
      esegui: () => annullaEliminazione(id),
    });
    navigate('/soldi/movimenti', { replace: true });
  }

  const erroreServer = salvataggio.error ?? nuovoPreferito.error ?? eliminazione.error;
  const inCorso = salvataggio.isPending || nuovoPreferito.isPending || eliminazione.isPending;
  const titolo = idModifica
    ? 'Modifica'
    : campi.tipo === 'uscita'
      ? 'Nuova spesa'
      : campi.tipo === 'entrata'
        ? 'Nuova entrata'
        : 'Nuovo trasferimento';

  return (
    <Pagina titolo={titolo}>
      <form onSubmit={salva} className="flex flex-col gap-5" noValidate>
        <fieldset className="grid grid-cols-3 gap-1 rounded-xl bg-bordo/50 p-1">
          <legend className="sr-only">Tipo di movimento</legend>
          {TIPI.map((t) => (
            <button
              key={t.valore}
              type="button"
              aria-pressed={campi.tipo === t.valore}
              onClick={() => cambiaTipo(t.valore)}
              className={`min-h-11 rounded-lg text-sm font-medium ${campi.tipo === t.valore ? 'bg-superficie font-semibold shadow-sm ring-1 ring-bordo' : 'text-tenue'}`}
            >
              {t.etichetta}
            </button>
          ))}
        </fieldset>

        {!idModifica && (ultimo || preferiti.length > 0) && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {ultimo && (
              <Pillola onClick={() => usa(ultimo)}>
                <Repeat aria-hidden size={16} />
                Ripeti l&apos;ultima ({formattaEuro(ultimo.importo_cent)})
              </Pillola>
            )}
            {preferiti.map((p) => (
              <Pillola key={p.id} onClick={() => usa(p)}>
                <Star aria-hidden size={16} />
                {p.nome}
              </Pillola>
            ))}
          </div>
        )}

        <div className="flex items-end gap-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-medium text-tenue">Importo (€)</span>
            <input
              ref={campoImporto}
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              placeholder="0,00"
              value={campi.importo}
              onChange={(e) => cambia({ importo: e.target.value })}
              className={`min-h-14 w-full rounded-xl border border-bordo bg-superficie px-3 text-3xl font-semibold tabular-nums outline-none focus:border-accento ${campi.tipo === 'entrata' ? 'text-entrata' : campi.tipo === 'uscita' ? 'text-uscita' : ''}`}
            />
          </label>
          <Pulsante type="submit" disabled={inCorso} className="min-h-14 px-6 text-lg">
            {inCorso ? 'Salvo…' : 'Salva'}
          </Pulsante>
        </div>

        {(errore ?? erroreServer) && (
          <p role="alert" className="-mt-2 text-sm text-uscita">
            {errore ?? messaggioErrore(erroreServer)}
          </p>
        )}

        {trasferimento ? (
          <>
            <SceltaConto
              titolo="Da"
              conti={attivi}
              valore={campi.contoId}
              onChange={(contoId) =>
                // Se scegli il conto che era di arrivo, i due si scambiano.
                cambia({
                  contoId,
                  contoArrivoId:
                    contoId === campi.contoArrivoId ? campi.contoId : campi.contoArrivoId,
                })
              }
            />
            <SceltaConto
              titolo="A"
              conti={attivi.filter((c) => c.id !== campi.contoId)}
              valore={campi.contoArrivoId}
              onChange={(contoArrivoId) => cambia({ contoArrivoId })}
            />
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium text-tenue">
                Commissione (€), facoltativa: es. prelievo
              </span>
              <input
                inputMode="decimal"
                placeholder="0,00"
                value={campi.commissione}
                onChange={(e) => cambia({ commissione: e.target.value })}
                className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
              />
            </label>
          </>
        ) : (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-tenue">Categoria</legend>
              <div className="flex flex-wrap gap-2">
                {visibili.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={campi.categoriaId === c.id}
                    onClick={() => cambia({ categoriaId: c.id })}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border py-1 pr-3 pl-1 text-sm ${campi.categoriaId === c.id ? 'border-accento bg-accento/10 font-semibold' : 'border-bordo bg-superficie'}`}
                  >
                    <Bollino nomeIcona={c.icona} nomeColore={c.colore} />
                    {nomeCompleto(c, categorie)}
                  </button>
                ))}
                {scelte.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setTutteLeCategorie(!tutteLeCategorie)}
                    className="min-h-11 rounded-xl px-3 text-sm text-accento"
                  >
                    {tutteLeCategorie ? 'Meno' : `Altre ${scelte.length - 8}…`}
                  </button>
                )}
              </div>
            </fieldset>
            <SceltaConto
              titolo="Conto"
              conti={attivi}
              valore={campi.contoId}
              onChange={(contoId) => cambia({ contoId })}
            />
          </>
        )}

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-tenue">Descrizione</span>
          <input
            maxLength={200}
            value={campi.descrizione}
            onChange={(e) => cambia({ descrizione: e.target.value })}
            className="min-h-11 rounded-xl border border-bordo bg-superficie px-3"
          />
        </label>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-sm font-medium text-tenue">Data</legend>
          {[
            { etichetta: 'Oggi', data: oggi() },
            { etichetta: 'Ieri', data: aggiungiGiorni(oggi(), -1) },
          ].map((g) => (
            <Pillola
              key={g.etichetta}
              attiva={campi.data === g.data}
              onClick={() => cambia({ data: g.data })}
            >
              {g.etichetta}
            </Pillola>
          ))}
          <input
            type="date"
            aria-label="Altra data"
            value={campi.data}
            onChange={(e) => cambia({ data: e.target.value })}
            className="min-h-11 flex-1 rounded-xl border border-bordo bg-superficie px-3"
          />
        </fieldset>

        <details className="rounded-xl border border-bordo bg-superficie px-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
            Altri dettagli (ora, negozio o persona, tag, nota)
          </summary>
          <div className="flex flex-col gap-3 pb-3">
            <Campo
              etichetta="Ora"
              type="time"
              value={campi.ora}
              onChange={(e) => cambia({ ora: e.target.value })}
            />
            <Campo
              etichetta="Negozio o persona"
              maxLength={100}
              value={campi.controparte}
              onChange={(e) => cambia({ controparte: e.target.value })}
            />
            <Campo
              etichetta="Tag (separati da virgola)"
              value={campi.tag}
              onChange={(e) => cambia({ tag: e.target.value })}
            />
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium text-tenue">Nota</span>
              <textarea
                maxLength={1000}
                rows={3}
                value={campi.nota}
                onChange={(e) => cambia({ nota: e.target.value })}
                className="rounded-xl border border-bordo bg-sfondo p-3"
              />
            </label>
          </div>
        </details>

        {!idModifica && (
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-5"
                checked={nomePreferito !== null}
                onChange={(e) =>
                  setNomePreferito(
                    e.target.checked
                      ? campi.descrizione ||
                          categorie.find((c) => c.id === campi.categoriaId)?.nome ||
                          'Preferito'
                      : null,
                  )
                }
              />
              Aggiungi anche ai preferiti
            </label>
            {nomePreferito !== null && (
              <Campo
                etichetta="Nome del preferito"
                maxLength={40}
                value={nomePreferito}
                onChange={(e) => setNomePreferito(e.target.value)}
              />
            )}
          </div>
        )}

        {idModifica && (
          <div className="grid grid-cols-2 gap-3">
            <Pulsante
              variante="secondario"
              className="flex items-center justify-center gap-2"
              onClick={() => navigate(`/soldi/nuovo?copia=${idModifica}`)}
            >
              <Copy aria-hidden size={18} /> Duplica
            </Pulsante>
            <Pulsante
              variante="pericolo"
              className="flex items-center justify-center gap-2"
              disabled={inCorso}
              onClick={elimina}
            >
              <Trash2 aria-hidden size={18} /> Elimina
            </Pulsante>
          </div>
        )}
      </form>
      <Avviso />
    </Pagina>
  );
}

function Pillola({
  attiva = false,
  onClick,
  children,
}: {
  attiva?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={attiva}
      onClick={onClick}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap ${attiva ? 'border-accento bg-accento/10 font-semibold' : 'border-bordo bg-superficie'}`}
    >
      {children}
    </button>
  );
}

function SceltaConto({
  titolo,
  conti,
  valore,
  onChange,
}: {
  titolo: string;
  conti: Conto[];
  valore: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-tenue">{titolo}</legend>
      <div className="flex flex-wrap gap-2">
        {conti.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={valore === c.id}
            onClick={() => onChange(c.id)}
            className={`flex min-h-11 items-center gap-2 rounded-xl border py-1 pr-3 pl-1 text-sm ${valore === c.id ? 'border-accento bg-accento/10 font-semibold' : 'border-bordo bg-superficie'}`}
          >
            <Bollino nomeIcona={c.icona} nomeColore={c.colore} />
            {c.nome}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
