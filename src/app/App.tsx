import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { configurazioneOk } from '@/core/supabase';
import { useSessione } from '@/core/auth/sessione';
import { FornitoreSessione } from '@/core/auth/FornitoreSessione';
import { PaginaLogin } from '@/core/auth/PaginaLogin';
import { ConfineErrori } from '@/core/errori/ConfineErrori';
import { PaginaHome } from '@/core/home/PaginaHome';
import { PaginaAltro } from '@/core/altro/PaginaAltro';
import { PaginaAggiungi } from '@/core/aggiungi/PaginaAggiungi';
import { PaginaImpostazioni } from '@/core/impostazioni/PaginaImpostazioni';
import { useImpostazioni } from '@/core/impostazioni/dati';
import { schemaImpostazioniCore } from '@/core/impostazioni/schema';
import { useTema } from '@/core/impostazioni/useTema';
import { Struttura } from '@/core/layout/Struttura';
import { moduli } from '@/modules/registro';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export function App() {
  if (!configurazioneOk) {
    return (
      <main role="alert" className="mx-auto max-w-md p-6">
        <h1 className="mb-2 text-xl font-semibold">Configurazione mancante</h1>
        <p className="text-tenue">
          Mancano l'indirizzo e la chiave pubblica di Supabase (VITE_SUPABASE_URL e
          VITE_SUPABASE_KEY). Vedi il README.
        </p>
      </main>
    );
  }
  return (
    <ConfineErrori>
      <QueryClientProvider client={queryClient}>
        <FornitoreSessione>
          <HashRouter>
            <Contenuto />
          </HashRouter>
        </FornitoreSessione>
      </QueryClientProvider>
    </ConfineErrori>
  );
}

function Contenuto() {
  const { caricamento, sessione } = useSessione();
  if (caricamento) return null;
  if (!sessione) return <SenzaLogin />;
  return <AppConLogin />;
}

function SenzaLogin() {
  useTema('sistema');
  return <PaginaLogin />;
}

function AppConLogin() {
  const { lettura } = useImpostazioni('core', schemaImpostazioniCore);
  useTema(lettura.data?.tema ?? 'sistema');

  return (
    <Routes>
      <Route element={<Struttura />}>
        <Route index element={<PaginaHome />} />
        <Route path="aggiungi" element={<PaginaAggiungi />} />
        <Route path="altro" element={<PaginaAltro />} />
        <Route path="impostazioni" element={<PaginaImpostazioni />} />
        {moduli.flatMap((m) =>
          m.pagine.map(({ percorso, componente: Componente }) => (
            <Route key={percorso} path={percorso.slice(1)} element={<Componente />} />
          )),
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
