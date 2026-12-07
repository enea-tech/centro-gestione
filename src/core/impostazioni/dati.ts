import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { z } from 'zod';
import type { Json } from '@/core/database.types';
import { supabase } from '@/core/supabase';
import { leggiImpostazioni } from './schema';

/**
 * Legge e salva le impostazioni di un modulo (una riga per modulo nella tabella `impostazioni`).
 * Lo usano il nucleo e, in futuro, ogni modulo con il proprio schema Zod.
 * T deve essere salvabile in JSON (la colonna `dati` è jsonb).
 */
export function useImpostazioni<T extends NonNullable<Json>>(modulo: string, schema: z.ZodType<T>) {
  const queryClient = useQueryClient();
  const chiave = ['impostazioni', modulo];

  const lettura = useQuery({
    queryKey: chiave,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('impostazioni')
        .select('dati')
        .eq('modulo', modulo)
        .maybeSingle();
      if (error) throw error;
      return leggiImpostazioni(schema, data?.dati);
    },
  });

  const salvataggio = useMutation({
    mutationFn: async (nuove: T) => {
      const dati = schema.parse(nuove);
      const { error } = await supabase
        .from('impostazioni')
        .upsert({ modulo, dati }, { onConflict: 'user_id,modulo' });
      if (error) throw error;
      return dati;
    },
    onSuccess: (dati) => queryClient.setQueryData(chiave, dati),
  });

  return { lettura, salvataggio };
}
