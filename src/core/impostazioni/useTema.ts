import { useEffect } from 'react';
import type { Tema } from './schema';

/** Applica il tema: con "sistema" segue il chiaro/scuro dell'iPhone, anche quando cambia. */
export function useTema(tema: Tema) {
  useEffect(() => {
    const scuroDiSistema = window.matchMedia('(prefers-color-scheme: dark)');
    const applica = () => {
      const scuro = tema === 'scuro' || (tema === 'sistema' && scuroDiSistema.matches);
      document.documentElement.classList.toggle('dark', scuro);
    };
    applica();
    scuroDiSistema.addEventListener('change', applica);
    return () => scuroDiSistema.removeEventListener('change', applica);
  }, [tema]);
}
