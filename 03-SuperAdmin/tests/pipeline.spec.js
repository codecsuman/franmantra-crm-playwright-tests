// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Pipeline
// File: pipeline.spec.js   |   Page: /pipeline
// Run:  npm.cmd run test:admin-pipeline -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Opportunity tab: pipeline selector, search, Filters, Sort, Smart Lists.
//   2. Switch to the Pipeline tab list; check columns Name, Description,
//      Published, Created At, Updated At, plus the list/card view control.
//   3. Search junk -> "No records found", then clear.
//   4. Add opens Create Pipeline; check the defaults, add a stage and see the
//      required-name message, then cancel and confirm the draft resets.
//   5. Trash tab has its own columns; refresh keeps Pipeline open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const pipelineUrl = new URL('/pipeline', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function opportunityPanel(page) {
  return page.getByRole('tabpanel', { name: 'Opportunity', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function pipelineListPanel(page) {
  return page.getByRole('tabpanel', { name: 'Pipeline', exact: true });
}

/** @param {import('@playwright/test').Page} page */
async function openPipelineList(page) {
  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  const panel = pipelineListPanel(page);
  await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(panel.getByRole('table')).toBeVisible({ timeout: 20_000 });
}

test.describe('SuperAdmin Pipeline', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Pipeline workspace.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(pipelineUrl);
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true }))
      .toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(page.getByRole('tab', { name: 'Pipeline', exact: true })).toBeVisible();
  });

  test('shows the Opportunity toolbar and smart list', async ({ page }) => {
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
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await panel.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
  });

  test('opens the Create Pipeline form and discards the draft on cancel', async ({ page }) => {
    await openPipelineList(page);
    await pipelineListPanel(page).getByRole('button', { name: 'Add', exact: true }).click();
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
    await expect(nameInput).toHaveValue('');
    await expect(descriptionInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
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
    await expect(page.getByRole('tab', { name: 'Opportunity', exact: true }))
      .toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
