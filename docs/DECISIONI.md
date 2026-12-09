# DECISIONI

Una riga per scelta: cosa e perché. Le più recenti in fondo.

| Data | Decisione | Motivo |
|---|---|---|
| 2026-12-07 | PWA con React + TS strict + Vite, hosting su GitHub Pages | Costo zero, niente account Apple a pagamento, funziona su iPhone e computer |
| 2026-12-07 | Supabase gratuito, regione EU (Francoforte), RLS su ogni tabella | Login e database pronti; i dati restano protetti anche con il repo pubblico |
| 2026-12-07 | Login con email + password e sessione lunga; OTP solo per il recupero | Il link magico apre Safari invece della PWA; il piano gratuito invia poche email |
| 2026-12-07 | Iscrizioni disattivate dopo la creazione dell'account | URL e chiave pubblica sono visibili a tutti |
| 2026-12-07 | Importi in centesimi interi (`bigint`) | I numeri decimali in virgola mobile sbagliano gli arrotondamenti |
| 2026-12-07 | Saldo sempre calcolato da una vista, mai salvato | Un solo dato vero: impossibile che saldo e movimenti non tornino |
| 2026-12-07 | I movimenti "da confermare" non contano nel saldo attuale, solo in quello previsto | Il saldo deve corrispondere ai soldi veri |
| 2026-12-07 | Tabelle con il prefisso del modulo; `soldi/api.ts` è l'unica porta verso Soldi, controllata da ESLint | Moduli indipendenti, si aggiungono senza rifare il nucleo |
| 2026-12-07 | Spostamenti → Soldi con FK vera; Soldi → altri moduli con un riferimento generico senza FK | La dipendenza va in una sola direzione |
| 2026-12-07 | FK composte `(id, user_id)` | Impossibile collegare righe di utenti diversi, nemmeno per errore |
| 2026-12-07 | Impostazioni in un'unica tabella `(user_id, modulo, dati jsonb)` validata con Zod | Ogni modulo ha le sue impostazioni senza migrazioni a ogni nuova opzione |
| 2026-12-07 | Busta paga = un accredito diviso in voci con categoria; la somma delle voci deve fare il netto | Saldo giusto e statistiche che separano gli straordinari |
| 2026-12-07 | Giorno di paga nel weekend → proposta il venerdì prima; il mese del budget parte dal giorno di paga | Risposta di Enea alle domande della Fase 0 |
| 2026-12-07 | Andata e ritorno = 2 viaggi collegati da `gruppo_id` | I mezzi di andata e ritorno possono essere diversi |
| 2026-12-07 | Rimborsi di viaggio dentro la busta paga, collegati alla voce "Rimborsi" | Risposta di Enea alle domande della Fase 0 |
| 2026-12-07 | Categorie di sistema identificate da `chiave_sistema` (non_registrato, commissioni, trasporti…) | Il codice le trova anche se vengono rinominate |
| 2026-12-07 | Ricorrenze generate all'apertura dell'app, una sola per (ricorrenza, data) | Niente servizi esterni e niente doppioni |
| 2026-12-07 | L'eliminazione con "Annulla" parte dopo qualche secondo | Se l'app si chiude prima, il movimento resta: non si perdono mai dati per sbaglio |
| 2026-12-07 | Tag come lista di testo nel movimento (`text[]`) | Basta per filtrare; una tabella dedicata non serve ancora |
| 2026-12-07 | Progetto fuori da OneDrive (`C:\Users\eneap\progetti\centro-gestione`) | OneDrive rallenta e blocca le migliaia di file di `node_modules` |
| 2026-12-07 | `HashRouter` (URL con `#/`) | Funziona su GitHub Pages senza il trucco del 404.html e senza problemi con la PWA |
| 2026-12-07 | Componenti UI scritti a mano in `src/ui` (niente shadcn/Radix per ora) | Per pulsanti e campi bastano poche righe; Radix si aggiunge quando serve (fogli, menu) |
| 2026-12-07 | TypeScript 6.0 invece della 7 | `typescript-eslint` non supporta ancora la 7 |
| 2026-12-07 | Test e2e con Supabase finto (risposte simulate) | I test non devono mai toccare i dati veri |
| 2026-12-07 | Test RLS (pgTAP) solo in GitHub Actions | Servono Docker e il database locale, che sul PC non ci sono |
| 2026-12-07 | Aggiornamento PWA "a richiesta" con controllo ogni ora | Una nuova versione non deve interrompere un inserimento a metà |
| 2026-12-07 | Recharts e date-fns si installano nelle fasi in cui servono | Nessuna dipendenza inutile nella Fase 1 |
| 2026-12-07 | Niente recupero password via email (tolto l'OTP); si reimposta dal pannello Supabase | Sul piano gratuito i modelli email non si modificano senza SMTP proprio; utente unico, recupero raro. Scelta di Enea |
| 2026-12-08 | Il "+" apre subito il modulo della spesa; un campo nascosto riceve il focus nel tocco | Su iPhone Safari apre la tastiera solo se il focus arriva dentro il tocco |
| 2026-12-08 | Conto e categoria proposti = i più usati negli ultimi 30 movimenti di quel tipo | Semplice, prevedibile, e impara dalle abitudini |
| 2026-12-08 | Lista caricata un mese alla volta; filtri e ricerca nel telefono | Pochi dati al mese: veloce e senza query complicate |
| 2026-12-08 | Vista `soldi_saldi` con colonne `bigint` (migrazione dedicata) | `sum()` su bigint dà `numeric`: i centesimi devono restare interi ovunque |
| 2026-12-08 | Commissione inserita insieme al trasferimento (stesso comando, id creati nel telefono) | O entrano tutte e due o nessuna |
| 2026-12-08 | Bozza del modulo salvata nel telefono (localStorage) | Senza rete il modulo resta compilato |
| 2026-12-08 | Test dei database falliti mostrati come annotazioni nella CI | Si leggono senza login a GitHub |
| 2026-12-09 | Quadratura con più soldi del previsto: categoria di sistema "Non registrato" anche tra le entrate (`non_registrato_entrata`) | Statistiche pulite: si sa che era un errore di conteggio. Scelta di Enea |
| 2026-12-09 | Obiettivi: messo da parte = saldo del conto collegato; un conto per un solo obiettivo attivo | Semplice e sempre giusto. Scelta di Enea |
| 2026-12-09 | Giorno di paga di sabato o domenica: il mese di budget parte dal venerdì prima | È il giorno in cui lo stipendio arriva davvero. Scelta di Enea |
| 2026-12-09 | Busta paga: il mese proposto è quello prima dell'accredito (modificabile) | A gennaio arriva lo stipendio di dicembre. Scelta di Enea |
| 2026-12-09 | Busta e voci salvate da una funzione SQL in un solo passo, che controlla somma = netto | O tutto o niente: mai una busta senza voci |
| 2026-12-09 | Ricorrenze: frequenza = intervallo + unità; il giorno viene dalla prima data; le date si contano sempre dalla prima | Il 31 resta 31 nei mesi che ce l'hanno, il 29 febbraio torna negli anni bisestili; meno colonne |
| 2026-12-09 | Movimenti delle ricorrenze creati all'apertura dell'app, "da confermare", con vincolo unico (ricorrenza, data) | Niente doppioni anche se l'app si apre su due dispositivi; niente conferme automatiche |
| 2026-12-09 | La busta paga si propone solo per gli stipendi arrivati dopo l'inizio dei conti nell'app | Altrimenti chiederebbe buste già comprese nel saldo iniziale |
| 2026-12-09 | Budget: una riga per ogni cambio ("valido dal"); 0 = nessun budget | Lo storico dei mesi passati resta corretto |
| 2026-12-09 | Recharts solo nella pagina Buste paga (caricata a richiesta) | Il resto dell'app resta leggero |
