// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Connections
// File: master-settings-connections.spec.js   |   Page: /setting?tab=services
// Run:  npm.cmd run test:agency-master-settings-connections -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. App Connections Business/Personal switch changes the description.
//   2. New Connection lists Business and Personal providers.
//   3. Twilio config shows SID/token fields; Save Connection is disabled until
//      a connection name is entered.
//   4. Custom Smtp config shows SMTP fields; Back returns to the chooser.
//   5. A draft connection name is discarded when closed and reopened.
//   6. Refresh keeps App Connections open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const connectionsUrl = 'https://uat.franmantra.com/setting?tab=services';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

async function openProvider(page, provider) {
  await page.getByRole('button', { name: 'New Connection', exact: true }).click();
  await page.getByRole('dialog', { name: 'New Connection', exact: true }).getByText(provider, { exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Configure Authentication', exact: true });
  await expect(dialog.getByRole('heading', { name: provider, exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(dialog.getByRole('textbox', { name: 'Connection Name *', exact: true })).toBeVisible();
  return dialog;
}

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 20_000 });

/** Switch from the Agency dashboard into the master-account workspace. */
async function switchToMaster(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /Switch organization/ })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}


test.describe('Master account All Connections Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master connections via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(connectionsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(connectionsUrl);
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('switches between business and personal connections', async ({ page }) => {
    await expect(page.getByText('Manage your business app integrations and credentials', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Personal', exact: true }).click();
    await expect(page.getByText('Manage your personal app integrations and credentials', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Business', exact: true }).click();
    await expect(page.getByText('Manage your business app integrations and credentials', { exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('Need reauthorization');
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled();
  });

  for (const { scope, providers } of [
    { scope: 'Business', providers: ['Twilio', 'Custom Smtp', 'Facebook', 'Instagram', 'Mailgun', 'WhatsApp'] },
    { scope: 'Personal', providers: ['Gmail (Two Way sync)', 'Google Calendar', 'Google Tasks', 'Outlook Calendar', 'Google Meet', 'Outlook Email'] },
  ]) {
    test(`loads available integrations for ${scope} connections`, async ({ page }) => {
      await page.getByRole('button', { name: scope, exact: true }).click();
      await page.getByRole('button', { name: 'New Connection', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'New Connection', exact: true });
      await expect(dialog.getByRole('heading', { name: 'Choose an Integration', exact: true })).toBeVisible();
      for (const provider of providers) {
        await expect(dialog.getByText(provider, { exact: true })).toBeVisible({ timeout: 20_000 });
      }
      await dialog.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(dialog).toBeHidden();
    });
  }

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
  });

  test('discards an unsaved connection name when closed', async ({ page }) => {
    const dialog = await openProvider(page, 'Twilio');
    await dialog.getByRole('textbox', { name: 'Connection Name *', exact: true }).fill('PW cancelled connection');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    const reopened = await openProvider(page, 'Twilio');
    await expect(reopened.getByRole('textbox', { name: 'Connection Name *', exact: true })).toHaveValue('');
    await reopened.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('keeps All Connections accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(connectionsUrl);
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
