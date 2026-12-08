import { expect, test, type Page, type Route } from '@playwright/test';

// Supabase FINTO: sessione e database in memoria. Nessuna chiamata esce dal computer.

const UTENTE = '00000000-0000-4000-8000-000000000001';
const CARTA = 'aaaaaaaa-0000-4000-8000-000000000001';
const CONTANTI = 'aaaaaaaa-0000-4000-8000-000000000002';
const CIBO = 'cccccccc-0000-4000-8000-000000000001';
const BAR = 'cccccccc-0000-4000-8000-000000000002';
const STIPENDIO = 'cccccccc-0000-4000-8000-000000000003';
const COMMISSIONI = 'cccccccc-0000-4000-8000-000000000004';
const CAFFE = 'eeeeeeee-0000-4000-8000-000000000001';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers': 'content-range, x-supabase-api-version',
};

type Riga = Record<string, unknown>;

const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());

const sessione = {
  access_token: 'token-finto',
  refresh_token: 'refresh-finto',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: UTENTE,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'enea@esempio.it',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-12-01T00:00:00Z',
  },
};

function conto(id: string, nome: string, ordine: number): Riga {
  return {
    id,
    user_id: UTENTE,
    nome,
    tipo: nome === 'Contanti' ? 'contanti' : 'prepagata',
    saldo_iniziale_cent: 10000,
    data_saldo_iniziale: '2026-12-01',
    colore: 'blue',
    icona: 'wallet',
    ordine,
    incluso_nel_totale: true,
    archiviato: false,
    creato_il: '2026-12-01T00:00:00Z',
    aggiornato_il: '2026-12-01T00:00:00Z',
  };
}

function categoria(id: string, nome: string, tipo: string, chiave: string | null = null): Riga {
  return {
    id,
    user_id: UTENTE,
    tipo,
    padre_id: null,
    nome,
    icona: 'tag',
    colore: 'slate',
    ordine: 0,
    archiviata: false,
    chiave_sistema: chiave,
    creato_il: '2026-12-01T00:00:00Z',
    aggiornato_il: '2026-12-01T00:00:00Z',
  };
}

function movimento(dati: Riga): Riga {
  return {
    user_id: UTENTE,
    tipo: 'uscita',
    data: oggi,
    ora: null,
    conto_arrivo_id: null,
    descrizione: null,
    nota: null,
    tag: [],
    controparte: null,
    stato: 'confermato',
    origine: 'manuale',
    movimento_padre_id: null,
    collegamento_modulo: null,
    collegamento_id: null,
    creato_il: new Date().toISOString(),
    aggiornato_il: new Date().toISOString(),
    ...dati,
  };
}

// Solo i filtri che usa l'app: colonna=eq.valore e or=(a.eq.x,b.eq.y).
function filtra(righe: Riga[], parametri: URLSearchParams): Riga[] {
  return righe.filter((r) => {
    for (const [chiave, valore] of parametri) {
      if (chiave === 'or') {
        const condizioni = valore
          .slice(1, -1)
          .split(',')
          .map((c) => c.split('.eq.'));
        if (!condizioni.some(([colonna, v]) => String(r[colonna ?? '']) === v)) return false;
      } else if (valore.startsWith('eq.') && String(r[chiave]) !== valore.slice(3)) return false;
    }
    return true;
  });
}

async function preparaSupabase(page: Page, { configurato }: { configurato: boolean }) {
  const tabelle: Record<string, Riga[]> = {
    impostazioni: configurato
      ? [{ modulo: 'soldi', dati: { giornoPaga: 27, primoAvvioCompletato: true } }]
      : [],
    soldi_conti: configurato
      ? [conto(CARTA, 'Carta prepagata', 0), conto(CONTANTI, 'Contanti', 1)]
      : [],
    soldi_categorie: configurato
      ? [
          categoria(CIBO, 'Cibo e spesa', 'uscita'),
          categoria(BAR, 'Bar e ristoranti', 'uscita'),
          categoria(STIPENDIO, 'Stipendio', 'entrata', 'stipendio'),
          categoria(COMMISSIONI, 'Commissioni', 'uscita', 'commissioni'),
        ]
      : [],
    soldi_movimenti: configurato
      ? [
          movimento({
            id: CAFFE,
            importo_cent: 120,
            conto_id: CONTANTI,
            categoria_id: BAR,
            descrizione: 'Caffè',
          }),
          movimento({
            id: crypto.randomUUID(),
            importo_cent: 150,
            conto_id: CONTANTI,
            categoria_id: BAR,
          }),
        ]
      : [],
    soldi_preferiti: [],
    soldi_saldi: configurato
      ? [
          { conto_id: CARTA, user_id: UTENTE, saldo_cent: 10000, saldo_previsto_cent: 10000 },
          { conto_id: CONTANTI, user_id: UTENTE, saldo_cent: 9730, saldo_previsto_cent: 9730 },
        ]
      : [],
  };
  const scritture: { metodo: string; tabella: string; corpo: unknown; url: URL }[] = [];

  await page.addInitScript((s) => {
    localStorage.setItem('sb-esempio-auth-token', JSON.stringify(s));
  }, sessione);
  await page.route('**/auth/v1/**', (route) =>
    route.fulfill({ status: 200, headers: CORS, json: sessione }),
  );
  await page.route('**/rest/v1/**', async (route: Route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const tabella = url.pathname.split('/').pop() ?? '';
    const righe = (tabelle[tabella] ??= []);
    const metodo = richiesta.method();

    if (metodo === 'GET') {
      const trovate = filtra(righe, url.searchParams);
      const oggetto = richiesta.headers()['accept']?.includes('vnd.pgrst.object');
      return route.fulfill({ status: 200, headers: CORS, json: oggetto ? trovate[0] : trovate });
    }

    const corpo: unknown = metodo === 'DELETE' ? null : richiesta.postDataJSON();
    scritture.push({ metodo, tabella, corpo, url });
    if (metodo === 'POST') {
      const nuove = (Array.isArray(corpo) ? corpo : [corpo]) as Riga[];
      if (tabella === 'impostazioni') tabelle.impostazioni = nuove;
      else righe.push(...nuove.map((r) => movimento({ ...r })));
    }
    // Come il database vero: una categoria usata non si cancella (FK, codice 23503).
    if (
      metodo === 'DELETE' &&
      tabella === 'soldi_categorie' &&
      filtra(righe, url.searchParams).some((c) =>
        tabelle.soldi_movimenti?.some((m) => m.categoria_id === c.id),
      )
    )
      return route.fulfill({
        status: 409,
        headers: CORS,
        json: { code: '23503', message: 'violates foreign key constraint' },
      });
    if (metodo === 'DELETE') {
      const via = new Set(filtra(righe, url.searchParams).map((r) => r.id));
      tabelle[tabella] = righe.filter((r) => !via.has(r.id) && !via.has(r.movimento_padre_id));
    }
    return route.fulfill({ status: metodo === 'POST' ? 201 : 204, headers: CORS, body: '' });
  });
  return { scritture };
}

test('primo avvio: conti con il saldo di oggi, giorno di paga, categorie', async ({ page }) => {
  const { scritture } = await preparaSupabase(page, { configurato: false });
  await page.goto('./#/soldi/movimenti');

  await expect(page.getByRole('heading', { name: 'Benvenuto nei Soldi' })).toBeVisible();
  await page.getByLabel('Carta prepagata (€)').fill('125,50');
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByLabel('Giorno').selectOption('10');
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: 'Inizia' }).click();

  await expect(page.getByRole('heading', { name: 'Movimenti' })).toBeVisible();
  const conti = scritture.find((s) => s.tabella === 'soldi_conti')?.corpo as Riga[];
  expect(conti.map((c) => [c.nome, c.saldo_iniziale_cent, c.data_saldo_iniziale])).toEqual([
    ['Carta prepagata', 12550, oggi],
    ['Contanti', 0, oggi],
  ]);
  const categorie = scritture.find((s) => s.tabella === 'soldi_categorie')?.corpo as Riga[];
  expect(categorie.filter((c) => c.chiave_sistema).length).toBe(6);
  const impostazioni = scritture.find((s) => s.tabella === 'impostazioni')?.corpo as Riga;
  expect(impostazioni.dati).toEqual({ giornoPaga: 10, primoAvvioCompletato: true });
});

test('una spesa in 3 tocchi: +, importo, Salva', async ({ page }) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.goto('./');

  await page.getByRole('link', { name: 'Aggiungi' }).click();
  await expect(page.getByRole('heading', { name: 'Nuova spesa' })).toBeVisible();
  const importo = page.getByLabel('Importo (€)');
  await expect(importo).toBeFocused();
  // Proposti dalle abitudini: le ultime spese erano al bar, in contanti.
  await expect(page.getByRole('button', { name: 'Bar e ristoranti' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Contanti' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await importo.fill('3,50');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Movimenti' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Salvato: 3,50 €');
  const [riga] = scritture.find((s) => s.tabella === 'soldi_movimenti')?.corpo as Riga[];
  expect(riga).toMatchObject({
    tipo: 'uscita',
    importo_cent: 350,
    conto_id: CONTANTI,
    categoria_id: BAR,
    data: oggi,
    conto_arrivo_id: null,
    movimento_padre_id: null,
  });
  await expect(page.getByText('-3,50 €')).toBeVisible();
});

test('trasferimento con commissione: due righe collegate', async ({ page }) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.goto('./#/soldi/nuovo');

  await page.getByRole('button', { name: 'Trasferimento' }).click();
  await page.getByLabel('Importo (€)').fill('50');
  await page
    .getByRole('group', { name: 'Da', exact: true })
    .getByRole('button', { name: 'Carta prepagata' })
    .click();
  await page
    .getByRole('group', { name: 'A', exact: true })
    .getByRole('button', { name: 'Contanti' })
    .click();
  await page.getByLabel(/Commissione/).fill('2');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Movimenti' })).toBeVisible();
  const [trasferimento, commissione] = scritture.find((s) => s.tabella === 'soldi_movimenti')
    ?.corpo as Riga[];
  expect(trasferimento).toMatchObject({
    tipo: 'trasferimento',
    importo_cent: 5000,
    conto_id: CARTA,
    conto_arrivo_id: CONTANTI,
    categoria_id: null,
  });
  expect(commissione).toMatchObject({
    tipo: 'uscita',
    importo_cent: 200,
    conto_id: CARTA,
    categoria_id: COMMISSIONI,
    movimento_padre_id: trasferimento?.id,
  });
});

test('eliminare chiede conferma, si può annullare e parte solo dopo qualche secondo', async ({
  page,
}) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.clock.install();
  await page.goto('./#/soldi/movimenti');
  const caffe = page.getByRole('link', { name: /Caffè/ });
  const cancellazioni = () =>
    scritture.filter((s) => s.metodo === 'DELETE' && s.url.search.includes(CAFFE)).length;

  async function elimina() {
    await caffe.click();
    await expect(page.getByRole('heading', { name: 'Modifica' })).toBeVisible();
    page.once('dialog', (finestra) => void finestra.accept());
    await page.getByRole('button', { name: 'Elimina' }).click();
    await expect(page.getByRole('status')).toContainText('Movimento eliminato');
    await expect(caffe).toHaveCount(0);
  }

  // Con Annulla torna e al database non arriva niente.
  await elimina();
  await page.getByRole('button', { name: 'Annulla' }).click();
  await expect(caffe).toBeVisible();
  await page.clock.fastForward(10_000);
  expect(cancellazioni()).toBe(0);

  // Senza Annulla si cancella davvero, ma solo dopo il tempo per ripensarci.
  await elimina();
  expect(cancellazioni()).toBe(0);
  await page.clock.fastForward(10_000);
  await expect.poll(cancellazioni).toBe(1);
  await expect(caffe).toHaveCount(0);
});

test('gestione: nuovo conto e categoria già usata che non si può eliminare', async ({ page }) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.goto('./#/soldi/conti');

  await expect(page.getByText('197,30 €').first()).toBeVisible();
  await page.getByRole('button', { name: 'Nuovo conto' }).click();
  await page.getByLabel('Nome').fill('Satispay');
  await page.getByLabel('Tipo').selectOption('app');
  await page.getByLabel('Saldo iniziale (€)').fill('20');
  await page.getByRole('button', { name: 'Salva' }).click();
  expect(scritture.find((s) => s.tabella === 'soldi_conti')?.corpo).toMatchObject({
    nome: 'Satispay',
    tipo: 'app',
    saldo_iniziale_cent: 2000,
  });

  await page.goto('./#/soldi/categorie');
  await page.getByRole('button', { name: 'Bar e ristoranti', exact: true }).click();
  page.once('dialog', (finestra) => void finestra.accept());
  await page.getByRole('button', { name: 'Elimina' }).click();
  await expect(page.getByRole('alert')).toContainText('puoi archiviarla');
  await expect(page.getByRole('button', { name: 'Bar e ristoranti', exact: true })).toBeVisible();
});
