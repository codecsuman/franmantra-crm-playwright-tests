// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: All Connections
// File: settings-connections.spec.js   |   Page: /setting?tab=services
// Run:  npm.cmd run test:agency-settings-connections -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > All
//      Connections. Check the App Connections heading, Business
//      scope (Agency has no Personal scope), connection counts,
//      and the connected Stripe card.
//   2. New Connection lists the Agency providers: Twilio, Stripe
//      (already connected), Mailgun, Custom Smtp, Gmail (Smtp).
//   3. Twilio config shows SID/token fields; Save Connection is
//      disabled until a connection name is entered.
//   4. Custom Smtp config shows SMTP fields; Back returns to the
//      chooser.
//   5. A draft connection name is discarded when closed and
//      reopened. Save Connection is never clicked.
//   6. Refresh keeps App Connections open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const connectionsUrl = new URL('/setting?tab=services', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 20_000 });

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} provider
 * @returns {Promise<import('@playwright/test').Locator>}
 */
async function openProvider(page, provider) {
  await page.getByRole('button', { name: 'New Connection', exact: true }).click();
  await page.getByRole('dialog', { name: 'New Connection', exact: true }).getByText(provider, { exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Configure Authentication', exact: true });
  await expect(dialog.getByRole('heading', { name: provider, exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(dialog.getByRole('textbox', { name: 'Connection Name *', exact: true })).toBeVisible();
  return dialog;
}

test.describe('Agency All Connections Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency All Connections.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(connectionsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(connectionsUrl);
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the business connections overview without a Personal scope', async ({ page }) => {
    await expect(page.getByText('Manage your business app integrations and credentials', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Business', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Personal', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled();
    await expect(page.getByRole('main')).toContainText(/Connected/);
    await expect(page.getByRole('main')).toContainText(/Need reauthorization/);
    await expect(page.getByRole('heading', { name: 'Stripe', exact: true })).toBeVisible();
  });

  test('loads the agency integration providers in New Connection', async ({ page }) => {
    await page.getByRole('button', { name: 'New Connection', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'New Connection', exact: true });
    await expect(dialog.getByRole('heading', { name: 'Choose an Integration', exact: true })).toBeVisible();
    for (const provider of ['Twilio', 'Stripe', 'Mailgun', 'Custom Smtp', 'Gmail (Smtp)']) {
      await expect(dialog.getByText(provider, { exact: true })).toBeVisible({ timeout: 20_000 });
    }
    await expect(dialog.getByText('Stripe is already connected. Reconnect the existing account from Settings > Connections.', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('shows Twilio credential fields and requires a connection name', async ({ page }) => {
    const dialog = await openProvider(page, 'Twilio');
    await expect(dialog.getByPlaceholder('Enter your Twilio account SID', { exact: true })).toBeEditable();
    await expect(dialog.getByPlaceholder('Enter your Twilio auth token', { exact: true })).toBeEditable();
    await expect(dialog.getByRole('switch')).toBeVisible();
    await expect(dialog.getByText('Connection name is required', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled();
    const name = dialog.getByRole('textbox', { name: 'Connection Name *', exact: true });
    await name.fill('PW unsaved Twilio');
    await expect(dialog.getByText('Connection name is required', { exact: true })).toBeHidden();
    await name.clear();
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('shows SMTP configuration fields and returns to the provider chooser', async ({ page }) => {
    const dialog = await openProvider(page, 'Custom Smtp');
    for (const placeholder of ['eg. google', 'smtp.example.com', 'your_username', 'your_email@example.com', 'your_password']) {
      await expect(dialog.getByPlaceholder(placeholder, { exact: true })).toBeEditable();
    }
    await expect(dialog.getByRole('spinbutton', { name: '587', exact: true })).toBeEditable();
    await expect(dialog.getByRole('switch')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    const chooser = page.getByRole('dialog', { name: 'New Connection', exact: true });
    await expect(chooser.getByRole('heading', { name: 'Choose an Integration', exact: true })).toBeVisible();
    await chooser.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(chooser).toBeHidden();
  });

  test('discards an unsaved connection name when closed', async ({ page }) => {
    const dialog = await openProvider(page, 'Twilio');
    await dialog.getByRole('textbox', { name: 'Connection Name *', exact: true }).fill('PW cancelled connection');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    const reopened = await openProvider(page, 'Twilio');
    await expect(reopened.getByRole('textbox', { name: 'Connection Name *', exact: true })).toHaveValue('');
    await reopened.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(reopened).toBeHidden();
  });

  test('keeps All Connections accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(connectionsUrl);
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
