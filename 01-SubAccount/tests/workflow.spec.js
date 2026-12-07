// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const workflowUrl = `${homeUrl}workflow`;
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

// Workflow traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

function dataRows(page) {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) });
}

async function openFirstRowMenu(page) {
  await page.getByRole('button', { name: 'Open menu', exact: true }).first().click();
  await expect(page.getByRole('menu')).toBeVisible();
}

test.describe('FranMantra Workflow', () => {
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
    await page.getByRole('navigation').getByRole('link', { name: 'Workflow', exact: true }).click();
    await expect(page).toHaveURL(workflowUrl);
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the workflow tabs, toolbar and list columns', async ({ page }) => {
    for (const name of ['All Workflows', 'Workflow Settings', 'Trash']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    for (const name of ['Name', 'Status', 'Description', 'Created At', 'Updated At']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/);
  });

  test('finds an existing workflow by name', async ({ page }) => {
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await page.getByPlaceholder('Search records...').fill(workflowName);
    await expect(page.getByRole('cell', { name: workflowName, exact: true }).first()).toBeVisible();
    await expect.poll(async () => {
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(2)').allTextContents();
      return names.length > 0 && names.every(name => name.toLowerCase().includes(workflowName.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown workflow and restores the list when cleared', async ({ page }) => {
    const search = page.getByPlaceholder('Search records...');
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('switches between list and card layouts', async ({ page }) => {
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    // Restore the list layout so later runs start from the default view.
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
  });

  test('opens the Add menu with create and template options', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('opens the Create Workflow form and discards a draft on close', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Workflow', exact: true });
    await expect(dialog).toBeVisible();
    const nameInput = dialog.getByPlaceholder('eg. New Lead Welcome Series');
    const descriptionInput = dialog.getByPlaceholder('eg. Sends a 3-email sequence to new leads over 5 days.');
    await expect(nameInput).toBeEditable();
    await expect(descriptionInput).toBeEditable();
    await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeEnabled();
    await nameInput.fill('PW draft only');
    await descriptionInput.fill('Created by Playwright, discarded without saving.');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    await expect(nameInput).toHaveValue('');
    await expect(descriptionInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('browses the workflow template library', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Using Template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Workflow Templates', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable();
    await expect(dialog.getByRole('combobox').first()).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Use template', exact: true }).first()).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a read-only workflow details view', async ({ page }) => {
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Workflow', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: workflowName, exact: true })).toBeVisible();
    for (const heading of ['Configuration & State', 'Workflow Behavior', 'Workflow Structure']) {
      await expect(dialog.getByText(heading, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Execution Logs', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Open Editor', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Edit Workflow with the current name and discards unsaved edits', async ({ page }) => {
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit Workflow', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit Workflow', exact: true });
    const nameInput = dialog.getByPlaceholder('eg. New Lead Welcome Series');
    await expect(nameInput).toHaveValue(workflowName);
    await expect(dialog.getByRole('button', { name: 'Update', exact: true })).toBeVisible();
    await nameInput.fill(`${workflowName} pw edit`);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit Workflow', exact: true }).click();
    await expect(nameInput).toHaveValue(workflowName);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('suggests a copy name in the Duplicate Workflow dialog', async ({ page }) => {
    const workflowName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Duplicate Workflow', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'What should be the name of the copied workflow?', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toHaveValue(`Copy - ${workflowName}`);
    await expect(dialog.getByRole('button', { name: 'Duplicate', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('requires typing DELETE before moving a workflow to trash', async ({ page }) => {
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Move Workflow to Trash', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox')).toBeEditable();
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeDisabled();
    await dialog.getByRole('textbox').fill('DELETE');
    await expect(dialog.getByRole('button', { name: 'Move to Trash', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the Workflow Settings tab with pause controls', async ({ page }) => {
    await page.getByRole('tab', { name: 'Workflow Settings', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Workflow Settings', exact: true });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Pause Workflow', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Add Dates', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
  });

  test('opens the Trash tab with its own columns', async ({ page }) => {
    await page.getByRole('tab', { name: 'Trash', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true });
    await expect(panel).toBeVisible();
    for (const name of ['Name', 'Description', 'Deleted At', 'Actions']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
  });

  test('opens the workflow editor and leaves without saving', async ({ page }) => {
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit Stages', exact: true }).click();
    await expect(page).toHaveURL(/\/workflow\/editor\/.+/);
    await expect(page.getByRole('tablist', { name: 'Workflow views', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Back to workflows', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to workflows', exact: true }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?', exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Leave Without Saving', exact: true }).click();
    await expect(page).toHaveURL(workflowUrl);
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true');
  });

  test('keeps Workflow accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(workflowUrl);
    await expect(page.getByRole('tab', { name: 'All Workflows', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
