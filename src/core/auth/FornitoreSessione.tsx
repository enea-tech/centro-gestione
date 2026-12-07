import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/supabase';
import { ContestoSessione, type StatoSessione } from './sessione';

/** Tiene aggiornata la sessione di login. La sessione resta salvata sul telefono finché non esci. */
export function FornitoreSessione({ children }: { children: ReactNode }) {
  const [stato, setStato] = useState<StatoSessione>({ caricamento: true, sessione: null });
  const queryClient = useQueryClient();

  useEffect(() => {
    // Viene chiamata subito con la sessione salvata, poi a ogni login/logout/rinnovo.
    const { data } = supabase.auth.onAuthStateChange((evento, sessione) => {
      if (evento === 'SIGNED_OUT') queryClient.clear();
      setStato({ caricamento: false, sessione });
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <ContestoSessione.Provider value={stato}>{children}</ContestoSessione.Provider>;
}
