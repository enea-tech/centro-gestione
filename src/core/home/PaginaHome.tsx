import { moduli } from '@/modules/registro';
import { Pagina } from '@/ui/Pagina';
import { SchermataVuota } from '@/ui/SchermataVuota';

const riquadri = moduli.flatMap((m) => m.riquadri ?? []);

/** Home a riquadri: ogni modulo porta i suoi. */
export function PaginaHome() {
  return (
    <Pagina titolo="Home">
      {riquadri.length === 0 ? (
        <SchermataVuota titolo="La Home è ancora vuota">
          I riquadri arriveranno con i moduli Soldi e Spostamenti.
        </SchermataVuota>
      ) : (
        <div className="grid gap-3">
          {riquadri.map(({ id, componente: Riquadro }) => (
            <Riquadro key={id} />
          ))}
        </div>
      )}
    </Pagina>
  );
}
