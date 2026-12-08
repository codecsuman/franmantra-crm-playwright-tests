// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Plans
// File: plans.spec.js   |   Page: /setting?tab=plans
// Run:  npm.cmd run test:admin-plans -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Plans.
//   2. Check the Plans table columns (Plan Name, Amount, Created, Updated,
//      Actions), the Add/Export/View toolbar, search, total, and pagination.
//   3. Search an existing plan and an unmatched value ("No records found"),
//      then clear the search.
//   4. Open View and switch between List and Card layouts, then back to List.
//   5. Open Add, check the Create Platform Plan form, defaults, module list,
//      live preview, and the required-name validation. Close without saving
//      and confirm the draft resets.
//   6. Open a plan's View details and check Plan Details and Features & Limits.
//   7. Open Edit, check the prefilled values, discard the edit, and confirm the
//      original values return. Do not click Update Plan.
//   8. Open Delete, confirm typing DELETE enables the button, then cancel.
//   9. Refresh and confirm Plans stays open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const plansUrl = new URL('/setting?tab=plans', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) });
}

/** @param {import('@playwright/test').Page} page */
async function openFirstRowMenu(page) {
  await page.getByRole('button', { name: 'Open menu', exact: true }).first().click();
  await expect(page.getByRole('menu')).toBeVisible();
}

/** @param {import('@playwright/test').Page} page */
function createPlanDialog(page) {
  return page.getByRole('dialog', { name: 'Create Platform Plan', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function editPlanDialog(page) {
  return page.getByRole('dialog', { name: 'Edit Platform Plan', exact: true });
}

test.describe('SuperAdmin Plans', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Plans settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(plansUrl);
    await expect(page).toHaveURL(plansUrl);
    await expect(page.getByRole('heading', { name: 'Plans', exact: true, level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the Plans table, columns and toolbar', async ({ page }) => {
    for (const name of ['Plan Name', 'Amount', 'Created', 'Updated', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    for (const name of ['Add', 'Export', 'View']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(/Total\s*\d+/);
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/);
    expect(await dataRows(page).count()).toBeGreaterThan(0);
  });

  test('finds a plan by name and shows an empty state for an unmatched search', async ({ page }) => {
    const search = page.getByRole('textbox', { name: 'Search records...', exact: true });
    const planName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();

    await search.fill(planName);
    await expect(dataRows(page).first().getByRole('cell', { name: planName, exact: true })).toBeVisible({ timeout: 20_000 });

    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);

    await search.clear();
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
  });

  test('switches between list and card layouts', async ({ page }) => {
    await page.getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu');
    await expect(menu.getByText('Change layout', { exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    for (const name of ['Name', 'Amount', 'Created At', 'Updated At']) {
      await expect(menu.getByText(name, { exact: true })).toBeVisible();
    }

    await menu.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByText('Month Billing Cycle').first()).toBeVisible({ timeout: 20_000 });

    await page.getByRole('button', { name: 'View', exact: true }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('opens the Create Platform Plan form, previews the amount, and resets on close', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = createPlanDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Create Platform Plan', exact: true })).toBeVisible();

    const name = dialog.getByPlaceholder('eg. Starter Plan');
    const amount = dialog.getByPlaceholder('eg. 99');
    await expect(name).toBeEditable();
    await expect(name).toHaveValue('');
    await expect(amount).toHaveValue('0');
    await expect(dialog.getByText('Plan Interval *', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Capacity & modules', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Capacity mode *', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Included active accounts *', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Have Trial?', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Enable media storage', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Plan preview', { exact: true })).toBeVisible();
    await expect(dialog.getByText('$0.00 / month', { exact: true })).toBeVisible();

    await dialog.getByRole('combobox').last().click();
    for (const module of ['Core', 'Task', 'AI', 'Billing', 'Storage', 'Contact']) {
      await expect(page.getByRole('option', { name: module, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');

    await name.fill(`PW plan ${randomUUID()}`);
    await amount.fill('123');
    await expect(dialog.getByText('$123.00 / month', { exact: true })).toBeVisible();

    await name.fill('');
    await dialog.getByRole('button', { name: 'Create Plan', exact: true }).click();
    await expect(dialog.getByText('Plan name is required', { exact: true })).toBeVisible();

    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(name).toHaveValue('');
    await expect(amount).toHaveValue('0');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a read-only plan details view', async ({ page }) => {
    const planName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();

    const dialog = page.getByRole('dialog').last();
    await expect(dialog.getByRole('heading', { name: planName, exact: true })).toBeVisible();
    for (const heading of ['Plan Details', 'Features & Limits']) {
      await expect(dialog.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    for (const label of ['Amount', 'Billing interval', 'Included active accounts', 'Capacity mode', 'Included modules', 'Allocated Space']) {
      await expect(dialog.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Edit with the current values and discards unsaved changes', async ({ page }) => {
    const planName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    const amount = (await dataRows(page).first().getByRole('cell').nth(2).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();

    const dialog = editPlanDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Edit Platform Plan', exact: true })).toBeVisible();
    const name = dialog.getByPlaceholder('eg. Starter Plan');
    await expect(name).toHaveValue(planName);
    await expect(dialog.getByPlaceholder('eg. 99')).not.toHaveValue('');
    await expect(dialog.getByText('Apply to existing subscribers', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Update Plan', exact: true })).toBeVisible();

    await name.fill(`${planName} pw edit`);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    await expect(name).toHaveValue(planName);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(dataRows(page).first().getByRole('cell').nth(2)).toHaveText(amount, { timeout: 20_000 });
  });

  test('requires typing DELETE before a plan can be removed', async ({ page }) => {
    const planName = (await dataRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openFirstRowMenu(page);
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();

    const dialog = page.getByRole('alertdialog', { name: 'Delete Plan', exact: true });
    await expect(dialog).toBeVisible();
    const confirm = dialog.getByRole('button', { name: 'Delete', exact: true });
    await expect(confirm).toBeDisabled();
    await dialog.getByPlaceholder("Type 'DELETE' to confirm", { exact: true }).fill('DELETE');
    await expect(confirm).toBeEnabled();

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(dataRows(page).first()).toBeVisible({ timeout: 20_000 });
    await expect(dataRows(page).first()).toContainText(planName);
  });

  test('keeps Plans accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(plansUrl);
    await expect(page.getByRole('heading', { name: 'Plans', exact: true, level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
