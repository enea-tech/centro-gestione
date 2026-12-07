import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL;
const chiave = import.meta.env.VITE_SUPABASE_KEY;

/** false se mancano URL o chiave pubblica: l'app mostra un messaggio invece di una pagina bianca. */
export const configurazioneOk = Boolean(url && chiave);

// Qui va SOLO la chiave pubblica (publishable/anon): la sicurezza dei dati la fa la RLS nel database.
export const supabase = createClient<Database>(url ?? 'http://localhost', chiave ?? 'mancante', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
