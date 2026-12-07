import { createContext, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';

export type StatoSessione = { caricamento: boolean; sessione: Session | null };

export const ContestoSessione = createContext<StatoSessione>({ caricamento: true, sessione: null });

export const useSessione = () => useContext(ContestoSessione);
