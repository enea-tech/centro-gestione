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
const NON_REGISTRATO = 'cccccccc-0000-4000-8000-000000000005';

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
  // Lontana: alcuni test spostano l'orologio della pagina in avanti.
  expires_at: Math.floor(Date.now() / 1000) + 365 * 24 * 3600,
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

async function preparaSupabase(
  page: Page,
  { configurato, extra = {} }: { configurato: boolean; extra?: Record<string, Riga[]> },
) {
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
          categoria(NON_REGISTRATO, 'Non registrato', 'uscita', 'non_registrato'),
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
    ...extra,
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
    // Come la funzione SQL: busta e voci insieme, solo se le voci fanno il netto.
    if (tabella === 'soldi_salva_busta_paga') {
      const a = corpo as Riga & { p_voci: Riga[] };
      if (a.p_voci.reduce((somma, v) => somma + Number(v.importo_cent), 0) !== a.p_netto_cent)
        return route.fulfill({ status: 400, headers: CORS, json: { code: '23514' } });
      (tabelle.soldi_buste_paga ??= []).push({
        id: a.p_id,
        mese_riferimento: a.p_mese_riferimento,
        data_accredito: a.p_data_accredito,
        conto_id: a.p_conto_id,
        netto_cent: a.p_netto_cent,
        nota: a.p_nota,
      });
      return route.fulfill({ status: 200, headers: CORS, json: a.p_id });
    }
    if (metodo === 'PATCH')
      for (const r of filtra(righe, url.searchParams)) Object.assign(r, corpo as Riga);
    if (metodo === 'POST') {
      const nuove = (Array.isArray(corpo) ? corpo : [corpo]) as Riga[];
      if (tabella === 'impostazioni') tabelle.impostazioni = nuove;
      else
        righe.push(
          ...nuove.map((r) =>
            // Come il database: id e momento automatici, differenza calcolata.
            movimento({
              id: crypto.randomUUID(),
              momento: new Date().toISOString(),
              ...r,
              ...(tabella === 'soldi_quadrature' && {
                differenza_cent: Number(r.saldo_reale_cent) - Number(r.saldo_previsto_cent),
              }),
            }),
          ),
        );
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
  expect(categorie.filter((c) => c.chiave_sistema).length).toBe(7);
  const impostazioni = scritture.find((s) => s.tabella === 'impostazioni')?.corpo as Riga;
  expect(impostazioni.dati).toEqual({
    giornoPaga: 10,
    primoAvvioCompletato: true,
    promemoriaQuadratura: false,
  });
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

// Fase 3. Orologio fisso al 28 dicembre 2026: il giorno di paga (27, domenica) è stato venerdì 25.
const DOPO_LA_PAGA = new Date('2026-12-28T10:00:00+01:00');

test('busta paga: proposta dopo il giorno di paga, le voci devono fare il netto', async ({
  page,
}) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.clock.setFixedTime(DOPO_LA_PAGA);
  await page.goto('./#/soldi/movimenti');

  await page.getByRole('link', { name: /Registra la busta paga di novembre 2026/ }).click();
  await expect(page.getByRole('heading', { name: 'Nuova busta paga' })).toBeVisible();
  await expect(page.getByLabel('Stipendio di')).toHaveValue('2026-11');
  await page.getByLabel('Netto in busta (€)').fill('1.450,00');
  await page.getByLabel('Importo della voce 1').fill('1400');
  await page.getByRole('button', { name: 'Salva la busta' }).click();
  await expect(page.getByRole('alert')).toContainText('deve fare il netto');

  await page.getByRole('button', { name: 'Aggiungi voce' }).click();
  await page.getByLabel('Importo della voce 2').fill('50');
  await page.getByLabel('Descrizione della voce 2 (facoltativa)').fill('Straordinari');
  await page.getByRole('button', { name: 'Salva la busta' }).click();

  await expect(page.getByRole('heading', { name: 'Buste paga' })).toBeVisible();
  await expect(page.getByRole('link', { name: /novembre 2026/ })).toContainText('1.450,00 €');
  const chiamata = scritture.find((s) => s.tabella === 'soldi_salva_busta_paga')?.corpo as Riga;
  expect(chiamata).toMatchObject({
    p_mese_riferimento: '2026-11-01',
    p_data_accredito: '2026-12-28',
    p_netto_cent: 145000,
    p_voci: [
      { categoria_id: STIPENDIO, importo_cent: 140000, descrizione: null },
      { categoria_id: STIPENDIO, importo_cent: 5000, descrizione: 'Straordinari' },
    ],
  });
});

test('ricorrente: alla scadenza crea un movimento da confermare, che si conferma', async ({
  page,
}) => {
  const ricorrenza = {
    id: 'dddddddd-0000-4000-8000-000000000001',
    tipo: 'uscita',
    importo_cent: 999,
    conto_id: CARTA,
    conto_arrivo_id: null,
    categoria_id: CIBO,
    descrizione: 'Telefono',
    intervallo: 1,
    unita: 'mesi',
    data_inizio: '2026-11-30',
    data_fine: null,
    prossima_data: '2026-11-30',
    attiva: true,
  };
  const { scritture } = await preparaSupabase(page, {
    configurato: true,
    extra: { soldi_ricorrenze: [ricorrenza] },
  });
  await page.clock.setFixedTime(DOPO_LA_PAGA);
  await page.goto('./#/soldi/movimenti');

  // Il 30 novembre e il 30 dicembre: solo il primo è già scaduto.
  await expect(page.getByRole('heading', { name: /Da confermare \(1\)/ })).toBeVisible();
  const creati = scritture.find((s) => s.metodo === 'POST' && s.tabella === 'soldi_movimenti')
    ?.corpo as Riga[];
  expect(creati).toMatchObject([
    { data: '2026-11-30', stato: 'da_confermare', origine: 'ricorrente', importo_cent: 999 },
  ]);
  expect(creati[0]?.ricorrenza_id).toBe(ricorrenza.id);
  const avanti = scritture.find((s) => s.metodo === 'PATCH' && s.tabella === 'soldi_ricorrenze');
  expect(avanti?.corpo).toEqual({ prossima_data: '2026-12-30' });

  await page.getByRole('button', { name: 'Conferma' }).click();
  await expect(page.getByRole('heading', { name: /Da confermare/ })).toHaveCount(0);
  expect(
    scritture.some((s) => s.metodo === 'PATCH' && (s.corpo as Riga | null)?.stato === 'confermato'),
  ).toBe(true);
});

test('quadratura: i contanti sono meno del previsto, la correzione è "Non registrato"', async ({
  page,
}) => {
  const { scritture } = await preparaSupabase(page, { configurato: true });
  await page.clock.setFixedTime(DOPO_LA_PAGA);
  await page.goto('./#/soldi/quadratura');

  // Contanti scelti da soli; l'app dice 97,30 €.
  await expect(page.getByRole('radio', { name: 'Contanti' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.getByLabel('Quanti contanti hai davvero (€)').fill('95');
  await expect(page.getByText('-2,30 €')).toBeVisible();
  await page.getByRole('button', { name: 'Correggi il saldo' }).click();
  await expect(page.getByRole('status')).toContainText('Saldo corretto');

  const correzione = scritture.find((s) => s.tabella === 'soldi_movimenti')?.corpo as Riga;
  expect(correzione).toMatchObject({
    tipo: 'uscita',
    importo_cent: 230,
    conto_id: CONTANTI,
    categoria_id: NON_REGISTRATO,
    origine: 'quadratura',
    data: '2026-12-28',
  });
  const quadratura = scritture.find((s) => s.tabella === 'soldi_quadrature')?.corpo as Riga;
  expect(quadratura).toMatchObject({
    conto_id: CONTANTI,
    saldo_previsto_cent: 9730,
    saldo_reale_cent: 9500,
    movimento_correzione_id: correzione.id,
  });
});

test('budget: il mese parte dal giorno di paga, barra gialla dall’80%', async ({ page }) => {
  const totale = { id: crypto.randomUUID(), categoria_id: null, importo_mensile_cent: 300 };
  const { scritture } = await preparaSupabase(page, {
    configurato: true,
    extra: { soldi_budget: [{ ...totale, valido_dal: '2026-12-25' }] },
  });
  await page.clock.setFixedTime(DOPO_LA_PAGA);
  await page.goto('./#/soldi/budget');

  await expect(page.getByText('dal ven 25 dic 2026 al mar 26 gen 2027')).toBeVisible();
  // Spesi 2,70 € al bar su 3,00 €: 90%.
  await expect(page.getByText('90% · restano 0,30 €')).toBeVisible();

  await page.getByLabel('Per').selectOption({ label: 'Bar e ristoranti' });
  await page.getByLabel('Al mese (€)').fill('2');
  await page.getByRole('button', { name: 'Salva il budget' }).click();
  await expect(page.getByText('135% · superato di 0,70 €')).toBeVisible();
  const nuovo = scritture.find((s) => s.metodo === 'POST' && s.tabella === 'soldi_budget');
  expect(nuovo?.corpo).toEqual({
    categoria_id: BAR,
    importo_mensile_cent: 200,
    valido_dal: '2026-12-25',
  });
});
