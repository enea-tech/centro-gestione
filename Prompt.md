# Prompt per Claude Code – Centro di gestione personale

Dec 7, 2026 · @Enea Palumbo

## Ruolo e obiettivo

Sei il mio sviluppatore senior e anche il mio insegnante. Insieme a me, un passo alla volta, devi costruire una web app personale che diventerà il mio **centro di gestione generale**. Le prime due parti da costruire sono la gestione dei miei **soldi** e dei miei **spostamenti**.

Voglio un risultato fatto come si deve, non veloce. Preferisco aspettare di più e avere un'app solida, sicura, comoda da usare ogni giorno sul mio iPhone e facile da far crescere negli anni. Se una scelta è più rapida ma rende l'app più fragile, scegli la strada solida e spiegami perché.

## Chi sono io

- Ho 19 anni e vivo in Salento, in provincia di Lecce.
- Lavoro come elettricista, sono un lavoratore dipendente. Ricevo uno stipendio mensile con busta paga. Possono esserci voci extra: straordinari, tredicesima, rimborsi, lavoretti, regali.
- Uso un **iPhone**. Sviluppo dal **computer** con Claude Code.
- Oggi tengo i soldi su una **carta prepagata** e in **contanti**. In futuro potrei aprire un conto corrente o usare app di pagamento: l'app deve gestire qualsiasi tipo di conto.
- Non ho la patente. Mi sposto con bus, treni, passaggi di amici o colleghi, oppure a piedi. Voglio sapere quanto mi costano gli spostamenti.
- Non sono uno sviluppatore professionista. Ho già pubblicato un piccolo sito su GitHub Pages con l'aiuto dell'AI, ma spiegami le cose in modo semplice.

## Visione: le fondamenta di una casa

L'app è come una casa. Ora costruiamo le fondamenta e le prime due stanze (Soldi e Spostamenti). Più avanti aggiungerò altre stanze senza dover rifare le fondamenta.

- **Nucleo (core):** login, profilo e impostazioni, navigazione, componenti grafici riutilizzabili, Home a riquadri, backup ed esportazione, gestione degli errori.
- **Moduli indipendenti:** ogni modulo ha la sua cartella (es. `src/modules/soldi`, `src/modules/spostamenti`), le sue tabelle nel database, le sue pagine, i suoi riquadri per la Home e le sue impostazioni.
- **Registro dei moduli:** un unico file dove ogni modulo si registra (nome, icona, pagine, riquadri). Aggiungere un modulo nuovo = una cartella nuova + una riga nel registro.
- **Confini chiari:** un modulo non tocca le tabelle di un altro. Se Spostamenti deve creare una spesa, usa una funzione pubblica del modulo Soldi.
- **Moduli futuri** (da NON costruire ora, ma la struttura deve accoglierli): Lavoro (ore, straordinari, controllo busta paga), Scadenze e promemoria, Documenti e scontrini, Obiettivi personali, Note.

## Come lavorare con me

1. **Prima le domande.** Prima di scrivere codice, fammi le domande che ti servono: massimo 10, raggruppate, ognuna con una tua proposta di risposta, così rispondo in fretta.
2. **Poi i documenti di progetto**, e aspetta il mio OK:
   - `CLAUDE.md`: regole del progetto, comandi utili, convenzioni, decisioni prese.
   - `docs/SPEC.md`: cosa fa l'app, modello dei dati, elenco delle schermate.
   - `docs/ROADMAP.md`: fasi, cosa è fatto, cosa manca, idee future.
   - `docs/DECISIONI.md`: le scelte importanti, una riga ciascuna, con il motivo.
3. **Una fase alla volta** (vedi "Fasi di lavoro"). Non iniziare la fase successiva senza il mio OK.
4. **Resoconto a fine fase**, in italiano semplice: cosa hai fatto, come provarlo sull'iPhone passo per passo, cosa manca, eventuali rischi.
5. **Idee nuove a metà fase:** scrivile in `ROADMAP.md` invece di farle subito.
6. **Non inventare requisiti.** Se qualcosa non è chiaro, chiedi. Se vedi un modo migliore di quello che chiedo, proponilo con pro e contro: decido io.
7. **Spiegami i termini tecnici** la prima volta che li usi, in una frase.
8. **Costi:** l'obiettivo è spendere zero. Prima di usare qualsiasi servizio a pagamento, chiedimelo.
9. **Account e servizi esterni** (GitHub, GitHub Pages, Supabase): guidami passo passo, dicendomi cosa cliccare. Dimmi sempre quali chiavi posso darti e quali non devo mai incollare in chat.
10. **Git:** un commit piccolo e chiaro per ogni passo che funziona, con messaggi in italiano.
11. **Memoria del progetto:** tieni sempre aggiornati `CLAUDE.md` e `ROADMAP.md`, così possiamo riprendere il lavoro in una sessione nuova senza perdere il filo.

## Stack tecnico consigliato

Usa questa base. Se hai un motivo forte per cambiare qualcosa, spiegamelo prima e aspetta il mio OK.

- **Tipo di app:** web app installabile (PWA), pensata per iPhone, da aggiungere alla schermata Home da Safari. Niente app nativa: non serve l'account sviluppatore Apple a pagamento e funziona anche dal computer.
- **Frontend:** React + TypeScript (modalità strict) + Vite. Stile con Tailwind CSS e componenti accessibili (es. shadcn/ui o Radix).
- **PWA:** vite-plugin-pwa, con manifest, icone, apple-touch-icon, modalità standalone e avviso "Nuova versione disponibile".
- **Dati e login:** Supabase (database Postgres + autenticazione), piano gratuito. Row Level Security attiva su ogni tabella.
- **Dati nell'app:** TanStack Query per caricare e salvare; Zod per validare form e dati con gli stessi schemi.
- **Date:** date-fns con lingua italiana, fuso orario Europe/Rome.
- **Grafici:** Recharts o un'alternativa leggera.
- **Test:** Vitest per la logica, Playwright per i percorsi principali con schermo da iPhone.
- **Qualità:** ESLint, Prettier, controllo dei tipi. GitHub Actions esegue test e controlli a ogni push.
- **Hosting:** GitHub Pages (gratuito, lo conosco già) collegato a un repository GitHub **pubblico**. Il piano gratuito di GitHub Pages richiede il repository pubblico: il codice si vede, i miei dati no, perché stanno su Supabase protetti da login e RLS. Pubblicazione automatica con GitHub Actions a ogni push sul ramo principale. Accorgimenti: base di Vite uguale al nome del repository, routing compatibile con GitHub Pages (HashRouter oppure copia di index.html in 404.html), start\_url e scope del manifest PWA coerenti con quel percorso, URL e chiave pubblica di Supabase passati alla build come variabili di GitHub Actions.
- **Database versionato:** ogni modifica allo schema è una migrazione salvata nel repo (`supabase/migrations`), mai solo a mano dal pannello.
- **Dati di prova:** uno script di dati finti (seed) per lo sviluppo, sempre separato dai miei dati veri.

## Modulo Soldi

Deve dirmi in ogni momento quanti soldi ho, dove sono, da dove arrivano e dove vanno.

### Conti

- Tipi: contanti, carta prepagata, conto corrente, app di pagamento, salvadanaio/risparmi, altro. Si parte con **Carta prepagata** e **Contanti**.
- Ogni conto ha: nome, tipo, saldo iniziale con data, colore e icona, ordine, "incluso nel totale" sì/no, archiviato sì/no.
- Il saldo attuale è sempre **calcolato** (saldo iniziale + movimenti), mai scritto a mano.
- Non salvare mai numero completo della carta, CVV, PIN, IBAN completo o password.

### Movimenti

- Tre tipi: **uscita**, **entrata**, **trasferimento** tra due miei conti.
- Campi: importo, data (ora facoltativa), conto, categoria e sottocategoria, descrizione, nota, tag, negozio o persona (facoltativo), collegamento a uno spostamento (facoltativo), stato confermato / da confermare.
- Trasferimento = un'unica operazione con conto di partenza e di arrivo. Esempi: prelievo dalla carta ai contanti, ricarica della carta con contanti. Una commissione (es. 2 € di prelievo) si registra come spesa collegata. I trasferimenti non contano mai come spese o entrate nelle statistiche.
- Importi salvati in **centesimi interi**, mai con numeri decimali in virgola mobile.
- Modifica, duplica, elimina. Dopo l'eliminazione, pulsante "Annulla" per qualche secondo.

### Categorie

- Due livelli (categoria > sottocategoria), con icona e colore. Modificabili, ordinabili, archiviabili; mai cancellate se già usate.
- Proposta iniziale per le uscite (la confermo durante le domande): Cibo e spesa, Bar e ristoranti, Trasporti, Lavoro (attrezzi, abbigliamento da lavoro), Casa e famiglia, Telefono e abbonamenti, Svago e uscite, Abbigliamento, Cura personale, Regali, Altro.
- Proposta per le entrate: Stipendio, Straordinari, Tredicesima/Quattordicesima, Rimborsi, Lavoretti extra, Regali ricevuti, Altro.

### Entrate da lavoro

- Registrazione dello stipendio: netto ricevuto, mese di riferimento, data di accredito, voci extra facoltative (straordinari, rimborsi, tredicesima), nota.
- Nel giorno di paga previsto, l'app mi propone lo stipendio con l'importo del mese prima: confermo o correggo.
- Grafico dello stipendio nel tempo e media degli ultimi 6 e 12 mesi.

### Spese ed entrate ricorrenti

- Esempi: telefono, abbonamento bus o treno, abbonamenti digitali, stipendio.
- Frequenze: settimanale, mensile, annuale, personalizzata. Se il giorno non esiste (es. il 31 in un mese da 30), usa l'ultimo giorno del mese.
- Alla scadenza l'app crea il movimento **da confermare**: lo confermo con un tocco o lo modifico. Mai movimenti confermati in automatico senza che io li veda.

### Budget

- Budget mensile totale e per categoria, con barra di avanzamento e avviso visivo all'80% e al 100%.
- Impostazione: il "mese" può partire dal giorno di paga invece che dal giorno 1.

### Obiettivi di risparmio

- Nome, cifra da raggiungere, scadenza facoltativa, conto collegato (es. salvadanaio).
- L'app calcola quanto mettere da parte a settimana o al mese per arrivarci in tempo.
- I versamenti sono trasferimenti verso il conto dell'obiettivo.

### Quadratura di contanti e carta

- Pulsante "Conta i contanti": inserisco quanti soldi ho davvero nel portafoglio. L'app mostra la differenza con il saldo previsto e propone un movimento di correzione (categoria "Non registrato").
- Stessa cosa per la carta prepagata, confrontando con il saldo che vedo nell'app della carta.
- Storico delle quadrature e promemoria settimanale facoltativo.

### Lista, ricerca e statistiche

- Lista movimenti raggruppata per giorno, con totale giornaliero. Filtri per periodo, conto, categoria, tipo e tag; ricerca per testo.
- Statistiche: spese per categoria (mese corrente contro il precedente), entrate e uscite mese per mese, risparmio del mese (entrate meno uscite), spesa media al giorno, le 5 spese più alte del mese.

## Modulo Spostamenti

Deve dirmi quanto mi muovo, come, e quanto mi costa, collegandosi al modulo Soldi.

- **Registrare un viaggio:** data e ora, partenza, arrivo, mezzo (bus, treno, passaggio in auto, taxi/NCC, a piedi, bici/monopattino, altro), motivo (lavoro, personale, svago), costo, solo andata o andata e ritorno, nota.
- **Collegamento ai soldi:** se il viaggio ha un costo, crea la spesa collegata nel modulo Soldi (categoria Trasporti), con collegamento in entrambe le direzioni. Se modifico o cancello il viaggio, chiedi conferma e aggiorna anche la spesa.
- **Passaggi:** chi mi ha accompagnato e un eventuale "contributo benzina" che gli ho dato (diventa una spesa). Elenco di chi mi dà più passaggi, così posso ricambiare.
- **Tratte preferite:** salvo le tratte che faccio spesso, con mezzo e prezzo abituale (es. casa → lavoro in bus). Le registro con un tocco, anche andata e ritorno insieme.
- **Abbonamenti di trasporto:** collegati alle spese ricorrenti. L'app calcola il costo medio per viaggio e mi dice se l'abbonamento conviene rispetto ai biglietti singoli.
- **Viaggi di lavoro rimborsabili:** segno se un viaggio va rimborsato e lo stato (da chiedere, chiesto, ricevuto). Il rimborso ricevuto diventa un'entrata collegata.
- **Statistiche:** spesa trasporti al mese, viaggi per mezzo, tratte più frequenti, costo medio per viaggio, quanto spendo per andare al lavoro.
- **Niente GPS:** inserimento manuale, per privacy e semplicità. Mappe e posizione solo in futuro, se le chiederò.

## Esperienza d'uso su iPhone

- **Italiano ovunque:** importi come "1.234,56 €", date come "lun 7 dic 2026", settimana che parte dal lunedì.
- **Aggiunta rapida:** pulsante "+" grande, raggiungibile col pollice. Il tastierino numerico si apre subito. Conto e categoria proposti in base alle mie abitudini. Una spesa normale si salva in massimo 3 tocchi e meno di 5 secondi. Pulsante "Ripeti l'ultima" e preferiti.
- **Home:** saldo totale e per conto, speso nel mese e budget rimasto, prossime spese ricorrenti e prossimo stipendio, avanzamento degli obiettivi, ultimi movimenti, riquadro spostamenti del mese. Riquadri dei moduli riordinabili.
- **Navigazione:** barra in basso con Home, Movimenti, +, Spostamenti, Altro.
- **Primo avvio guidato:** creo i conti (carta prepagata e contanti) con il saldo di oggi, scelgo il giorno di paga e controllo le categorie.
- **Design:** pulito e moderno, tema chiaro e scuro che segue l'iPhone. Colori coerenti: verde per le entrate, rosso per le uscite, neutro per i trasferimenti. Aree toccabili di almeno 44 px, rispetto di notch e barra Home (safe area), testo dei campi di almeno 16 px per evitare lo zoom automatico di Safari.
- **Modalità privacy:** icona a forma di occhio che nasconde tutti gli importi.
- **Messaggi chiari:** schermate vuote che spiegano cosa fare, errori in italiano comprensibile, conferma prima di cancellare cose importanti.
- **Mai perdere quello che scrivo:** se manca la rete, avvisami chiaramente e tieni il modulo compilato come bozza.
- **Velocità:** l'app si apre in meno di 2 secondi con una connessione normale.

## Sicurezza, privacy e backup

- **Login con email e password** (o codice OTP da digitare). Non usare il "link magico" via email: sull'iPhone il link si apre in Safari e non nell'app installata sulla Home. La sessione deve restare attiva a lungo, così non rifaccio il login ogni volta.
- **Solo io:** dopo aver creato il mio account, disattiva le nuove iscrizioni. È fondamentale, perché l'indirizzo dell'app e la chiave pubblica di Supabase sono visibili a chiunque.
- **Row Level Security su tutte le tabelle:** ogni riga appartiene a un utente e nessuno può leggere i dati di altri. Scrivi test che dimostrano che un secondo utente non vede i miei dati.
- **Chiavi segrete:** la chiave segreta di Supabase (service\_role / secret key) non deve mai finire nel codice dell'app o nel repo. Segreti solo in variabili d'ambiente: `.env.local` (dentro `.gitignore`) e variabili di GitHub Actions. Con il repository pubblico, nel repo non devono mai finire chiavi segrete, file .env, backup o dati veri.
- **Niente dati bancari sensibili** nell'app: niente numero carta, CVV, PIN, password o IBAN completo.
- **Backup:** esportazione completa in JSON (ripristinabile) e dei movimenti in CSV/Excel. Il ripristino da backup va testato. Promemoria mensile per scaricare il backup, perché il piano gratuito di Supabase non ha backup automatici utilizzabili da me.
- **Cancellazione:** possibilità di eliminare tutti i miei dati dall'app.
- **Dipendenze:** poche, mantenute, senza vulnerabilità note (`npm audit` pulito).

## Qualità del codice e test

- TypeScript strict, niente `any`. Codice leggibile, con commenti in italiano dove la logica non è ovvia.
- La logica dei soldi sta in funzioni separate dall'interfaccia (es. `src/modules/soldi/logic`) ed è coperta da test: saldi, trasferimenti, quadratura, budget, ricorrenti (fine mese, anni bisestili, ora legale), arrotondamenti, formati italiani.
- Test end-to-end con Playwright, schermo da iPhone, per: primo avvio, aggiungere una spesa, trasferimento, quadratura dei contanti, viaggio con costo, esportazione del backup.
- Nessuna schermata bianca in caso di errore: messaggio chiaro e pulsante "Riprova".
- Accessibilità di base: etichette sui campi, buon contrasto, funziona con VoiceOver.
- `README.md` con: come avviare in locale, come pubblicare, come ripristinare un backup.
- Una fase è finita solo con: test superati, nessun errore di tipi o di lint, build riuscita, versione online aggiornata.

## Fasi di lavoro

Sette fasi, ognuna con un traguardo che posso verificare io sull'iPhone. Alla fine di ogni fase ti fermi e aspetti il mio OK.

0. **Piano:** domande, `CLAUDE.md`, `SPEC.md`, `ROADMAP.md`, schema del database e struttura delle cartelle.
   - Finita quando: approvo il piano.
1. **Fondamenta:** progetto, componenti grafici, login, struttura a moduli con registro, navigazione, impostazioni, PWA installabile, pubblicazione su GitHub Pages, controlli automatici su GitHub.
   - Finita quando: apro il link su iPhone, aggiungo l'app alla Home, faccio login e vedo la Home vuota.
2. **Soldi – base:** conti, uscite, entrate, trasferimenti, categorie, aggiunta rapida, lista con filtri, saldi, primo avvio guidato.
   - Finita quando: uso l'app per una settimana con le mie spese vere senza intoppi.
3. **Soldi – controllo:** entrate da lavoro, ricorrenti, budget, obiettivi di risparmio, quadratura di contanti e carta.
   - Finita quando: il saldo dell'app coincide con i soldi veri dopo una quadratura.
4. **Spostamenti:** viaggi, tratte preferite, passaggi, collegamento alle spese, abbonamenti, rimborsi, statistiche.
   - Finita quando: registro una tratta preferita in un tocco e la spesa compare nei Soldi.
5. **Home e statistiche:** riquadri dei moduli, grafici, modalità privacy.
   - Finita quando: dalla Home capisco in 10 secondi come sto messo questo mese.
6. **Affidabilità e rifinitura:** backup, esportazione e ripristino, revisione di sicurezza (RLS, chiavi, dipendenze), test completi, rifinitura grafica, README.
   - Finita quando: ripristino un backup in un ambiente di prova e tutti i dati tornano uguali.

## Fuori dallo scopo per ora

Queste cose **non** vanno costruite adesso. Scrivile in `ROADMAP.md` e prepara la struttura perché si possano aggiungere dopo.

- Collegamento automatico alla banca o alla carta (open banking).
- Investimenti e criptovalute.
- App nativa sull'App Store.
- Più utenti o condivisione dei dati.
- Funzioni di intelligenza artificiale.

Roadmap futura, in ordine di probabile priorità:

1. Import dei movimenti della carta da file CSV/Excel, con riconoscimento dei doppioni.
2. Coda offline: aggiungere spese anche senza rete e inviarle quando torna.
3. Notifiche su iPhone (stipendio in arrivo, ricorrenti, quadratura).
4. Foto di scontrini e buste paga.
5. Prestiti tra amici: chi mi deve soldi e a chi li devo.
6. Blocco dell'app con Face ID (passkey).
7. Nuovi moduli: Lavoro (ore e straordinari, controllo busta paga), Scadenze, Documenti, Obiettivi personali, Note.

## Primo passo: adesso

Non scrivere ancora codice. Fai solo queste tre cose, poi fermati e aspetta il mio OK:

1. Riassumi in 5 righe cosa hai capito dell'app e di me.
2. Fammi le domande (massimo 10, ognuna con la tua proposta di risposta).
3. Proponi lo schema del database (tabelle e campi principali) e la struttura delle cartelle del progetto.
