# Centro di gestione personale

Web app personale (PWA) per gestire soldi e spostamenti, pensata per iPhone.
React + TypeScript + Vite, dati su Supabase, pubblicata su GitHub Pages.

Documenti: [SPEC](docs/SPEC.md) · [ROADMAP](docs/ROADMAP.md) · [DECISIONI](docs/DECISIONI.md)

## Avviare in locale

1. Installa le dipendenze: `npm install`
2. Copia `.env.example` in `.env.local` e inserisci l'URL del progetto Supabase e la chiave **publishable** (pubblica).
   La chiave segreta (secret / service_role) non serve e non va mai messa qui.
3. Avvia: `npm run dev`, poi apri l'indirizzo che compare (finisce con `/centro-gestione/`).

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Avvia l'app in locale |
| `npm run build` | Build di produzione in `dist/` |
| `npm run lint` | ESLint (anche i confini tra moduli) + controllo dei tipi |
| `npm test` | Test della logica (Vitest) |
| `npm run e2e` | Test end-to-end con schermo da iPhone (Playwright). Usa un Supabase finto |
| `npm run icone` | Rigenera le icone da `public/logo.svg` |

I test del database (RLS) girano in GitHub Actions con `supabase db start` e `supabase test db`.

## Pubblicare

Ogni push sul ramo `main` esegue i controlli e, se passano, pubblica su GitHub Pages
(`.github/workflows/ci.yml`). Servono due **variabili** del repository (non segreti):
`VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`, in Settings → Secrets and variables → Actions → Variables.

## Database

Ogni modifica allo schema è una migrazione in `supabase/migrations/`. Mai modifiche solo dal pannello.

## Password dimenticata

L'app non manda email (sul piano gratuito di Supabase le email non si possono personalizzare).
Per reimpostare la password, dal computer:

1. Vai su supabase.com/dashboard, apri il progetto **centro-gestione** e poi **SQL Editor**.
2. Incolla questo comando, metti la tua email e una password **temporanea** (almeno 8 caratteri) e premi **Run**:
   ```sql
   update auth.users
   set encrypted_password = extensions.crypt('PASSWORD-TEMPORANEA', extensions.gen_salt('bf'))
   where email = 'LA-TUA-EMAIL';
   ```
   Deve rispondere `1 row affected`. Non salvare la query (niente "Save snippet").
3. Entra nell'app con la password temporanea, poi cambiala subito in **Altro → Impostazioni → Cambia password**.

## Ripristinare un backup

Arriva con la Fase 6.
