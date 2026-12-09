import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { messaggioErrore } from '@/core/errori/messaggi';
import { Campo } from '@/ui/Campo';
import { Pagina } from '@/ui/Pagina';
import { Pulsante } from '@/ui/Pulsante';
import { SchermataVuota } from '@/ui/SchermataVuota';
import {
  salvaObiettivo,
  useConti,
  useObiettivi,
  useSaldi,
  useScrittura,
  type Obiettivo,
} from '../dati';
import { contiAttivi, saldiPerConto, type Conto } from '../logic/conti';
import { quotaRisparmio } from '../logic/controllo';
import { formattaData, formattaEuro, importoPerCampo, leggiImporto, oggi } from '../logic/formati';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

export default function PaginaObiettivi() {
  return (
    <ConSoldiPronto>
      <Obiettivi />
    </ConSoldiPronto>
  );
}

function Obiettivi() {
  const obiettivi = useObiettivi();
  const conti = useConti();
  const saldi = useSaldi();
  const [aperto, setAperto] = useState<string | null>(null);

  const letture = [obiettivi, conti, saldi];
  const fallita = letture.find((l) => l.isError);
  if (fallita)
    return (
      <Pagina titolo="Obiettivi">
        <Errore errore={fallita.error} riprova={() => letture.forEach((l) => l.refetch())} />
      </Pagina>
    );
  if (!obiettivi.data || !conti.data || !saldi.data)
    return <p className="p-6 text-tenue">Caricamento…</p>;

  const perConto = saldiPerConto(saldi.data);
  const attivi = obiettivi.data.filter((o) => !o.archiviato);
  const archiviati = obiettivi.data.filter((o) => o.archiviato);
  const dataOggi = oggi();

  const scheda = (o: Obiettivo) => {
    const conto = conti.data.find((c) => c.id === o.conto_id);
    // Quanto è messo da parte = saldo del conto collegato (decisione di Enea).
    const messiCent = Math.max(0, perConto.get(o.conto_id)?.attuale ?? 0);
    const mancanteCent = Math.max(0, o.obiettivo_cent - messiCent);
    const percentuale = Math.min(100, Math.floor((messiCent * 100) / o.obiettivo_cent));
    const quota = o.scadenza ? quotaRisparmio(mancanteCent, dataOggi, o.scadenza) : null;
    return (
      <li key={o.id} className="rounded-2xl border border-bordo bg-superficie">
        <button
          type="button"
          aria-expanded={aperto === o.id}
          onClick={() => setAperto(aperto === o.id ? null : o.id)}
          className="flex w-full flex-col gap-2 p-4 text-left"
        >
          <span className="flex justify-between gap-2">
            <span className="font-semibold">{o.nome}</span>
            <span className="tabular-nums">
              {formattaEuro(messiCent)}{' '}
              <span className="text-tenue">di {formattaEuro(o.obiettivo_cent)}</span>
            </span>
          </span>
          <span aria-hidden className="h-2 overflow-hidden rounded-full bg-bordo">
            <span
              className="block h-full rounded-full bg-accento"
              style={{ width: `${percentuale}%` }}
            />
          </span>
          <span className="text-sm text-tenue">
            {percentuale}% su {conto?.nome ?? '?'}
            {mancanteCent === 0
              ? ' · obiettivo raggiunto!'
              : quota
                ? ` · entro il ${formattaData(o.scadenza as string)}: ${formattaEuro(quota.settimana)} a settimana o ${formattaEuro(quota.mese)} al mese`
                : ` · mancano ${formattaEuro(mancanteCent)}`}
          </span>
        </button>
        {mancanteCent > 0 && !o.archiviato && (
          <Link
            to={`/soldi/nuovo?a=${o.conto_id}`}
            className="mx-4 mb-4 flex min-h-11 items-center justify-center rounded-xl border border-bordo text-sm font-medium"
          >
            Metti da parte (trasferimento verso {conto?.nome ?? 'il conto'})
          </Link>
        )}
        {aperto === o.id && (
          <ModuloObiettivo obiettivo={o} conti={conti.data} onFine={() => setAperto(null)} />
        )}
      </li>
    );
  };

  return (
    <Pagina titolo="Obiettivi">
      {attivi.length === 0 ? (
        <SchermataVuota titolo="Nessun obiettivo di risparmio">
          Collega un obiettivo a un conto (per esempio “Risparmi”): quello che c’è sul conto è
          quello che hai messo da parte.
        </SchermataVuota>
      ) : (
        <ul className="flex flex-col gap-3">{attivi.map(scheda)}</ul>
      )}

      {aperto === 'nuovo' ? (
        <div className="mt-4 rounded-2xl border border-bordo bg-superficie">
          <ModuloObiettivo conti={conti.data} onFine={() => setAperto(null)} />
        </div>
      ) : (
        <Pulsante
          variante="secondario"
          className="mt-4 flex w-full items-center justify-center gap-2"
          onClick={() => setAperto('nuovo')}
        >
          <Plus aria-hidden size={18} /> Nuovo obiettivo
        </Pulsante>
      )}

      {archiviati.length > 0 && (
        <details className="mt-6">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-tenue">
            Archiviati ({archiviati.length})
          </summary>
          <ul className="flex flex-col gap-3">{archiviati.map(scheda)}</ul>
        </details>
      )}
    </Pagina>
  );
}

function ModuloObiettivo({
  obiettivo: o,
  conti,
  onFine,
}: {
  obiettivo?: Obiettivo;
  conti: Conto[];
  onFine: () => void;
}) {
  const attivi = contiAttivi(conti);
  const [nome, setNome] = useState(o?.nome ?? '');
  const [cifra, setCifra] = useState(o ? importoPerCampo(o.obiettivo_cent) : '');
  const [scadenza, setScadenza] = useState(o?.scadenza ?? '');
  const [contoId, setContoId] = useState(
    o?.conto_id ?? attivi.find((c) => c.tipo === 'risparmi')?.id ?? attivi[0]?.id ?? '',
  );
  const [errore, setErrore] = useState<string | null>(null);
  const salvataggio = useScrittura(salvaObiettivo);

  async function salva(dati: { archiviato?: boolean }, evento?: FormEvent) {
    evento?.preventDefault();
    const cent = leggiImporto(cifra);
    if (!nome.trim()) return setErrore('Scrivi il nome, per esempio "Moto".');
    if (cent === null) return setErrore('Cifra non valida, per esempio 3.000.');
    try {
      await salvataggio.mutateAsync({
        id: o?.id,
        dati: {
          nome: nome.trim().slice(0, 60),
          obiettivo_cent: cent,
          scadenza: scadenza || null,
          conto_id: contoId,
          archiviato: dati.archiviato ?? o?.archiviato ?? false,
        },
      });
      onFine();
    } catch (e) {
      const codice = e && typeof e === 'object' && 'code' in e ? e.code : null;
      setErrore(
        codice === '23505'
          ? 'Questo conto ha già un obiettivo attivo: scegline un altro.'
          : messaggioErrore(e),
      );
    }
  }

  return (
    <form
      onSubmit={(e) => void salva({}, e)}
      className="flex flex-col gap-4 border-t border-bordo p-4"
      noValidate
    >
      <Campo
        etichetta="Nome"
        maxLength={60}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Campo
          etichetta="Cifra da raggiungere (€)"
          inputMode="decimal"
          placeholder="0,00"
          value={cifra}
          onChange={(e) => setCifra(e.target.value)}
        />
        <Campo
          etichetta="Entro il (facoltativo)"
          type="date"
          value={scadenza}
          onChange={(e) => setScadenza(e.target.value)}
        />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-tenue">Conto dei risparmi</span>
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
      <p className="-mt-2 text-xs text-tenue">
        Conviene un conto solo per i risparmi: crealo in Conti (tipo “Risparmi”).
      </p>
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
      {o && (
        <Pulsante
          variante="pericolo"
          disabled={salvataggio.isPending}
          onClick={() => void salva({ archiviato: !o.archiviato })}
        >
          {o.archiviato ? 'Riattiva l’obiettivo' : 'Archivia l’obiettivo'}
        </Pulsante>
      )}
    </form>
  );
}
