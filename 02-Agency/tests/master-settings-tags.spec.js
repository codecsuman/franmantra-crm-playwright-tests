// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Tags
// File: master-settings-tags.spec.js   |   Page: /setting?tab=tags
// Run:  npm.cmd run test:agency-master-settings-tags -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Tags table, list controls, and pagination.
//   2. Search for an unmatched tag and clear the search.
//   3. Enter a tag name and description, cancel, and confirm the draft resets.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';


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


test.describe('Master account Tags Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master tags via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(new URL('/setting?tab=tags', baseUrl).href, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('main').getByRole('heading', { name: 'Tags', exact: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the tag columns, toolbar, and pagination', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['Name', 'Color', 'Description', 'Created At', 'Updated At', 'Actions']) {
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(main.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched tag search', async ({ page }) => {
    const main = page.getByRole('main');
    const search = main.getByRole('textbox', { name: 'Search records...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(main.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(main.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('clears the unsaved tag name and description when canceled', async ({ page }) => {
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Create Tag', exact: true });
    const name = dialog.getByPlaceholder('eg. webinar-attendee', { exact: true });
    const description = dialog.getByPlaceholder('eg. Signed up for the April product demo webinar', { exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });

    await add.click();
    await expect(dialog.getByText('Color', { exact: true })).toBeVisible();
    await name.fill(`pw-tag-${randomUUID()}`);
    await description.fill('Unsaved tag for Playwright.');
    await cancel.click();
    await expect(dialog).toBeHidden();

    await add.click();
    await expect(name).toHaveValue('');
    await expect(description).toHaveValue('');
    await cancel.click();
  });
});
