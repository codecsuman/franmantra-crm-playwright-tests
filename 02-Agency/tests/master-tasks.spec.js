// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Master account Tasks (via Agency switch)
// File: master-tasks.spec.js   |   Page: /tasks
// Run:  npm.cmd run test:agency-master-tasks -- --headed
//
// Setup (every test): sign in as Agency, switch to the
// master-account organization (Account menu > Organization >
// master-account > Continue as agency), same credentials.
//
// What this test does (repeat these steps by hand in UAT):
//   1. Tasks / Trash tabs; columns Title, Description, Contacts,
//      Assigned to, Due date, Priority, Recurring, Status;
//      toolbar Search/Add/Export/View.
//   2. The master task list is currently empty ("No records
//      found"); search accept/clear is checked against that.
//   3. Add Tasks -> Create Task (contacts picker, due date,
//      recurring). Draft discarded on Cancel.
//   4. When task rows exist: search by title; row View read-only;
//      Edit discards unsaved changes; Delete requires typing
//      DELETE. Row tests skip cleanly while the list is empty.
//   5. Trash tab columns; refresh keeps Tasks open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const tasksUrl = new URL('/tasks', baseUrl).href;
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

function tasksPanel(page) {
  return page.getByRole('tabpanel', { name: 'Tasks', exact: true });
}

function taskRows(page) {
  return tasksPanel(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) });
}

async function openFirstRowMenu(page) {
  await tasksPanel(page).getByRole('button', { name: 'Open menu', exact: true }).first().click();
  await expect(page.getByRole('menu')).toBeVisible();
}

test.describe('Master account Tasks (via Agency switch)', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master Tasks via Agency switch.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(tasksUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(tasksUrl);
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(tasksPanel(page).getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('shows the task tabs, toolbar and list columns', async ({ page }) => {
    const panel = tasksPanel(page);
    await expect(page.getByRole('tablist', { name: 'Task source', exact: true })).toBeVisible();
    for (const name of ['Tasks', 'Trash']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Add Tasks', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    for (const name of ['Title', 'Description', 'Contacts', 'Assigned to', 'Due date', 'Priority', 'Recurring', 'Status']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(panel).toContainText(/Page 1 of \d+/);
    // The master list is currently empty.
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible();
  });

  test('finds an existing task by title', async ({ page }) => {
    test.skip((await taskRows(page).count()) === 0, 'Master task list is empty; add a task first.');
    const panel = tasksPanel(page);
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await panel.getByPlaceholder('Search records...').fill(title);
    await expect(panel.getByRole('cell', { name: title, exact: true }).first()).toBeVisible();
    await expect.poll(async () => {
      const titles = await panel.locator('tbody tr td:nth-child(2)').allTextContents();
      return titles.length > 0 && titles.every(value => value.toLowerCase().includes(title.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown task and restores the list when cleared', async ({ page }) => {
    const panel = tasksPanel(page);
    const search = panel.getByPlaceholder('Search records...');
    const initialRows = await taskRows(page).count();
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(search).toHaveValue('');
    if (initialRows > 0) {
      await expect(panel.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
    }
  });

  test('switches the task list between list and card layouts', async ({ page }) => {
    const panel = tasksPanel(page);
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
  });

  test('opens the Create Task form and discards the draft on cancel', async ({ page }) => {
    await tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Task', exact: true });
    await expect(dialog).toBeVisible();
    const titleInput = dialog.getByPlaceholder('e.g., Follow up with client regarding contract');
    const descriptionInput = dialog.getByPlaceholder('e.g., Call the client to confirm the contract terms and address any questions.');
    const noteInput = dialog.getByPlaceholder('e.g., Client prefers morning calls.');
    await expect(titleInput).toBeEditable();
    await expect(descriptionInput).toBeEditable();
    await expect(noteInput).toBeEditable();
    await expect(dialog.getByRole('combobox').first()).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Assigned to*', exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Priority', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Pick a date', exact: true })).toBeVisible();
    await expect(dialog.locator('input[type="checkbox"]')).toBeAttached();
    await expect(dialog.getByRole('button', { name: 'Create Task', exact: true })).toBeEnabled();
    await titleInput.fill('PW task draft only');
    await descriptionInput.fill('Created by Playwright, discarded without saving.');
    await noteInput.fill('Discarded on cancel.');

    await dialog.getByRole('combobox').first().click();
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeVisible();
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeHidden();

    await dialog.getByRole('button', { name: 'Pick a date', exact: true }).click();
    await expect(page.getByRole('gridcell').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true }).click();
    await expect(titleInput).toHaveValue('');
    await expect(descriptionInput).toHaveValue('');
    await expect(noteInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('opens a read-only task overview', async ({ page }) => {
    test.skip((await taskRows(page).count()) === 0, 'Master task list is empty; add a task first.');
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Task Overview', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible();
    for (const label of ['Assigned To', 'Contacts', 'Created By', 'Schedule']) {
      await expect(dialog.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Edit Task', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Update Task with current values and discards unsaved edits', async ({ page }) => {
    test.skip((await taskRows(page).count()) === 0, 'Master task list is empty; add a task first.');
    const title = (await taskRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Update Task', exact: true });
    const titleInput = dialog.getByPlaceholder('e.g., Follow up with client regarding contract');
    await expect(titleInput).toHaveValue(title);
    await expect(dialog.getByRole('button', { name: 'Update Task', exact: true })).toBeVisible();
    await titleInput.fill(`${title} pw edit`);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    await expect(titleInput).toHaveValue(title);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('requires typing DELETE before moving a task to trash', async ({ page }) => {
    test.skip((await taskRows(page).count()) === 0, 'Master task list is empty; add a task first.');
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Move Task to Trash', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toBeEditable();
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeDisabled();
    await dialog.getByRole('textbox').fill('DELETE');
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('shows the Trash tab with its own columns', async ({ page }) => {
    await page.getByRole('tab', { name: 'Trash', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true });
    await expect(panel).toBeVisible();
    for (const name of ['Title', 'Description', 'Deleted At', 'Actions']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
  });

  test('keeps Tasks accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(tasksUrl);
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
