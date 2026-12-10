// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Master account Reports (via Agency switch)
// File: master-reports.spec.js   |   Page: /reports
// Run:  npm.cmd run test:agency-master-reports -- --headed
//
// Setup (every test): sign in as Agency, switch to the
// master-account organization (Account menu > Organization >
// master-account > Continue as agency), same credentials.
//
// What this test does (repeat these steps by hand in UAT):
//   1. All Reports / Trash tabs; columns Title, Range, Frequency,
//      Created by, Pages, Actions; toolbar Search/Add/Export/View.
//   2. Search by title; junk -> "No records found".
//   3. Add -> New Report (From Scratch) / templates; draft
//      discarded on Cancel. Create Report is never submitted.
//   4. Row menu View/Edit/Delete; Export dialog opens and closes
//      without downloading.
//   5. Pagination Next/First; refresh keeps Reports open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const reportsUrl = new URL('/reports', baseUrl).href;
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

function reportsTable(page) {
  return page.getByRole('table');
}

function reportRows(page) {
  return reportsTable(page).locator('tbody tr');
}

function searchBox(page) {
  return page.getByPlaceholder(/e\.g\., abcd|Search records/i);
}

function rowActionButton(page) {
  return page.getByRole('button', { name: /open menu|actions|more/i });
}

async function openFirstRowMenu(page) {
  await rowActionButton(page).first().click();
  await expect(page.getByRole('menu')).toBeVisible();
}

test.describe('Master account Reports (via Agency switch)', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master Reports via Agency switch.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(reportsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(reportsUrl);
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(reportsTable(page)).toBeVisible({ timeout: 20_000 });
  });

  test('shows the report list, columns and toolbar', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'All Reports', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Trash', exact: true })).toBeVisible();
    await expect(searchBox(page)).toBeEditable();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    for (const name of ['Title', 'Range', 'Frequency', 'Created by', 'Pages', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/);
    await expect(page.getByRole('main')).toContainText(/rows? selected/i);
  });

  test('finds an existing report by title', async ({ page }) => {
    const titleCell = reportRows(page).first().locator('td').nth(1); // Title is column 2 (column 1 is the row checkbox)
    await expect.poll(async () => (await titleCell.innerText()).trim(), { timeout: 20_000 }).not.toBe(''); // Wait for the row data to load
    const title = (await titleCell.innerText()).trim();
    await searchBox(page).fill(title);
    await expect(reportsTable(page).getByRole('cell', { name: title, exact: true }).first()).toBeVisible();
    await expect.poll(async () => {
      const titles = await reportRows(page).locator('td:nth-child(2)').allTextContents();
      return titles.length > 0 && titles.every(value => value.toLowerCase().includes(title.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown report and restores the list when cleared', async ({ page }) => {
    const search = searchBox(page);
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await search.clear();
    await expect.poll(async () => (await reportRows(page).count())).toBeGreaterThan(0);
  });

  test('opens the Add menu with create and template options', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('opens the New Report form and discards the draft on cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'New Report', exact: true })).toBeVisible();
    await expect(dialog.getByText(/general information/i).first()).toBeVisible();
    const nameInput = dialog.getByRole('textbox');
    const createButton = dialog.getByRole('button', { name: 'Create Report', exact: true });
    await expect(nameInput).toBeEditable();
    await expect(createButton).toBeDisabled();
    await nameInput.fill('PW report draft only');
    await expect(createButton).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    await expect(nameInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the report row actions menu', async ({ page }) => {
    await openFirstRowMenu(page);
    for (const name of ['View', 'Edit', 'Delete']) {
      await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => {
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('moves to the next page and returns to the first page', async ({ page }) => {
    const next = page.getByRole('button', { name: 'Go to next page', exact: true });
    test.skip(await next.isDisabled(), 'Pagination requires more than one page of reports.');
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
    await next.click();
    await expect(page.getByRole('main')).toContainText(/Page 2 of \d+/);
    await page.getByRole('button', { name: 'Go to first page', exact: true }).click();
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/);
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
  });

  test('keeps Reports accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(reportsUrl);
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(reportsTable(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
