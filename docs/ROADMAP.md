# ROADMAP

Legenda: [x] fatto · [ ] da fare. Alla fine di ogni fase ci si ferma e si aspetta l'OK di Enea.

## Fase 0 – Piano
- [x] Domande e risposte (tutte le proposte approvate il 7 dic 2026)
- [x] `CLAUDE.md`, `docs/SPEC.md`, `docs/ROADMAP.md`, `docs/DECISIONI.md`
- [x] Schema del database e struttura delle cartelle (in SPEC e CLAUDE)
- [x] **OK di Enea sul piano** (7 dic 2026)

## Fase 1 – Fondamenta
- [x] Progetto spostato in `C:\Users\eneap\progetti\centro-gestione` (fuori da OneDrive)
- [x] `git init` (ramo `main`)
- [x] Repository GitHub pubblico `enea-tech/centro-gestione` e primo push
- [x] Progetto Vite + React + TS strict, Tailwind, componenti UI di base
- [x] ESLint (con la regola sui confini dei moduli, verificata), Prettier, Vitest, Playwright
- [x] Migrazione iniziale: tabella `impostazioni` + RLS + test RLS (pgTAP, gira in CI)
- [x] Progetto Supabase (EU) creato e migrazione applicata
- [x] Login email + password, sessione lunga (recupero password dal pannello Supabase, vedi README)
- [x] Registro dei moduli, barra in basso, Home vuota a riquadri, pagine Altro e Impostazioni (tema, cambio password, esci)
- [x] PWA: manifest, icone, apple-touch-icon, standalone, avviso "Nuova versione disponibile"
- [x] GitHub Actions: CI (lint, tipi, test, e2e, RLS, build, audit) e deploy su GitHub Pages
- [ ] Creazione dell'account di Enea, poi **iscrizioni disattivate**
- [x] Variabili su GitHub e prima pubblicazione riuscita (https://enea-tech.github.io/centro-gestione/)
- **Traguardo:** apro il link sull'iPhone, aggiungo l'app alla Home, faccio login e vedo la Home vuota.

## Fase 2 – Soldi: base
- [x] Migrazioni: conti, categorie (con quelle di sistema), movimenti, preferiti, vista saldi + test pgTAP
- [x] Logica con test: saldi, trasferimenti, formati italiani, importi senza float
- [x] Primo avvio guidato (conti, giorno di paga, categorie)
- [x] Aggiunta rapida (≤ 3 tocchi), "Ripeti l'ultima", preferiti, bozza se manca la rete
- [x] Lista movimenti per giorno, filtri, ricerca, modifica/duplica/elimina con "Annulla"
- [x] Gestione di conti, categorie e preferiti; riquadro Soldi nella Home
- [x] Test e2e su iPhone (WebKit) dei percorsi principali, con Supabase finto
- [x] OK di Enea per passare alla Fase 3 (9 dic 2026); la prova con le spese vere continua
- **Traguardo:** uso l'app per una settimana con le mie spese vere senza intoppi.

## Fase 3 – Soldi: controllo
- [x] Busta paga a voci, proposta nel giorno di paga, grafico e medie 6/12 mesi
- [x] Ricorrenti (fine mese, anni bisestili, ora legale) e lista "Da confermare"
- [x] Budget totale e per categoria, mese che parte dal giorno di paga
- [x] Obiettivi di risparmio
- [x] Quadratura di contanti e carta, storico, promemoria
- **Traguardo:** il saldo dell'app coincide con i soldi veri dopo una quadratura.
- [ ] **Prova di Enea sull'iPhone** (una quadratura vera di contanti e carta)

## Fase 4 – Spostamenti
- [ ] Viaggi, andata e ritorno collegati, spesa collegata in Soldi
- [ ] Tratte preferite con un tocco, persone e passaggi
- [ ] Abbonamenti e confronto con i biglietti singoli (prezzi da inserire)
- [ ] Rimborsi collegati alla busta paga
- [ ] Statistiche
- **Traguardo:** registro una tratta preferita in un tocco e la spesa compare nei Soldi.

## Fase 5 – Home e statistiche
- [ ] Riquadri dei moduli riordinabili, grafici, modalità privacy
- **Traguardo:** dalla Home capisco in 10 secondi come sto messo questo mese.

## Fase 6 – Affidabilità e rifinitura
- [ ] Backup JSON + ripristino testato, esportazione CSV/Excel, "Elimina tutti i dati"
- [ ] Revisione di sicurezza (RLS, chiavi, `npm audit`), test e2e completi
- [ ] Rifinitura grafica, accessibilità, README
- **Traguardo:** ripristino un backup in un ambiente di prova e tutti i dati tornano uguali.

## Fuori dallo scopo per ora
- Collegamento automatico a banca o carta (open banking)
- Investimenti e criptovalute
- App nativa sull'App Store
- Più utenti o condivisione dei dati
- Funzioni di intelligenza artificiale

## Futuro (in ordine di priorità)
1. Import dei movimenti della carta da CSV/Excel, con riconoscimento dei doppioni
2. Coda offline: spese anche senza rete, inviate quando la rete torna
3. Notifiche su iPhone (stipendio, ricorrenti, quadratura)
4. Foto di scontrini e buste paga
5. Prestiti tra amici
6. Blocco dell'app con Face ID (passkey)
7. Nuovi moduli: Lavoro, Scadenze, Documenti, Obiettivi personali, Note

## Idee (emerse durante il lavoro)
- Festivi nazionali nel calcolo del giorno di paga (oggi si considerano solo sabato e domenica)
- Server email gratuito (es. Brevo) collegato a Supabase: recupero password con codice dall'iPhone. Utile insieme alle notifiche
- Modifica di un trasferimento con commissione in un solo passo (funzione SQL), oggi sono due chiamate
- Nomi italiani anche per le icone lette da VoiceOver (oggi i colori sì, le icone hanno il nome inglese)
- Riattivare una ricorrenza in pausa crea anche i movimenti del periodo di pausa (da confermare: si possono eliminare). Si potrebbe chiedere se saltarli
- Quadratura: movimento di correzione e riga dello storico in due passi; se il secondo fallisce il saldo è giusto ma manca la riga (rarissimo)
- Promemoria vero sul telefono (notifica) per busta paga, ricorrenti e quadratura: vedi "Futuro" punto 3
