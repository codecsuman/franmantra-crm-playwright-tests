// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Landing Page Builder
// File: master-settings-landing-page-builder.spec.js   |   Page: /setting?tab=landingPageBuilder
// Run:  npm.cmd run test:agency-master-settings-landing-page-builder -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Landing Page Builder table and Form Builder navigation.
//   2. Search for an unmatched landing page and clear the search.
//   3. Open Form Submissions and check the summary and form search.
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


test.describe('Master account Landing Page Builder Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master landing-page-builder via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(new URL('/setting?tab=landingPageBuilder', baseUrl).href, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('tab', { name: 'Landing Page Builder', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the landing page and form builder lists', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['Landing Page Builder', 'Form Builder']) {
      await main.getByRole('tab', { name, exact: true }).click();
      const panel = main.getByRole('tabpanel', { name, exact: true });
      for (const column of ['Name', 'Description', 'Created At', 'Updated At', 'Actions']) {
        await expect(panel.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
      }
      await expect(panel.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
      await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
      await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
      await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    }
  });

  test('shows an empty state for an unmatched landing page search', async ({ page }) => {
    const panel = page.getByRole('tabpanel', { name: 'Landing Page Builder', exact: true });
    const search = panel.getByRole('textbox', { name: 'Search records...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('opens the form submissions dashboard and returns to Landing Page Builder', async ({ page }) => {
    await page.getByRole('tab', { name: 'Form Submissions', exact: true }).click();
    const submissions = page.getByRole('tabpanel', { name: 'Form Submissions', exact: true });
    await expect(submissions.getByRole('heading', { name: 'Form Management Dashboard', exact: true })).toBeVisible();
    for (const metric of ['Total Forms', 'Total Submissions', 'Avg Submissions/Form']) {
      await expect(submissions.getByText(metric, { exact: true })).toBeVisible();
    }
    await expect(submissions.getByRole('heading', { name: 'Your Forms', exact: true })).toBeVisible();
    await expect(submissions.getByPlaceholder('eg. enter the form name', { exact: true })).toBeEditable();

    await page.getByRole('tab', { name: 'Landing Page Builder', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Landing Page Builder', exact: true }).getByRole('table'))
      .toBeVisible();
  });
});
