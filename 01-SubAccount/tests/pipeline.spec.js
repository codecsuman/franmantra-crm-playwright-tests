// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const loginUrl = 'https://uat.franmantra.com/login';
const homeUrl = 'https://uat.franmantra.com/';
const pipelineUrl = `${homeUrl}pipeline`;
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

// Pipeline traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

function pipelineListPanel(page) {
  return page.getByRole('tabpanel', { name: 'Pipeline', exact: true });
}

function opportunityPanel(page) {
  return page.getByRole('tabpanel', { name: 'Opportunity', exact: true });
}

function listRows(page) {
  return pipelineListPanel(page)
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) });
}

async function openPipelineList(page) {
  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await expect(page).toHaveURL(/mainTab=pipeline/);
  const panel = pipelineListPanel(page);
  await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(panel.getByRole('table')).toBeVisible({ timeout: 20_000 });
}

async function openFirstRowMenu(page) {
  await pipelineListPanel(page).getByRole('button', { name: 'Open menu', exact: true }).first().click();
  await expect(page.getByRole('menu')).toBeVisible();
}

test.describe('FranMantra Pipeline', () => {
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
    await page.getByRole('navigation').getByRole('link', { name: 'Pipeline', exact: true }).click();
    await expect(page).toHaveURL(/\/pipeline/);
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(page.getByRole('tab', { name: 'Pipeline', exact: true })).toBeVisible();
  });

  test('shows the Opportunity tab toolbar and smart list', async ({ page }) => {
    const panel = opportunityPanel(page);
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('combobox').first()).toBeVisible();
    await expect(panel.getByPlaceholder('Search opportunities...')).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Filters', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Sort', exact: true })).toBeVisible();
    await expect(panel.getByRole('region', { name: 'Opportunity Smart Lists', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'All Opportunities', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('opens the pipeline selector and lists the available pipelines', async ({ page }) => {
    await opportunityPanel(page).getByRole('combobox').first().click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('opens the Filters dialog and adds a filter row', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'No filters applied', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Add your first filter', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Filters', exact: true })).toBeVisible();
    await expect(dialog.getByText('Combine filters with:', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Select field', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Apply Filter', exact: true })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('opens the Sort dialog with sortable fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Sort', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Sort opportunities', { exact: true })).toBeVisible();
    for (const field of ['Opportunity name', 'Opportunity value', 'Probability', 'Close date', 'Status', 'Created date', 'Updated date']) {
      await expect(dialog.getByRole('button', { name: field, exact: true })).toBeVisible();
    }
    await expect(dialog.getByText('Direction', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Ascending', exact: true })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('shows the pipeline list, columns and toolbar', async ({ page }) => {
    await openPipelineList(page);
    const panel = pipelineListPanel(page);
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    for (const name of ['Name', 'Description', 'Published', 'Created At', 'Updated At']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(panel).toContainText(/Page 1 of \d+/);
  });

  test('finds an existing pipeline by name', async ({ page }) => {
    await openPipelineList(page);
    const panel = pipelineListPanel(page);
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await panel.getByPlaceholder('Search records...').fill(pipelineName);
    await expect(panel.getByRole('cell', { name: pipelineName, exact: true }).first()).toBeVisible();
    await expect.poll(async () => {
      const names = await panel.locator('tbody tr td:nth-child(2)').allTextContents();
      return names.length > 0 && names.every(name => name.toLowerCase().includes(pipelineName.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown pipeline and restores the list when cleared', async ({ page }) => {
    await openPipelineList(page);
    const panel = pipelineListPanel(page);
    const search = panel.getByPlaceholder('Search records...');
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(panel.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('switches the pipeline list between list and card layouts', async ({ page }) => {
    await openPipelineList(page);
    const panel = pipelineListPanel(page);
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

  test('opens the Add menu with create and template options', async ({ page }) => {
    await openPipelineList(page);
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Using Template', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('opens the Create Pipeline form, adds a stage and discards on cancel', async ({ page }) => {
    await openPipelineList(page);
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Pipeline', exact: true });
    await expect(dialog).toBeVisible();
    const nameInput = dialog.getByPlaceholder('eg. Standard Sales Process');
    const descriptionInput = dialog.getByPlaceholder('eg. This is the default pipeline for tracking new leads from initial contact through to becoming a paying customer.');
    await expect(nameInput).toBeEditable();
    await expect(descriptionInput).toBeEditable();
    await expect(dialog.getByRole('combobox', { name: 'Flow Direction *', exact: true })).toContainText('Left to right');
    await expect(dialog.getByRole('switch', { name: 'Publish Status', exact: true })).toBeVisible();
    for (const color of [/Default \(no color\)/, /Colored dot/, /Background tint/]) {
      await expect(dialog.getByRole('button', { name: color })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeEnabled();
    await nameInput.fill('PW pipeline draft only');
    await descriptionInput.fill('Created by Playwright, discarded without saving.');
    await dialog.getByRole('button', { name: 'Add stage', exact: true }).click();
    await expect(dialog.getByRole('textbox', { name: 'Stage name', exact: true })).toBeVisible();
    await expect(dialog.getByText('Stage name is required', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'From Scratch', exact: true }).click();
    await expect(nameInput).toHaveValue('');
    await expect(descriptionInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('browses the pipeline template library', async ({ page }) => {
    await openPipelineList(page);
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Using Template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Pipeline Templates', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable();
    await expect(dialog.getByRole('combobox').first()).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Use template', exact: true }).first()).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a read-only pipeline settings details view', async ({ page }) => {
    await openPipelineList(page);
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Pipeline Settings Details', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: pipelineName, exact: true })).toBeVisible();
    await expect(dialog.getByText('Configuration & Status', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Access & Privacy', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Edit Pipeline', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Edit Pipeline with current values and discards unsaved edits', async ({ page }) => {
    await openPipelineList(page);
    const pipelineName = (await listRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit Pipeline', exact: true });
    const nameInput = dialog.getByPlaceholder('eg. Standard Sales Process');
    await expect(nameInput).toHaveValue(pipelineName);
    await expect(dialog.getByRole('switch', { name: 'Publish Status', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Update', exact: true })).toBeVisible();
    await nameInput.fill(`${pipelineName} pw edit`);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    await expect(nameInput).toHaveValue(pipelineName);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('shows the Trash tab with its own columns', async ({ page }) => {
    await page.getByRole('tab', { name: 'Trash', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Trash', exact: true });
    await expect(panel).toBeVisible();
    for (const name of ['Name', 'Description', 'Deleted At', 'Last Updated', 'Actions']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
  });

  test('keeps Pipeline accessible after refresh', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.reload();
    await expect(page).toHaveURL(/\/pipeline/);
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
