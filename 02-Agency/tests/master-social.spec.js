// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Master account Social (via Agency switch)
// File: master-social.spec.js   |   Page: /social
// Run:  npm.cmd run test:agency-master-social -- --headed
//
// Setup (every test): sign in as Agency, switch to the
// master-account organization (Account menu > Organization >
// master-account > Continue as agency), same credentials.
//
// What this test does (repeat these steps by hand in UAT):
//   1. Tabs All Platforms (Social Hub) / Facebook / Mapping /
//      Dashboard; post columns and toolbar. (Master Social has
//      no Linkedin/Instagram/Shared Posts tabs.)
//   2. View List/Card; Filter dialog closes without applying.
//   3. Row actions View/Edit/Publish/Delete (menu only).
//   4. Create Post dialog fields; draft discarded on Cancel;
//      platform selector opens and closes. Never Post/Save.
//   5. Facebook tab columns, Mapping selectors, Dashboard
//      overview.
//   6. Refresh keeps Social open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const socialUrl = new URL('/social', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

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

function socialTable(page) {
  return page.getByRole('table');
}

function postRows(page) {
  return socialTable(page).locator('tbody tr');
}

function tableHeader(page, name) {
  return socialTable(page).locator('thead').getByText(name, { exact: true });
}

function createPostButton(page) {
  return page.getByRole('button', { name: 'Create Post', exact: true }).first();
}

function rowActionButton(page) {
  return postRows(page).first().locator('td').last().locator('button').last();
}

test.describe('Master account Social (via Agency switch)', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master Social via Agency switch.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(socialUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/social/, { timeout: 20_000 });
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(createPostButton(page)).toBeVisible({ timeout: 20_000 });
    await expect(socialTable(page)).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Social Hub tabs, toolbar and post columns', async ({ page }) => {
    for (const name of ['All Platforms', 'Facebook', 'Mapping', 'Dashboard']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible();
    await expect(createPostButton(page)).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    for (const name of ['Post Content', 'Platform', 'Account / Page', 'Status', 'Scheduled At', 'Timezone', 'Local Scheduled Time', 'Posted At', 'Deleted At', 'Actions']) {
      await expect(tableHeader(page, name)).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(/rows? selected/i);
    await expect(page.getByRole('button', { name: 'Go to first page', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to last page', exact: true })).toBeVisible();
  });

  test('switches the post list between list and card layouts', async ({ page }) => {
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('menu')).toContainText(/Show and reorder columns/i);
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
  });

  test('opens the Filter dialog and closes it without applying', async ({ page }) => {
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/platform/i).first()).toBeVisible();
    for (const name of ['Instagram', 'Facebook', 'LinkedIn']) {
      await expect(dialog.getByRole('checkbox', { name, exact: true })).toBeVisible();
    }
    await expect(dialog.getByText(/account \/ page/i).first()).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'All accounts', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Clear all', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Apply', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('opens a post actions menu', async ({ page }) => {
    test.skip((await postRows(page).count()) === 0, 'No social posts are available to inspect.');
    await rowActionButton(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    for (const name of ['View', 'Edit', 'Publish', 'Delete']) {
      await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('opens the Create Post dialog with its fields and discards the draft', async ({ page }) => {
    await createPostButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const content = dialog.getByPlaceholder("What's on your mind?");
    await expect(content).toBeEditable();
    await expect(dialog.getByText('Timezone *', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox').first()).toBeVisible();
    await expect(dialog.getByText(/^Media$/i)).toBeVisible();
    await expect(dialog.getByText(/^Platforms$/i)).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Photos or Videos', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Select Platforms', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Post Preview', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Selected Accounts (0)', exact: true })).toBeVisible();
    await expect(dialog.getByText('No accounts selected', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save Draft', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Post Now (0)', exact: true })).toBeVisible();

    await content.fill('PW social draft only');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await createPostButton(page).click();
    await expect(content).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens the platform selector in Create Post', async ({ page }) => {
    await createPostButton(page).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Select Platforms', exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    for (const name of ['Facebook', 'Instagram', 'Instagram Business', 'LinkedIn']) {
      await expect(page.getByRole('menuitemcheckbox', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('shows the Facebook tab columns', async ({ page }) => {
    const facebookPanel = page.getByRole('tabpanel', { name: 'Facebook', exact: true });
    await page.getByRole('tab', { name: 'Facebook', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Facebook', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(facebookPanel).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Post', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(tableHeader(page, 'Stats')).toBeVisible();
    await expect(tableHeader(page, 'Deleted At')).toBeVisible();

    await page.getByRole('tab', { name: 'All Platforms', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(tableHeader(page, 'Account / Page')).toBeVisible();
  });

  test('opens the Mapping tab with page and form selectors', async ({ page }) => {
    await page.getByRole('tab', { name: 'Mapping', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Mapping', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Page :', { exact: true })).toBeVisible();
    await expect(page.getByText('Form :', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Mapping', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => page.getByRole('combobox').count()).toBeGreaterThanOrEqual(2);
  });

  test('shows the social Dashboard overview', async ({ page }) => {
    await page.getByRole('tab', { name: 'Dashboard', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Dashboard', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { name: 'Social Overview', exact: true })).toBeVisible({ timeout: 20_000 });
    for (const name of ['Followers by platform', 'Top accounts', 'Account comparison']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByText(/total platforms/i)).toBeVisible();
    await expect(page.getByText(/total followers/i)).toBeVisible();
  });

  test('keeps Social accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/social/);
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(createPostButton(page)).toBeVisible({ timeout: 20_000 });
    await expect(socialTable(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
