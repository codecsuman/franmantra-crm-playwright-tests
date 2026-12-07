// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const tasksUrl = `${homeUrl}tasks`;
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

// Task traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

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

test.describe('FranMantra Tasks', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto(loginUrl);
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 });
    await page.getByRole('navigation').getByRole('link', { name: 'Tasks', exact: true }).click();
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
  });

  test('finds an existing task by title', async ({ page }) => {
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
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('switches the task list between list and card layouts', async ({ page }) => {
    const panel = tasksPanel(page);
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    // Restore the list layout so later runs start from the default view.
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

    // Contacts picker offers the workspace contacts.
    await dialog.getByRole('combobox').first().click();
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeVisible();
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox', { name: 'Suggestions', exact: true })).toBeHidden();

    // Due date opens a calendar picker.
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
    await page.reload();
    await expect(page).toHaveURL(tasksUrl);
    await expect(page.getByRole('tab', { name: 'Tasks', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(tasksPanel(page).getByRole('button', { name: 'Add Tasks', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
