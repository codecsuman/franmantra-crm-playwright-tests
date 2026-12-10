// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Customer Billing
// File: settings-customer-billing.spec.js   |   Page: /setting?tab=customer-billing
// Run:  npm.cmd run test:agency-settings-customer-billing -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Customer Billing.
//   2. Plans tab: published plan cards with Edit plan buttons and the
//      Create customer plan wizard (open, type a draft, Close, reopen
//      to confirm the draft cleared — never save or publish).
//   3. Edit plan opens the current values; Close discards edits.
//   4. Coupons tab: coupon catalogue, Create coupon dialog draft
//      discard, and the coupon Actions menu (never Deactivate).
//   5. Sub Accounts tab: billing table, status filter, View menu,
//      search empty state, Add billing dialog (open and Cancel —
//      never Assign billing), and a row Actions menu.
//   6. Refresh keeps Customer Billing on the Plans tab.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const customerBillingUrl = new URL('/setting?tab=customer-billing', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function plansPanel(page) {
  return page.getByRole('tabpanel', { name: 'Plans', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function couponsPanel(page) {
  return page.getByRole('tabpanel', { name: 'Coupons', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function subAccountsPanel(page) {
  return page.getByRole('tabpanel', { name: 'Sub Accounts', exact: true });
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} name
 */
async function openTab(page, name) {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute('aria-selected', 'true');
}

/** @param {import('@playwright/test').Page} page */
async function openSubAccounts(page) {
  await openTab(page, 'Sub Accounts');
  await expect(subAccountsPanel(page)).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => subAccountsPanel(page).getByRole('table').locator('tbody tr').count(), { timeout: 20_000 }).toBeGreaterThan(0);
}

/** @param {import('@playwright/test').Page} page */
async function stableRowCount(page) {
  const rows = subAccountsPanel(page).getByRole('table').locator('tbody tr');
  await expect.poll(async () => {
    const first = await rows.count();
    await page.waitForTimeout(500);
    return (await rows.count()) === first;
  }, { timeout: 20_000 }).toBe(true);
  return rows.count();
}

test.describe('Agency Customer Billing Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Customer Billing.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(customerBillingUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(customerBillingUrl);
    await expect(page.getByRole('tab', { name: 'Plans', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(plansPanel(page)).toBeVisible({ timeout: 20_000 });
    await expect(plansPanel(page).getByRole('button', { name: 'Create customer plan', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows published customer plans on the Plans tab', async ({ page }) => {
    const panel = plansPanel(page);
    await expect(page.getByRole('tab', { name: 'Coupons', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Sub Accounts', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Customer plans', exact: true })).toBeVisible();
    await expect(panel.getByText('Published plans can be assigned to customer workspaces. Drafts stay internal until you publish them.', { exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: /guide Customer plan/i })).toHaveAttribute('href', 'https://docs.franmantra.com/docs/how-to/create-customer-plan');
    await expect(panel.getByRole('button', { name: 'Create customer plan', exact: true })).toBeEnabled();
    await expect(panel).toContainText(/Published/);
    await expect.poll(async () => panel.getByRole('button', { name: 'Edit plan', exact: true }).count()).toBeGreaterThan(0);
  });

  test('switches between the customer billing tabs', async ({ page }) => {
    await openTab(page, 'Coupons');
    await expect(page).toHaveURL(/sub-tab=coupons/);
    await expect(couponsPanel(page).getByRole('heading', { name: 'Coupon catalogue', exact: true })).toBeVisible();

    await openTab(page, 'Sub Accounts');
    await expect(page).toHaveURL(/sub-tab=customers/);
    await expect(subAccountsPanel(page).getByRole('heading', { name: 'Sub Account billing', exact: true })).toBeVisible();

    await openTab(page, 'Plans');
    await expect(page).toHaveURL(/tab=customer-billing/);
    await expect(plansPanel(page).getByRole('heading', { name: 'Customer plans', exact: true })).toBeVisible();
  });

  test('opens Create customer plan, shows the wizard steps and discards the draft', async ({ page }) => {
    const panel = plansPanel(page);
    await panel.getByRole('button', { name: 'Create customer plan', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /New customer plan/ })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Growth', { exact: true });
    await expect(nameInput).toBeEditable();
    await expect(nameInput).toHaveValue('');
    await expect(dialog.getByRole('spinbutton', { name: 'Customer price *', exact: true })).toBeEditable();
    await expect(dialog.getByRole('combobox', { name: 'Currency *', exact: true })).toContainText('USD');
    await expect(dialog.getByRole('combobox', { name: 'Billing frequency *', exact: true })).toContainText('Monthly');
    await expect(dialog.getByRole('button', { name: /Plan details/ })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Trial/ })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: /Workspace limits/ })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Next step', exact: true })).toBeVisible();

    await nameInput.fill('PW plan draft only');
    await dialog.getByRole('spinbutton', { name: 'Customer price *', exact: true }).fill('29');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await panel.getByRole('button', { name: 'Create customer plan', exact: true }).click();
    await expect(nameInput).toHaveValue('');
    await expect(dialog.getByRole('spinbutton', { name: 'Customer price *', exact: true })).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens Edit plan with the current values and discards unsaved edits', async ({ page }) => {
    const panel = plansPanel(page);
    await expect.poll(async () => panel.getByRole('button', { name: 'Edit plan', exact: true }).count()).toBeGreaterThan(0);
    await panel.getByRole('button', { name: 'Edit plan', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /Edit customer plan/ })).toBeVisible();

    const nameInput = dialog.getByPlaceholder('eg. Growth', { exact: true });
    await expect(nameInput).toHaveValue(/.+/);
    const originalName = await nameInput.inputValue();
    await expect(dialog.getByRole('spinbutton', { name: 'Customer price *', exact: true })).toHaveValue(/.+/);
    await expect(dialog.getByRole('button', { name: 'Next step', exact: true })).toBeVisible();

    await nameInput.fill('PW plan draft only');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(panel.getByRole('heading', { name: originalName, exact: true })).toBeVisible();
  });

  test('shows the coupon catalogue on the Coupons tab', async ({ page }) => {
    await openTab(page, 'Coupons');
    const panel = couponsPanel(page);
    await expect(panel.getByRole('heading', { name: 'Coupon catalogue', exact: true })).toBeVisible();
    await expect(panel.getByText('Empty eligibility lists mean all customer plans or subaccounts within this agency.', { exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: /guide Customer Billing Coupon/i })).toHaveAttribute('href', 'https://docs.franmantra.com/docs/how-to/manage-customer-coupons');
    await expect(panel.getByRole('button', { name: 'Create coupon', exact: true })).toBeEnabled();
    await expect(panel).toContainText(/active/);
    await expect.poll(async () => panel.getByRole('button', { name: /Actions for coupon/ }).count()).toBeGreaterThan(0);
  });

  test('opens Create coupon and discards the draft on Cancel', async ({ page }) => {
    await openTab(page, 'Coupons');
    const panel = couponsPanel(page);
    await panel.getByRole('button', { name: 'Create coupon', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /Create coupon/ })).toBeVisible();

    const codeInput = dialog.getByPlaceholder('WELCOME10', { exact: true });
    await expect(codeInput).toBeEditable();
    await expect(codeInput).toHaveValue('');
    await expect(dialog.getByRole('combobox', { name: 'Discount *', exact: true })).toContainText('Percentage');
    await expect(dialog.getByRole('spinbutton', { name: 'Value (%) *', exact: true })).toHaveValue('10');
    await expect(dialog.getByRole('combobox', { name: 'Duration *', exact: true })).toContainText('Once');
    await expect(dialog.getByRole('button', { name: 'Save coupon', exact: true })).toBeVisible();

    await codeInput.fill('PW10DRAFT');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await panel.getByRole('button', { name: 'Create coupon', exact: true }).click();
    await expect(codeInput).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a coupon actions menu without deactivating anything', async ({ page }) => {
    await openTab(page, 'Coupons');
    const panel = couponsPanel(page);
    await expect.poll(async () => panel.getByRole('button', { name: /Actions for coupon/ }).count()).toBeGreaterThan(0);
    await panel.getByRole('button', { name: /Actions for coupon/ }).first().click();
    const menu = page.getByRole('menu', { name: /Actions for coupon/ });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Edit coupon', exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Deactivate coupon', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('shows the sub-account billing table and controls', async ({ page }) => {
    await openSubAccounts(page);
    const panel = subAccountsPanel(page);
    await expect(panel.getByRole('heading', { name: 'Sub Account billing', exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: /guide Sub account billing/i })).toHaveAttribute('href', 'https://docs.franmantra.com/docs/how-to/manage-customer-subscription');
    await expect(panel.getByPlaceholder('Search customers, plans, or status...')).toBeEditable();
    await expect(panel.getByRole('combobox', { name: 'Billing status', exact: true })).toContainText('All billing statuses');
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();

    const initialCount = await stableRowCount(page);
    expect(initialCount).toBeGreaterThan(0);
    const table = panel.getByRole('table');
    for (const name of ['Sub-account', 'Current plan', 'Status', 'Access until', 'Renewal or end', 'Scheduled change', 'Actions']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(panel.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  test('shows an empty state for an unmatched sub-account search and restores the list', async ({ page }) => {
    await openSubAccounts(page);
    const panel = subAccountsPanel(page);
    const initialCount = await stableRowCount(page);
    const search = panel.getByPlaceholder('Search customers, plans, or status...');
    await search.fill('pw-no-such-customer-xyz');
    await expect(panel.getByText('No customer subscriptions found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => panel.getByRole('table').locator('tbody tr').count(), { timeout: 20_000 }).toBe(initialCount);
  });

  test('shows the billing status filter options', async ({ page }) => {
    await openSubAccounts(page);
    const status = subAccountsPanel(page).getByRole('combobox', { name: 'Billing status', exact: true });
    await status.click();
    const options = page.getByRole('listbox');
    await expect(options).toBeVisible();
    await expect(options.getByRole('option', { name: 'All billing statuses', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(options.getByRole('option', { name: 'Checkout required', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Payment attention', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Ending', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(options).toBeHidden();
  });

  test('opens the sub-accounts View menu with layout and column options', async ({ page }) => {
    await openSubAccounts(page);
    await subAccountsPanel(page).getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Customer Name', 'Plan Name', 'Status', 'Earned Access', 'Renewal Label', 'Scheduled Change']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens Add billing and cancels without assigning a plan', async ({ page }) => {
    await openSubAccounts(page);
    const panel = subAccountsPanel(page);
    await expect.poll(async () => panel.getByRole('button', { name: 'Add billing', exact: true }).count()).toBeGreaterThan(0);
    await panel.getByRole('button', { name: 'Add billing', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /Add billing for/ })).toBeVisible();
    await expect(dialog.getByText('Assign a published plan and choose when checkout is required. No charge is made by this action.', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Customer plan', exact: true })).toContainText('Choose a published plan');
    await expect(dialog.getByRole('combobox', { name: 'Customer access', exact: true })).toContainText('Require checkout now');
    await expect(dialog.getByRole('combobox', { name: 'Coupon (optional)', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Assign billing', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens a billed sub-account actions menu without changing billing', async ({ page }) => {
    await openSubAccounts(page);
    const panel = subAccountsPanel(page);
    await expect.poll(async () => panel.getByRole('button', { name: /Actions for/ }).count()).toBeGreaterThan(0);
    await panel.getByRole('button', { name: /Actions for/ }).first().click();
    const menu = page.getByRole('menu', { name: /Actions for/ });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Add billing', exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: /Check billing status/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('keeps Customer Billing on the Plans tab after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(customerBillingUrl);
    await expect(page.getByRole('tab', { name: 'Plans', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(plansPanel(page).getByRole('heading', { name: 'Customer plans', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
