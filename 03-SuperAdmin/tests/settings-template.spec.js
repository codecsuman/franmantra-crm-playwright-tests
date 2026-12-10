// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Templates
// File: settings-template.spec.js   |   Page: /setting?tab=templates
// Run:  npm.cmd run test:admin-template -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Templates (Workflow Templates).
//   2. Check the Template, Description, Global, Shared, Created, and Actions
//      columns, the Search/Add Template/Export/View controls, total, pagination.
//   3. Switch between Workflow, Pipeline, and Reports Templates. Reports is
//      empty and shows "No records found".
//   4. Open View and switch between List and Card layouts, then back to List.
//   5. Open the row actions menu: View opens the read-only Template Details
//      (Template Information and Workflow Details). Share is not clicked.
//   6. Add Template opens Create Workflow Template: Name, Description, Tags and
//      Add, Keywords and Add, Global Template, and Select a Workflow. Create
//      stays disabled until a name and a workflow exist. Enter a draft name and
//      pick a workflow, close, and reopen to confirm the draft resets. Do not
//      click Create.
//   7. Add Template on the Pipeline and Reports tabs shows the matching
//      Create Pipeline/Report Template with Select a Pipeline/Report.
//   8. Export opens Select Fields to Export with Current Page/All Records; the
//      export buttons stay disabled until fields are chosen. Close it.
//   9. Refresh keeps the selected tab and the session.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const templatesUrl = new URL('/setting?tab=templates', baseUrl).href;
const workflowUrl = new URL('/setting?tab=templates&sub-tab=workflow', baseUrl).href;
const pipelineUrl = new URL('/setting?tab=templates&sub-tab=pipeline', baseUrl).href;
const reportsUrl = new URL('/setting?tab=templates&sub-tab=reports', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const tableColumns = ['Template', 'Description', 'Global', 'Shared', 'Created', 'Actions'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('table').locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
function viewButton(page) {
  return page.getByRole('main').getByRole('button', { name: 'View', exact: true }).first();
}

/** @param {import('@playwright/test').Page} page */
function firstRowMenuButton(page) {
  return dataRows(page).first().locator('td').last().getByRole('button');
}

/** @param {import('@playwright/test').Page} page */
async function openTab(page, name, url) {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page).toHaveURL(url, { timeout: 20_000 });
  await expect(page.getByRole('tab', { name, exact: true, selected: true })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
}

test.describe('SuperAdmin Templates', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Templates settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(templatesUrl);
    await expect(page).toHaveURL(templatesUrl);
    await expect(page.getByRole('tab', { name: 'Workflow Templates', exact: true, selected: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add Template', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
  });

  test('shows the Workflow Templates table, columns and toolbar', async ({ page }) => {
    for (const name of ['Pipeline Templates', 'Reports Templates']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(settingsSidebar(page).getByText('Templates', { exact: true })).toBeVisible();

    for (const name of tableColumns) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    for (const name of ['Add Template', 'Export', 'View']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');

    const main = page.getByRole('main');
    await expect(main).toContainText(/Total\s*\d+/);
    await expect(main).toContainText(/Page 1 of \d+/);
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect.poll(async () => {
      const values = await dataRows(page).locator('td:nth-child(3)').allInnerTexts();
      return values.length > 0 && values.every(value => /Yes|No/.test(value));
    }).toBe(true);
  });

  test('switches between the Workflow, Pipeline and Reports template tabs', async ({ page }) => {
    await openTab(page, 'Pipeline Templates', pipelineUrl);
    for (const name of tableColumns) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect(dataRows(page).first()).toContainText('Lead Management');

    await openTab(page, 'Reports Templates', reportsUrl);
    await expect(page.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('There is nothing to display here yet.', { exact: true })).toBeVisible();

    await openTab(page, 'Workflow Templates', workflowUrl);
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(1);
  });

  test('switches the template list and card layouts from View', async ({ page }) => {
    const firstTemplate = (await dataRows(page).first().getByRole('cell').nth(0).innerText()).trim();

    await viewButton(page).click();
    const menu = page.getByRole('menu').first();
    await expect(menu.getByText('Change layout', { exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Name', 'Description', 'Is Global', 'Shared With', 'Created At']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }

    await menu.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByText(firstTemplate, { exact: true }).first()).toBeVisible({ timeout: 20_000 });

    await viewButton(page).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('opens a read-only template details view from the row', async ({ page }) => {
    const menuButton = firstRowMenuButton(page);
    const menu = page.getByRole('menu').first();

    // A click can land before the app is interactive, so retry until the menu opens.
    await expect(async () => {
      await menuButton.click();
      await expect(menu).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Share', exact: true })).toBeVisible();

    const dialog = page.getByRole('dialog', { name: 'Template Details', exact: true });
    // Open the read-only details from the menu's View action, retrying lost clicks.
    await expect(async () => {
      if (await menu.isVisible()) {
        await menu.getByRole('menuitem', { name: 'View', exact: true }).click();
      } else {
        await menuButton.click();
      }
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await expect(dialog.getByRole('heading', { name: 'Template Details', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Template Information', exact: true })).toBeVisible();
    for (const label of ['Name', 'Description', 'Global']) {
      await expect(dialog.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(dialog.getByRole('heading', { name: 'Workflow Details', exact: true })).toBeVisible();

    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Header Close is fixed; the footer one animates
    await expect(dialog).toBeHidden();
  });

  test('opens Create Workflow Template and discards the draft', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Workflow Template', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Create Workflow Template', exact: true })).toBeVisible();

    const name = dialog.getByPlaceholder('eg. Lead Management');
    const tag = dialog.getByPlaceholder('eg. lead, workflow, report');
    const keyword = dialog.getByPlaceholder('eg. tracking, conversion, pipeline');
    const addButtons = dialog.getByRole('button', { name: 'Add', exact: true });
    const create = dialog.getByRole('button', { name: 'Create', exact: true });
    await expect(name).toHaveValue('');
    await expect(dialog.getByPlaceholder(/Helps track new leads/)).toBeEditable();
    await expect(dialog.getByText('Global Template', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('checkbox')).toHaveCount(1);
    await expect(dialog.getByRole('checkbox')).not.toBeChecked();
    await expect(dialog.getByText('Select a Workflow', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox')).toContainText('Select an option');
    await expect(create).toBeDisabled();

    await expect(addButtons.nth(0)).toBeDisabled();
    await tag.fill('PW tag');
    await expect(addButtons.nth(0)).toBeEnabled();
    await expect(addButtons.nth(1)).toBeDisabled();
    await keyword.fill('PW keyword');
    await expect(addButtons.nth(1)).toBeEnabled();

    await dialog.getByRole('combobox').click();
    await expect(page.getByRole('option').first()).toBeVisible();
    const workflow = (await page.getByRole('option').first().innerText()).trim();
    await page.getByRole('option').first().click();
    await expect(dialog.getByRole('combobox')).toContainText(workflow);
    await name.fill('PW workflow template draft only');
    await expect(create).toBeEnabled();

    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add Template', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(name).toHaveValue('');
    await expect(dialog.getByRole('combobox')).toContainText('Select an option');
    await expect(create).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the matching Create Template dialog on the Pipeline and Reports tabs', async ({ page }) => {
    await openTab(page, 'Pipeline Templates', pipelineUrl);
    await page.getByRole('button', { name: 'Add Template', exact: true }).click();
    const pipelineDialog = page.getByRole('dialog', { name: 'Create Pipeline Template', exact: true });
    await expect(pipelineDialog).toBeVisible();
    await expect(pipelineDialog.getByText('Select a Pipeline', { exact: true })).toBeVisible();
    await expect(pipelineDialog.getByRole('combobox')).toContainText('Select an option');
    await pipelineDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(pipelineDialog).toBeHidden();

    await openTab(page, 'Reports Templates', reportsUrl);
    await page.getByRole('button', { name: 'Add Template', exact: true }).click();
    const reportDialog = page.getByRole('dialog', { name: 'Create Report Template', exact: true });
    await expect(reportDialog).toBeVisible();
    await expect(reportDialog.getByText('Select a Report', { exact: true })).toBeVisible();
    await expect(reportDialog.getByRole('combobox')).toContainText('Select an option');
    await reportDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(reportDialog).toBeHidden();
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => {
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Select All Fields/)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /Current Page/ })).toHaveAttribute('aria-checked', 'true');
    await expect(dialog.getByRole('radio', { name: /All Records/ })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeDisabled();

    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps the selected template tab and session after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(templatesUrl);
    await expect(page.getByRole('tab', { name: 'Workflow Templates', exact: true, selected: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('columnheader', { name: 'Template', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();

    await openTab(page, 'Pipeline Templates', pipelineUrl);
    await page.reload();
    await expect(page).toHaveURL(pipelineUrl);
    await expect(page.getByRole('tab', { name: 'Pipeline Templates', exact: true, selected: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('columnheader', { name: 'Template', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
