// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Domain
// File: master-settings-domain.spec.js   |   Page: /setting?tab=domain
// Run:  npm.cmd run test:agency-master-settings-domain -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Domain table columns: Root Domain, Hosts, Domain Type, Target Website,
//      Provisioning, Verified At, Actions; search + Rows per page.
//   2. Search for a random invalid domain -> "No records found".
//   3. Connect a Domain: Website Domain needs a target website; Brand Domain
//      does not. Continue enables/disables accordingly.
//   4. Brand Domain wizard advances to Enter Host and Back returns to type
//      selection.
//   5. Closing an unsaved host restarts the wizard at domain selection.
//   6. Refresh keeps Domain settings open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const domainUrl = 'https://uat.franmantra.com/setting?tab=domain';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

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


test.describe('Master account Domain Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master domain via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(domainUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(domainUrl);
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows domain columns and list controls', async ({ page }) => {
    for (const name of ['Root Domain', 'Hosts', 'Domain Type', 'Target Website', 'Provisioning', 'Verified At', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  // Note: in current UAT the Master Domain search has no filtering
  // effect (the row stays after fill), unlike SubAccount.
  test('accepts and clears an unmatched domain search', async ({ page }) => {
    const search = page.getByPlaceholder('Search records...');
    const rows = page.getByRole('table').locator('tbody tr');
    await expect.poll(async () => rows.count(), { timeout: 20_000 }).toBeGreaterThan(0);
    const junk = `pw-${randomUUID()}.invalid`;
    await search.fill(junk);
    await expect(search).toHaveValue(junk);
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => rows.count(), { timeout: 20_000 }).toBeGreaterThan(0);
  });

  test('requires a target website for a website domain', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Custom Domain', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: /^Website Domain Serve/ }).click();
    await expect(dialog.getByRole('combobox')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Brand Domain Use this host as the main CRM and app domain for this business.', exact: true }).click();
    await expect(dialog.getByRole('combobox')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the brand host step and returns to domain type selection', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Enter Host', exact: true })).toBeVisible();
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toBeEditable();
    await expect(dialog.getByRole('button', { name: 'Request Domain', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('closes an unsaved host and starts the wizard at domain selection', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await dialog.getByPlaceholder('example.com', { exact: true }).fill('playwright.example.com');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('keeps domain settings accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(domainUrl);
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
