import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Pagina } from '@/ui/Pagina';
import { SchermataVuota } from '@/ui/SchermataVuota';
import { useBustePaga } from '../dati';
import { mediaUltime } from '../logic/controllo';
import { formattaData, formattaEuro, nomeMese } from '../logic/formati';
import { ConSoldiPronto, Errore } from './PrimoAvvio';

const MESI_CORTI = [
  'gen',
  'feb',
  'mar',
  'apr',
  'mag',
  'giu',
  'lug',
  'ago',
  'set',
  'ott',
  'nov',
  'dic',
];

export default function PaginaBuste() {
  return (
    <ConSoldiPronto>
      <Buste />
    </ConSoldiPronto>
  );
}

function Buste() {
  const buste = useBustePaga();

  if (buste.isError)
    return (
      <Pagina titolo="Buste paga">
        <Errore errore={buste.error} riprova={() => buste.refetch()} />
      </Pagina>
    );
  if (!buste.data) return <p className="p-6 text-tenue">Caricamento…</p>;

  const media6 = mediaUltime(buste.data, 6);
  const media12 = mediaUltime(buste.data, 12);
  // Ultimi 12 mesi registrati, dal più vecchio (il grafico si legge da sinistra a destra).
  const grafico = buste.data
    .slice(0, 12)
    .reverse()
    .map((b) => ({
      mese: MESI_CORTI[Number(b.mese_riferimento.slice(5, 7)) - 1],
      euro: b.netto_cent / 100,
    }));

  return (
    <Pagina titolo="Buste paga">
      <Link
        to="/soldi/busta"
        className="mb-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accento px-4 font-medium text-white dark:text-sfondo"
      >
        <Plus aria-hidden size={18} /> Nuova busta
      </Link>

      {buste.data.length === 0 ? (
        <SchermataVuota titolo="Nessuna busta paga">
          Quando arriva lo stipendio, registra la busta con le sue voci: base, straordinari,
          rimborsi…
        </SchermataVuota>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2 text-center text-sm">
            <div className="rounded-xl bg-superficie p-2">
              <div className="text-tenue">Media 6 mesi</div>
              <div className="font-semibold tabular-nums">{formattaEuro(media6 ?? 0)}</div>
            </div>
            <div className="rounded-xl bg-superficie p-2">
              <div className="text-tenue">Media 12 mesi</div>
              <div className="font-semibold tabular-nums">{formattaEuro(media12 ?? 0)}</div>
            </div>
          </div>

          {grafico.length > 1 && (
            <figure className="mb-4 rounded-2xl border border-bordo bg-superficie p-3">
              <figcaption className="mb-2 text-sm text-tenue">
                Netto mese per mese (la linea è la media di 6 mesi)
              </figcaption>
              {/* Il grafico è solo un aiuto visivo: gli stessi numeri sono nell'elenco qui sotto. */}
              <div aria-hidden className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={grafico} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
                    <XAxis
                      dataKey="mese"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--tenue)', fontSize: 12 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      tick={{ fill: 'var(--tenue)', fontSize: 12 }}
                    />
                    <Bar dataKey="euro" fill="var(--accento)" radius={[4, 4, 0, 0]} />
                    {media6 !== null && (
                      <ReferenceLine y={media6 / 100} stroke="var(--testo)" strokeDasharray="4 4" />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </figure>
          )}

          <ul className="divide-y divide-bordo overflow-hidden rounded-2xl border border-bordo bg-superficie">
            {buste.data.map((b) => (
              <li key={b.id}>
                <Link
                  to={`/soldi/busta?id=${b.id}`}
                  className="flex min-h-14 items-center gap-3 px-3 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block capitalize">
                      {nomeMese(b.mese_riferimento.slice(0, 7))}
                    </span>
                    <span className="block text-sm text-tenue">
                      arrivata {formattaData(b.data_accredito)}
                    </span>
                  </span>
                  <span className="font-semibold text-entrata tabular-nums">
                    {formattaEuro(b.netto_cent)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Pagina>
  );
}
