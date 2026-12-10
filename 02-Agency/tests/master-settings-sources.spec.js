// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Sources
// File: master-settings-sources.spec.js   |   Page: /setting?tab=sources
// Run:  npm.cmd run test:agency-master-settings-sources -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Sources and check the columns, toolbar, and pagination.
//   2. Search for an unmatched source and clear the search.
//   3. Open View and check the column controls.
//   4. Check that Add requires a name, then cancel and reopen to check the reset.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
const sourcesUrl = new URL('/setting?tab=sources', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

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


test.describe('Master account Sources Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run Sources Settings tests.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(sourcesUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(sourcesUrl);
    await expect(page.getByRole('heading', { name: 'Sources', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the sources list, toolbar, and pagination', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['Name', 'Status', 'Created At', 'Updated At', 'Actions']) {
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(main.getByRole('textbox', { name: 'Search sources', exact: true })).toBeEditable();
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeEnabled();
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched source search', async ({ page }) => {
    const main = page.getByRole('main');
    const search = main.getByRole('textbox', { name: 'Search sources', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(main.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(main.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('opens the source column controls from View', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'View', exact: true }).click();
    for (const name of ['Status', 'Created At', 'Updated At']) {
      await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: `Reorder ${name}`, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('checkbox', { name: 'Status', exact: true })).toBeHidden();
  });

  test('requires a source name and clears the draft when canceled', async ({ page }) => {
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Create Source', exact: true });
    const name = dialog.getByRole('textbox', { name: 'Name', exact: true });
    const submit = dialog.getByRole('button', { name: 'Add', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });

    await add.click();
    await expect(submit).toBeDisabled();
    await name.fill(`PW Source ${randomUUID()}`);
    await expect(submit).toBeEnabled();
    await cancel.click();
    await expect(dialog).toBeHidden();

    await add.click();
    await expect(name).toHaveValue('');
    await expect(submit).toBeDisabled();
    await cancel.click();
  });
});
