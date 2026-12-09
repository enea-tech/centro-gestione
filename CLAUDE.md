# CLAUDE.md – Centro di gestione personale

Memoria del progetto per Claude Code. Leggila all'inizio di ogni sessione.
Il prompt originale completo è in `Prompt.md`.

## Stato attuale

- **Fase corrente:** 3 – Soldi controllo: sviluppo finito il 9 dic 2026, in attesa della prova sull'iPhone e dell'OK di Enea. Fase 2 chiusa il 9 dic 2026, Fase 1 l'8 dic 2026.
- Dettaglio di cosa è fatto e cosa manca: `docs/ROADMAP.md`.

## Chi è l'utente

Enea, 19 anni, elettricista dipendente in Salento. Usa un iPhone e non è uno sviluppatore professionista.
- Parla con lui **in italiano semplice**.
- Spiega ogni termine tecnico in una frase la prima volta che lo usi.
- Per account esterni (GitHub, Supabase) guidalo passo passo, dicendo cosa cliccare.
- Digli sempre quali chiavi può darti e quali non deve **mai** incollare in chat (la secret / service_role key di Supabase, le password).

## Regole di lavoro

1. **Una fase alla volta.** Alla fine di ogni fase ti fermi e aspetti l'OK. Non iniziare la fase successiva da solo.
2. **Resoconto di fine fase** in italiano semplice: cosa è stato fatto, come provarlo sull'iPhone passo per passo, cosa manca, i rischi.
3. **Idee nuove a metà fase** vanno in `docs/ROADMAP.md` (sezione "Idee"), non si fanno subito.
4. **Non inventare requisiti.** Se qualcosa non è chiaro, chiedi. Una soluzione migliore si propone con pro e contro, poi decide Enea.
5. **Costo zero.** Prima di usare qualsiasi servizio a pagamento, chiedi.
6. **Git:** un commit piccolo per ogni passo che funziona, con messaggio in italiano (es. `aggiunge lista movimenti raggruppata per giorno`).
7. Tieni sempre aggiornati questo file e `docs/ROADMAP.md`. Ogni scelta importante va in una riga di `docs/DECISIONI.md`.
8. **Una fase è finita solo con:** test superati, nessun errore di tipi o di lint, build riuscita, versione online aggiornata.

## Stack

- PWA (vite-plugin-pwa) installabile da Safari, React + TypeScript strict + Vite, Tailwind + Radix/shadcn.
- Supabase (Postgres + Auth), piano gratuito, regione EU (Francoforte), RLS su ogni tabella.
- TanStack Query per i dati, Zod per form e validazione (gli stessi schemi), date-fns `it` con fuso Europe/Rome, Recharts.
- Vitest per la logica, Playwright con viewport iPhone per i percorsi principali.
- ESLint, Prettier, `tsc --noEmit`. GitHub Actions fa CI a ogni push e deploy su GitHub Pages dal ramo principale.

## Convenzioni di codice

- **Soldi sempre in centesimi interi** (`*_cent`, tipo `bigint` nel database, `number` intero nel codice). Mai float per gli importi. Si formatta solo in visualizzazione: `1.234,56 €`.
- Date `lun 7 dic 2026`, settimana che parte dal lunedì, fuso Europe/Rome.
- TypeScript strict, **niente `any`**. Commenti in italiano solo dove la logica non è ovvia.
- I nomi di tabelle, campi e funzioni di dominio sono in italiano (`soldi_movimenti`, `calcolaSaldo`).
- La logica (calcoli puri) sta in `src/modules/<modulo>/logic/` ed è coperta da test Vitest. L'interfaccia non contiene calcoli sui soldi.

## Architettura a moduli

- `src/core/` contiene il nucleo: auth, layout, barra in basso, Home a riquadri, impostazioni, backup, errori, client Supabase.
- `src/modules/registro.ts` è l'**unico** posto dove un modulo si registra (nome, icona, pagine, riquadri).
- Ogni modulo ha la sua cartella, le sue tabelle (prefisso `<modulo>_`) e la sua riga in `impostazioni` (`modulo = '<nome>'`).
- **Confine:** un modulo importa da un altro **solo** il suo `api.ts`. Lo fa rispettare una regola ESLint (`no-restricted-imports`).
- **Confine nel database:** un modulo non scrive nelle tabelle di un altro.
  - Spostamenti → Soldi ha una FK vera (`movimento_id`), creata tramite `soldi/api.ts`.
  - Soldi → altri moduli ha solo un'etichetta generica (`collegamento_modulo` + `collegamento_id`), senza FK.
- Aggiungere un modulo = una cartella nuova + una riga nel registro + una migrazione.

## Sicurezza (non negoziabile)

- Il repository è **pubblico**. Mai nel repo: secret / service_role key, file `.env*` (tranne `.env.example`), backup, dati veri.
- Nel frontend e nelle variabili di build vanno **solo** l'URL di Supabase e la chiave **pubblica** (anon / publishable).
- RLS attiva su ogni tabella con `user_id = auth.uid()`. Le FK composte `(id, user_id)` impediscono collegamenti tra utenti diversi. Ci sono test che dimostrano che un secondo utente non vede nulla.
- Dopo la creazione dell'account di Enea, le **iscrizioni vanno disattivate** in Supabase.
- Mai salvare: numero completo della carta, CVV, PIN, IBAN completo, password.
- Ogni modifica al database è una migrazione in `supabase/migrations/`, mai fatta solo dal pannello.

## Comandi

```
npm run dev        # avvio in locale (serve .env.local, vedi .env.example)
npm run build      # build di produzione
npm test           # Vitest (file *.test.ts in src/)
npm run e2e        # Playwright, iPhone 15/WebKit, Supabase FINTO (mai quello vero)
npm run lint       # ESLint (con confini tra moduli) + tsc
npm run icone      # rigenera le icone PWA da public/logo.svg
```

- `e2e/soldi.spec.ts` simula sessione e database in memoria (`preparaSupabase`, con `extra` per altre tabelle; gestisce anche PATCH e la funzione `soldi_salva_busta_paga`). I test della Fase 3 fissano l'orologio con `page.clock.setFixedTime`.
- Le ricorrenze creano i movimenti "da confermare" all'apertura (`useGeneraRicorrenti` in `ConSoldiPronto` e nel riquadro Home). `/soldi/nuovo?a=<conto>` apre un trasferimento verso quel conto.
- Le pagine di un modulo con `nascosta: true` nel registro non compaiono in Altro; `aggiuntaRapida` dice dove porta il "+".
- I test RLS (pgTAP, `supabase/tests/database/`) richiedono Docker: girano solo in GitHub Actions (`supabase db start && supabase test db`). Sul PC di Enea Docker non c'è.
- TypeScript resta su 6.0.x finché `typescript-eslint` non supporta la 7.
- `package.json` ha un `overrides` per `glob` dentro `workbox-build` (vulnerabilità moderate); toglierlo quando `vite-plugin-pwa` aggiorna workbox.
- Routing con `HashRouter` (URL tipo `/centro-gestione/#/impostazioni`): niente trucchi 404 su GitHub Pages.

## Note di ambiente

- PC Windows con Node 24, npm 11 e Git già installati.
- Il progetto sta in `C:\Users\eneap\progetti\centro-gestione`, fuori da OneDrive (che non regge le migliaia di file di `node_modules`). La vecchia cartella su OneDrive (`Desktop\centro gestione`) è solo una copia dei documenti della Fase 0.
- GitHub: utente `enea-tech`, repository pubblico `enea-tech/centro-gestione`. App online: https://enea-tech.github.io/centro-gestione/
- **Supabase:** progetto `centro-gestione`, ref `hbdrvmzsfuuajxzhtbcn`, regione `eu-central-1`, organizzazione "enea-tech's Org" (piano gratuito, 0 €). Nella stessa organizzazione c'è un altro progetto di Enea (`grow-420`): non toccarlo.
- **Migrazioni sul progetto vero:** si applicano con il connettore Supabase (`apply_migration`). Poi si rinomina il file locale con la `version` restituita da `list_migrations`, così la cronologia coincide con `supabase/migrations/`.
- `.env.local` (escluso da git) contiene solo URL e chiave publishable.
