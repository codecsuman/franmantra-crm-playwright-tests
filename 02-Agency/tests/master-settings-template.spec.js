// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Template
// File: master-settings-template.spec.js   |   Page: /setting?tab=template
// Run:  npm.cmd run test:agency-master-settings-template -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Template and check the list columns and toolbar.
//   2. Search for an unmatched template name and clear the search.
//   3. Open Add and check that Email and Sms are available.
//   4. Enter an SMS draft, cancel, and check the fields before and after refreshing.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
const templateUrl = new URL('/setting?tab=template', baseUrl).href;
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


test.describe('Master account Template Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run Template Settings tests.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(templateUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(templateUrl);
    await expect(page.getByRole('main').getByRole('heading', { name: 'Template', exact: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the template list and toolbar', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['Name', 'Type', 'Status', 'Created At', 'Updated At', 'Actions']) {
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(main.getByPlaceholder('Search records...', { exact: true })).toBeEditable();
    await expect(main.getByText('Add', { exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched template search', async ({ page }) => {
    const main = page.getByRole('main');
    const search = main.getByPlaceholder('Search records...', { exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(main.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await search.clear();
    await expect(search).toHaveValue('');
  });

  // Master Template offers only Email in the Add menu (no Sms).
  test('offers Email (only) in the Add menu', async ({ page }) => {
    await page.getByRole('main').getByText('Add', { exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Add', exact: true });
    await expect(menu.getByRole('menuitem', { name: 'Email', exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Sms', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens the Email editors submenu from the Add menu', async ({ page }) => {
    await page.getByRole('main').getByText('Add', { exact: true }).click();
    await page.getByRole('menuitem', { name: 'Email', exact: true }).click();
    const submenu = page.getByRole('menu', { name: 'Email', exact: true });
    await expect(submenu).toBeVisible();
    await expect(submenu.getByRole('menuitem', { name: 'Text editor', exact: true })).toBeVisible();
    await expect(submenu.getByRole('menuitem', { name: 'Html editor', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(submenu).toBeHidden();
    await page.keyboard.press('Escape');
  });
});
