// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Update
// File: settings-update.spec.js   |   Page: /setting?tab=updateApplication
// Run:  npm.cmd run test:agency-settings-update -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Update.
//      Check the Changelog heading, release filters, search box,
//      and published release entries.
//   2. Filter to Major releases, verify Patch releases hide, then
//      switch back to All.
//   3. Search for an unmatched release ("No Changelog Entries")
//      and clear the search to restore the list.
//   4. Collapse the open latest release and reopen it to check
//      the details show and hide.
//   5. Refresh and confirm the Changelog and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const updateUrl = new URL('/setting?tab=updateApplication', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const releaseName = /^v\d+\.\S+/i;

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('Agency Update Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Update.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(updateUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(updateUrl);
    await expect(page.getByRole('main').getByRole('heading', { name: 'Changelog', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the release filters, search, and published entries', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText('Every release, every change — documented and searchable.', { exact: true })).toBeVisible();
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

  test('keeps the Changelog after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(updateUrl);
    await expect(page.getByRole('main').getByRole('heading', { name: 'Changelog', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('main').getByRole('button', { name: releaseName }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
