// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Update
// File: master-settings-update.spec.js   |   Page: /setting?tab=updateApplication
// Run:  npm.cmd run test:agency-master-settings-update -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Changelog and release filters.
//   2. Filter to major releases, then switch back to All.
//   3. Search for an unmatched release and clear the search.
//   4. Collapse the open release and reopen it to check the details.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';


const releaseName = /^v\d+\.\S+/i;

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


test.describe('Master account Update Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master update via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(new URL('/setting?tab=updateApplication', baseUrl).href, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('main').getByRole('heading', { name: 'Changelog', exact: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the release filters, search, and published entries', async ({ page }) => {
    const main = page.getByRole('main');
    for (const name of ['All', 'Major', 'Minor', 'Patch', 'Bug Fixes']) {
      await expect(main.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(main.getByRole('textbox', { name: 'Search updates...', exact: true })).toBeEditable();
    await expect(main.getByRole('button', { name: releaseName }).first()).toBeVisible();
  });

  test('filters major releases and restores other categories when cleared', async ({ page }) => {
    const main = page.getByRole('main');
    const majorRelease = main.getByRole('button', { name: /^v\d+\.\S+ major\b/i });
    const patchRelease = main.getByRole('button', { name: /^v\d+\.\S+ patch\b/i });
    await expect(patchRelease.first()).toBeVisible();

    await main.getByRole('button', { name: 'Major', exact: true }).click();
    await expect(majorRelease.first()).toBeVisible();
    await expect(patchRelease).toHaveCount(0);

    await main.getByRole('button', { name: 'All', exact: true }).click();
    await expect(patchRelease.first()).toBeVisible();
  });

  test('shows an empty state for an unmatched update search', async ({ page }) => {
    const main = page.getByRole('main');
    const search = main.getByRole('textbox', { name: 'Search updates...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(main.getByRole('heading', { name: 'No Changelog Entries', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: releaseName })).toHaveCount(0);
    await search.clear();
    await expect(main.getByRole('button', { name: releaseName }).first()).toBeVisible();
  });

  test('collapses and reopens the latest release details', async ({ page }) => {
    const main = page.getByRole('main');
    const latest = main.getByRole('button', { name: releaseName }).first();
    const details = main.getByRole('region', { name: releaseName });
    await expect(latest).toHaveAttribute('aria-expanded', 'true');
    await expect(details).toBeVisible();

    await latest.click();
    await expect(latest).toHaveAttribute('aria-expanded', 'false');
    await expect(details).toBeHidden();

    await latest.click();
    await expect(latest).toHaveAttribute('aria-expanded', 'true');
    await expect(details).toBeVisible();
  });
});
