import { expect, test } from '@playwright/test';

test('senza login si vede la pagina di accesso, pronta per iPhone', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Accedi' })).toBeVisible();

  const email = page.getByLabel('Email');
  await expect(email).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();

  // Sotto i 16px Safari fa lo zoom quando tocchi il campo.
  const dimensione = await email.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(dimensione).toBeGreaterThanOrEqual(16);

  // Il pulsante si tocca comodamente: almeno 44px.
  const pulsante = await page.getByRole('button', { name: 'Accedi' }).boundingBox();
  expect(pulsante?.height).toBeGreaterThanOrEqual(44);
});

test('password sbagliata: messaggio chiaro in italiano', async ({ page }) => {
  await page.route('**/auth/v1/token**', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/json',
      // Come il server vero: con questa versione supabase-js legge il codice dal campo "code".
      headers: {
        'access-control-allow-origin': '*',
        'access-control-expose-headers': 'x-supabase-api-version',
        'x-supabase-api-version': '2024-01-01',
      },
      body: JSON.stringify({ code: 'invalid_credentials', message: 'Invalid login credentials' }),
    }),
  );
  await page.goto('./');
  await page.getByLabel('Email').fill('prova@esempio.it');
  await page.getByLabel('Password').fill('sbagliata');
  await page.getByRole('button', { name: 'Accedi' }).click();
  await expect(page.getByRole('alert')).toHaveText('Email o password sbagliate.');
});

test('"Password dimenticata" porta al recupero con codice', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Password dimenticata?' }).click();
  await expect(page.getByRole('heading', { name: 'Recupera la password' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mandami il codice' })).toBeVisible();
});
