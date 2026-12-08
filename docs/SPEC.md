# SPEC – Centro di gestione personale

Cosa fa l'app, modello dei dati e schermate. Le regole di lavoro sono in `CLAUDE.md`, le scelte in `DECISIONI.md`.

## 1. Cosa fa l'app

È una web app personale, installabile sulla Home dell'iPhone (PWA), con un solo utente (Enea). Il nucleo comune ospita moduli indipendenti. Oggi i moduli sono due:

- **Soldi:** quanti soldi ho, dove sono, da dove arrivano e dove vanno.
- **Spostamenti:** quanto mi muovo, come e quanto mi costa, collegato a Soldi.

### 1.1 Nucleo

- **Login** con email e password, sessione lunga. Niente link magico e, per ora, nessuna email: la password dimenticata si reimposta dal pannello di Supabase (procedura nel README). Le iscrizioni sono disattivate; l'account si crea dal pannello.
- **Navigazione:** barra in basso con Home, Movimenti, **+**, Spostamenti, Altro.
- **Home a riquadri:** ogni modulo fornisce i suoi riquadri, riordinabili.
- **Impostazioni:**
  - tema chiaro/scuro, che segue l'iPhone;
  - modalità privacy (l'occhio nasconde tutti gli importi);
  - ordine dei riquadri;
  - impostazioni di ogni modulo.
- **Backup:**
  - esportazione completa in JSON, ripristinabile;
  - movimenti in CSV ed Excel;
  - ripristino;
  - promemoria mensile del backup;
  - "Elimina tutti i miei dati".
- **Errori:**
  - mai una schermata bianca: messaggio in italiano e pulsante "Riprova";
  - senza rete, il modulo resta compilato come bozza.
- **Primo avvio guidato:**
  1. creazione dei conti Carta prepagata e Contanti con il saldo di oggi;
  2. scelta del giorno di paga;
  3. controllo delle categorie.

### 1.2 Modulo Soldi

- **Conti**
  - Tipi: contanti, prepagata, conto corrente, app di pagamento, risparmi, altro.
  - Il saldo attuale è **calcolato**: saldo iniziale + movimenti **confermati**. Non si scrive mai a mano.
  - I movimenti "da confermare" sono mostrati a parte, insieme al **saldo previsto**.
- **Movimenti**
  - Tre tipi: uscita, entrata, trasferimento.
  - Si possono modificare, duplicare ed eliminare. Dopo l'eliminazione c'è "Annulla" per qualche secondo.
  - Un trasferimento è una sola riga con conto di partenza e conto di arrivo, e non conta mai nelle statistiche di spese ed entrate.
  - La commissione (es. 2 € di prelievo) è un'uscita collegata al trasferimento, con categoria di sistema **Commissioni**.
- **Categorie**
  - Due livelli, con icona e colore. Si possono ordinare e archiviare; quelle già usate non si cancellano mai.
  - Categorie di sistema (il codice le trova tramite `chiave_sistema`): `non_registrato`, `commissioni`, `trasporti`, `stipendio`, `straordinari`, `rimborsi`.
- **Busta paga**
  - Si registra un'unica busta con netto totale, mese di riferimento e data di accredito.
  - Il netto è diviso in voci (base, straordinari, rimborsi, tredicesima…). Ogni voce è un'entrata con la sua categoria, e **la somma delle voci deve fare il netto**.
  - Nel giorno di paga l'app propone la busta con gli importi del mese prima. Se il giorno di paga cade di sabato o domenica, la propone il venerdì prima.
  - Grafico dello stipendio nel tempo, con media degli ultimi 6 e 12 mesi.
- **Ricorrenti**
  - Frequenze: settimanale, mensile, annuale, personalizzata (ogni N giorni, settimane o mesi).
  - Se il giorno non esiste nel mese, si usa l'ultimo giorno del mese.
  - Alla scadenza l'app crea il movimento **da confermare**. Non conferma mai niente da sola.
  - I movimenti si generano all'apertura dell'app e possono esistere una sola volta per (ricorrenza, data).
- **Budget**
  - Budget mensile totale e per categoria. Barra gialla all'80%, rossa al 100%.
  - Il mese del budget parte dal giorno di paga.
- **Obiettivi di risparmio**
  - Nome, cifra da raggiungere, scadenza facoltativa, conto collegato.
  - L'app calcola quanto mettere da parte a settimana e al mese. I versamenti sono trasferimenti verso il conto collegato.
- **Quadratura**
  - "Conta i contanti" e "Controlla la carta": inserisci il saldo reale e l'app mostra la differenza con quello previsto.
  - Propone un movimento di correzione con categoria **Non registrato**.
  - Storico delle quadrature e promemoria settimanale facoltativo.
- **Lista e ricerca**
  - Raggruppata per giorno, con il totale giornaliero.
  - Filtri per periodo, conto, categoria, tipo e tag; ricerca per testo.
- **Statistiche**
  - spese per categoria, mese corrente contro mese precedente;
  - entrate e uscite mese per mese;
  - risparmio del mese;
  - spesa media al giorno;
  - le 5 spese più alte del mese.
- **Funzioni pubbliche per gli altri moduli** (`soldi/api.ts`): `creaSpesa`, `creaEntrata`, `aggiornaMovimento`, `eliminaMovimento`, `trovaCategoriaDiSistema`, `elencoRicorrenze`.

### 1.3 Modulo Spostamenti

- **Viaggio**
  - Campi: data e ora, partenza, arrivo, mezzo, motivo, costo, nota.
  - Mezzi: bus, treno, passaggio in auto, taxi/NCC, a piedi, bici/monopattino, altro.
  - Motivi: lavoro, personale, svago.
- **Andata e ritorno:** 2 viaggi collegati dallo stesso `gruppo_id`, inseriti con un tocco solo. Possono avere mezzi diversi e nelle statistiche contano come 2.
- **Costo → spesa**
  - Se il viaggio ha un costo, viene creata una spesa in Soldi (categoria Trasporti) tramite `soldi/api.ts`, con collegamento nelle due direzioni.
  - Se modifichi o cancelli il viaggio, l'app chiede conferma e aggiorna anche la spesa.
- **Passaggi**
  - Si indica la persona che ti ha accompagnato. Un eventuale contributo benzina è il costo del viaggio e diventa una spesa.
  - Classifica di chi ti dà più passaggi.
- **Tratte preferite:** partenza, arrivo, mezzo e prezzo abituale. Si registrano con un tocco, anche andata e ritorno insieme.
- **Abbonamenti**
  - Collegati a una ricorrenza di Soldi. I viaggi coperti dall'abbonamento hanno costo 0.
  - L'app calcola il costo medio per viaggio e lo confronta con il prezzo del biglietto singolo.
- **Rimborsi**
  - Un viaggio di lavoro può essere segnato come rimborsabile, con stato: da chiedere → chiesto → ricevuto.
  - Il rimborso arriva dentro la busta paga: quando registri la voce "Rimborsi", la colleghi ai viaggi, che diventano "ricevuto".
- **Statistiche:**
  - spesa trasporti al mese;
  - viaggi per mezzo;
  - tratte più frequenti;
  - costo medio per viaggio;
  - costo per andare al lavoro.
- **Niente GPS:** l'inserimento è manuale.

### 1.4 Esperienza su iPhone

- Formati italiani: `1.234,56 €`, `lun 7 dic 2026`, settimana dal lunedì, fuso Europe/Rome.
- **Aggiunta rapida (+):**
  - il "+" apre direttamente il modulo della spesa (si passa a entrata o trasferimento da lì) e il tastierino numerico si apre subito;
  - conto e categoria proposti in base alle abitudini;
  - una spesa si salva in ≤ 3 tocchi e < 5 secondi;
  - pulsante "Ripeti l'ultima" e preferiti.
- **Colori:** verde per le entrate, rosso per le uscite, neutro per i trasferimenti.
- **Usabilità:** aree toccabili ≥ 44 px, safe area rispettata, testo dei campi ≥ 16 px.
- **Messaggi:** schermate vuote che spiegano cosa fare, conferma prima di cancellare cose importanti.
- **Accessibilità:** etichette sui campi, buon contrasto, funziona con VoiceOver.
- **Velocità:** apertura in meno di 2 secondi con una rete normale.

## 2. Modello dei dati

### 2.1 Regole comuni

- Ogni tabella ha:
  - `id uuid` (chiave primaria);
  - `user_id uuid`, con default `auth.uid()` e cancellazione a cascata insieme all'utente;
  - `creato_il` e `aggiornato_il` (`timestamptz`, aggiornati da trigger).
- **RLS** attiva su tutte le tabelle, con lettura e scrittura solo per `user_id = auth.uid()`.
- **FK composte** `(x_id, user_id) → (id, user_id)`: un collegamento non può puntare a righe di un altro utente.
- Importi in `bigint`, nei campi `*_cent`. I campi a scelta fissa usano vincoli `check`.
- Prefisso con il nome del modulo: un modulo non scrive nelle tabelle di un altro.

### 2.2 Nucleo

**`impostazioni`** (chiave primaria `user_id` + `modulo`)

| Campo | Tipo | Note |
|---|---|---|
| modulo | text | `core`, `soldi`, `spostamenti`… |
| dati | jsonb | Validato con lo schema Zod del modulo |

- `core`: tema, privacy, ordine dei riquadri, data dell'ultimo backup, promemoria backup.
- `soldi`: giorno di paga, mese del budget dal giorno di paga, promemoria quadratura.

### 2.3 Soldi

**`soldi_conti`**

| Campo | Tipo | Note |
|---|---|---|
| nome | text | |
| tipo | text | contanti, prepagata, conto_corrente, app, risparmi, altro |
| saldo_iniziale_cent | bigint | |
| data_saldo_iniziale | date | |
| colore, icona | text | |
| ordine | int | |
| incluso_nel_totale | bool | default true |
| archiviato | bool | default false |

**`soldi_categorie`**

| Campo | Tipo | Note |
|---|---|---|
| tipo | text | uscita, entrata |
| padre_id | uuid? | Vuoto = categoria; pieno = sottocategoria (max 2 livelli, controllato da trigger) |
| nome, icona, colore | text | |
| ordine | int | |
| archiviata | bool | |
| chiave_sistema | text? | Unica per utente. Le categorie di sistema non si archiviano |

**`soldi_buste_paga`**

| Campo | Tipo | Note |
|---|---|---|
| mese_riferimento | date | Primo giorno del mese, unico per utente |
| data_accredito | date | |
| conto_id | uuid | |
| netto_cent | bigint | Uguale alla somma delle voci (controllato da test e dall'app) |
| nota | text? | |

**`soldi_ricorrenze`**

| Campo | Tipo | Note |
|---|---|---|
| tipo | text | uscita, entrata, trasferimento |
| importo_cent | bigint | |
| conto_id, conto_arrivo_id?, categoria_id? | uuid | |
| descrizione | text | |
| frequenza | text | settimanale, mensile, annuale, personalizzata |
| intervallo | int | Es. ogni 2 settimane |
| unita | text? | giorni / settimane / mesi (solo personalizzata) |
| giorno | int? | Giorno del mese o della settimana |
| data_inizio, data_fine? | date | |
| prossima_data | date | |
| attiva | bool | |

**`soldi_movimenti`**

| Campo | Tipo | Note |
|---|---|---|
| tipo | text | uscita, entrata, trasferimento |
| importo_cent | bigint | > 0 |
| data | date | |
| ora | time? | |
| conto_id | uuid | |
| conto_arrivo_id | uuid? | Obbligatorio solo per i trasferimenti, diverso da conto_id |
| categoria_id | uuid? | Obbligatorio per uscita ed entrata, vuoto per i trasferimenti |
| descrizione, nota | text? | |
| tag | text[] | |
| controparte | text? | Negozio o persona |
| stato | text | confermato, da_confermare |
| origine | text | manuale, ricorrente, quadratura, busta_paga, spostamenti, ripristino |
| movimento_padre_id | uuid? | Es. la commissione legata al prelievo |
| ricorrenza_id, data_prevista | uuid?, date? | Unici insieme: niente doppioni |
| busta_paga_id | uuid? | Voce di una busta paga |
| collegamento_modulo, collegamento_id | text?, uuid? | Riferimento generico a un altro modulo, senza FK |

**`soldi_preferiti`** (modelli per l'aggiunta rapida)

| Campo | Tipo | Note |
|---|---|---|
| nome | text | Es. "Caffè al bar" |
| tipo | text | uscita, entrata, trasferimento |
| importo_cent | bigint? | Vuoto = l'importo si scrive ogni volta |
| conto_id, conto_arrivo_id?, categoria_id? | uuid | Stesse regole dei movimenti |
| descrizione | text? | |
| ordine | int | |

**`soldi_budget`**

| Campo | Tipo | Note |
|---|---|---|
| categoria_id | uuid? | Vuoto = budget totale |
| importo_mensile_cent | bigint | |
| valido_dal | date | Lo storico resta corretto anche se il budget cambia |

**`soldi_obiettivi`**

| Campo | Tipo | Note |
|---|---|---|
| nome | text | |
| obiettivo_cent | bigint | |
| scadenza | date? | |
| conto_id | uuid | |
| archiviato | bool | |
| raggiunto_il | date? | |

**`soldi_quadrature`**

| Campo | Tipo | Note |
|---|---|---|
| conto_id | uuid | |
| momento | timestamptz | |
| saldo_previsto_cent | bigint | |
| saldo_reale_cent | bigint | |
| differenza_cent | bigint | Calcolata: reale − previsto |
| movimento_correzione_id | uuid? | |
| nota | text? | |

**Vista `soldi_saldi`** (`security_invoker`, quindi rispetta la RLS): per ogni conto calcola `saldo_cent` (solo movimenti confermati) e `saldo_previsto_cent` (anche quelli da confermare).

### 2.4 Spostamenti

**`spostamenti_persone`**: nome, nota.

**`spostamenti_tratte`**

| Campo | Tipo | Note |
|---|---|---|
| nome | text | |
| partenza, arrivo | text | |
| mezzo | text | |
| costo_abituale_cent | bigint? | |
| persona_id | uuid? | |
| motivo | text? | |
| ordine | int | |
| archiviata | bool | |

**`spostamenti_abbonamenti`**

| Campo | Tipo | Note |
|---|---|---|
| nome | text | |
| mezzo | text | |
| ricorrenza_id | uuid | FK verso `soldi_ricorrenze` (Spostamenti dipende da Soldi) |
| prezzo_biglietto_singolo_cent | bigint? | |
| valido_dal, valido_al? | date | |

**`spostamenti_viaggi`**

| Campo | Tipo | Note |
|---|---|---|
| data | date | |
| ora | time? | |
| partenza, arrivo | text | |
| mezzo | text | bus, treno, passaggio, taxi, piedi, bici, altro |
| motivo | text | lavoro, personale, svago |
| costo_cent | bigint | 0 se gratis o coperto da abbonamento |
| gruppo_id | uuid? | Uguale per andata e ritorno |
| tratta_id, persona_id, abbonamento_id | uuid? | |
| movimento_id | uuid? | FK verso `soldi_movimenti` (la spesa) |
| rimborsabile | bool | |
| stato_rimborso | text? | da_chiedere, chiesto, ricevuto |
| movimento_rimborso_id | uuid? | FK verso la voce Rimborsi della busta paga |
| nota | text? | |

## 3. Schermate

**Nucleo**
- Login
- Primo avvio guidato
- Home
- Altro (menu dei moduli e delle impostazioni)
- Impostazioni: generali, privacy, riquadri della Home, account
- Backup e dati: esporta, ripristina, elimina tutto
- Schermata di errore con "Riprova"

**Soldi**
- Movimenti: lista con filtri e ricerca
- Aggiunta rapida, il foglio che si apre dal "+": spesa, entrata, trasferimento, viaggio
- Dettaglio e modifica movimento
- Conti: lista e dettaglio con storico
- Quadratura e storico
- Categorie
- Buste paga: nuova, storico, grafico
- Ricorrenti e "Da confermare"
- Budget
- Obiettivi
- Statistiche Soldi

**Spostamenti**
- Viaggi: lista
- Nuovo o modifica viaggio
- Tratte preferite
- Persone e passaggi
- Abbonamenti
- Rimborsi
- Statistiche Spostamenti
