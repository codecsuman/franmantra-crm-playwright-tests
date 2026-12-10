// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Pipeline
// File: master-settings-pipeline.spec.js   |   Page: /setting?tab=pipeline
// Run:  npm.cmd run test:agency-master-settings-pipeline -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Pipeline and check the table and toolbar.
//   2. Search for an unmatched name and clear the search.
//   3. Open the template library from Add and close it.
//   4. Start a pipeline from scratch, cancel, and reopen to check the reset.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
const pipelinePath = '/setting?tab=pipeline';
const pipelineUrl = new URL(pipelinePath, baseUrl).href;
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


test.describe('Master account Pipeline Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run Pipeline Settings tests.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(pipelineUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(pipelineUrl);
    await expect(page.getByRole('main').getByRole('heading', { name: 'Pipeline', exact: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the pipeline settings list and toolbar', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['Name', 'Description', 'Published', 'Created At', 'Updated At', 'Actions']) {
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(main.getByPlaceholder('Search records...', { exact: true })).toBeEditable();
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched pipeline search', async ({ page }) => {
    const main = page.getByRole('main');
    const search = main.getByPlaceholder('Search records...', { exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(main.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('opens and closes the template library from Pipeline Settings', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'Add', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Add', exact: true });
    await expect(menu.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible();
    await menu.getByRole('menuitem', { name: 'Using Template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Pipeline Templates', exact: true });
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('discards a pipeline draft when canceled', async ({ page }) => {
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true });
    const fromScratch = page.getByRole('menuitem', { name: 'From Scratch', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Create Pipeline', exact: true });
    const name = dialog.getByPlaceholder('eg. Standard Sales Process', { exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });

    await add.click();
    await fromScratch.click();
    await name.fill(`PW draft ${randomUUID()}`);
    await cancel.click();
    await expect(dialog).toBeHidden();

    await add.click();
    await fromScratch.click();
    await expect(name).toHaveValue('');
    await cancel.click();
  });
});
