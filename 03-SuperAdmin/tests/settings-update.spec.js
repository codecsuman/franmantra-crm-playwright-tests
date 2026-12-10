// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Update
// File: settings-update.spec.js   |   Page: /setting?tab=updateApplication
// Run:  npm.cmd run test:admin-update -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Update (Changelog).
//   2. Check the Changelog heading, description, Create Version button, the
//      All/Major/Minor/Patch/Bug Fixes filters, the search box, and the
//      Drafts & Upcoming section.
//   3. Confirm the published release entries and expand/collapse one.
//   4. Filter by each release type; empty types show "No Changelog Entries".
//   5. Search a known release and an unmatched value, then clear the search.
//   6. Open Create Version and check the Latest note, Version, release type
//      (Major/Minor/Patch), Title, Draft/Upcoming, release date, Summary,
//      Sections, Add Section, and the two options. Add a section item.
//   7. Close/Cancel and reopen to confirm the draft resets. Do not click Create.
//   8. Refresh and confirm the page and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const updateUrl = new URL('/setting?tab=updateApplication', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function versionEntries(page) {
  return page.getByRole('button', { name: /^v\d/ });
}

/** @param {import('@playwright/test').Page} page */
function emptyState(page) {
  return page.getByRole('heading', { name: 'No Changelog Entries', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function createVersionDialog(page) {
  return page.getByRole('dialog', { name: 'Create Version', exact: true });
}

test.describe('SuperAdmin Update', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Update settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(updateUrl);
    await expect(page).toHaveURL(updateUrl);
    await expect(page.getByRole('heading', { name: 'Changelog', exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Version', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByPlaceholder('Search updates...')).toBeEditable({ timeout: 20_000 });
    await expect.poll(async () => versionEntries(page).count()).toBeGreaterThan(0);
  });

  test('shows the Changelog header, filters, search and release entries', async ({ page }) => {
    await expect(page.getByText(/Every release, every change/).first()).toBeVisible();
    await expect(settingsSidebar(page).getByText('Update', { exact: true })).toBeVisible();
    for (const name of ['All', 'Major', 'Minor', 'Patch', 'Bug Fixes']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeEnabled();
    }
    await expect(page.getByPlaceholder('Search updates...')).toBeEditable();

    await expect(page.getByRole('heading', { name: 'Drafts & Upcoming', exact: true })).toBeVisible();
    await expect(page.getByText('No drafts or upcoming versions.', { exact: true })).toBeVisible();

    await expect(page.getByRole('button', { name: /Whatsapp Integration/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /April Update/ })).toBeVisible();
  });

  test('filters releases by type and shows the empty state for empty types', async ({ page }) => {
    await page.getByRole('button', { name: 'Major', exact: true }).click();
    await expect.poll(async () => versionEntries(page).count()).toBe(1);
    await expect(versionEntries(page).first()).toContainText('April Update');
    await expect(page.getByRole('button', { name: /Whatsapp Integration/ })).toHaveCount(0);

    await page.getByRole('button', { name: 'Patch', exact: true }).click();
    await expect.poll(async () => versionEntries(page).count()).toBe(1);
    await expect(versionEntries(page).first()).toContainText('Whatsapp Integration');
    await expect(page.getByRole('button', { name: /April Update/ })).toHaveCount(0);

    await page.getByRole('button', { name: 'Minor', exact: true }).click();
    await expect.poll(async () => versionEntries(page).count()).toBe(0);
    await expect(emptyState(page)).toBeVisible();

    await page.getByRole('button', { name: 'Bug Fixes', exact: true }).click();
    await expect(emptyState(page)).toBeVisible();

    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect.poll(async () => versionEntries(page).count()).toBeGreaterThan(1);
  });

  test('searches releases by title and shows the empty state for an unmatched search', async ({ page }) => {
    const search = page.getByPlaceholder('Search updates...');

    await search.fill('Whatsapp');
    await expect.poll(async () => versionEntries(page).count()).toBe(1);
    await expect(versionEntries(page).first()).toContainText('Whatsapp Integration');
    await expect(page.getByRole('button', { name: /April Update/ })).toHaveCount(0);

    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(emptyState(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('No published updates yet.', { exact: true })).toBeVisible();

    await search.clear();
    await expect.poll(async () => versionEntries(page).count()).toBeGreaterThan(1);
  });

  test('expands and collapses a release entry', async ({ page }) => {
    const entry = page.getByRole('button', { name: /Whatsapp Integration/ });
    await expect(entry).toHaveAttribute('aria-expanded', 'true');
    await entry.click();
    await expect(entry).toHaveAttribute('aria-expanded', 'false');
    await entry.click();
    await expect(entry).toHaveAttribute('aria-expanded', 'true');
  });

  test('opens Create Version with the defaults and discards the draft', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Version', exact: true }).click();
    const dialog = createVersionDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Create Version', exact: true })).toBeVisible();
    await expect(dialog.getByText(/Latest: v\d/)).toBeVisible();

    const version = dialog.getByPlaceholder('Version (e.g., 1.2.0)');
    const title = dialog.getByPlaceholder('Title');
    const combos = dialog.getByRole('combobox');
    await expect(version).toBeEditable();
    await expect(version).toHaveValue('');
    await expect(title).toHaveValue('');
    await expect(dialog.locator('input[type="date"]')).toBeVisible();
    await expect(dialog.getByPlaceholder('Summary')).toBeEditable();

    await expect(combos).toHaveCount(2);
    await expect(combos.nth(0)).toContainText('Minor');
    await expect(combos.nth(1)).toContainText('Draft');
    await combos.nth(0).click();
    for (const name of ['Major', 'Minor', 'Patch']) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('option', { name: 'Minor', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await combos.nth(1).click();
    for (const name of ['Draft', 'Upcoming']) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('option', { name: 'Draft', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');

    await expect(dialog.getByText('Sections', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Section', exact: true })).toBeEnabled();
    await expect(dialog.getByText('Breaking change', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Send Email to All Users', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('checkbox')).toHaveCount(2);
    await expect(dialog.getByRole('checkbox').first()).not.toBeChecked();

    await version.fill('9.9.9');
    await title.fill('PW update draft only');
    await dialog.getByPlaceholder('Summary').fill('PW summary only');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Create Version', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(version).toHaveValue('');
    await expect(title).toHaveValue('');
    await expect(dialog.getByPlaceholder('Summary')).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('adds a section item and discards it with Cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Version', exact: true }).click();
    const dialog = createVersionDialog(page);
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Add Section', exact: true }).click();
    await expect(dialog.getByText('New Features', { exact: true })).toBeVisible();
    const item = dialog.getByPlaceholder('Item (Markdown supported)');
    await expect(item).toBeVisible();
    await item.fill('PW item only');

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Create Version', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByPlaceholder('Version (e.g., 1.2.0)')).toHaveValue('');
    await expect(dialog.getByPlaceholder('Item (Markdown supported)')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps the Update page and session after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(updateUrl);
    await expect(page.getByRole('heading', { name: 'Changelog', exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Version', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => versionEntries(page).count()).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
