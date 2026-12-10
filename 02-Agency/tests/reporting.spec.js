// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Reporting
// File: reporting.spec.js   |   Page: / (Agency dashboard > Reporting)
// Run:  npm.cmd run test:agency-reporting -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Reporting (the Agency dashboard).
//   2. Check the heading, description, Network Overview and Stripe Financials
//      tabs, the franchise selector, date range, Refresh, KPI cards, franchise
//      comparison table, chart sections, and pagination.
//   3. Switch to Stripe Financials and back to Network Overview.
//   4. Open the date range picker, pick a quick range, Cancel, and confirm the
//      range did not change.
//   5. Filter by one franchise (reporting count and table shrink), then reset
//      to All franchises.
//   6. Expand View daily counts, View all source counts, and View all pipeline
//      stages and confirm each detail table, then collapse.
//   7. Refresh the network dashboard and confirm the report stays.
//   8. Refresh the browser and confirm the dashboard and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const agencyHomeUrl = new URL('/', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const comparisonColumns = [
  'Franchise',
  'New contacts',
  'New opportunities',
  'Open now',
  'Estimated value now',
  'Overdue tasks now',
  'Ownership / source flags',
];

const reportSections = ['Needs attention', 'Franchise comparison', 'Demand over time', 'Acquisition sources', 'Open pipeline stages'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function dashboardHeading(page) {
  return page.getByRole('heading', { name: 'Agency dashboard', exact: true, level: 1 });
}

/** @param {import('@playwright/test').Page} page */
function networkTab(page) {
  return page.getByRole('tab', { name: 'Network Overview', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function networkHeading(page) {
  return page.getByRole('heading', { name: 'Network Overview', exact: true, level: 2 });
}

/** @param {import('@playwright/test').Page} page */
function franchiseSelect(page) {
  return page.getByRole('combobox', { name: 'Franchise', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function dateRangeButton(page) {
  return page.getByRole('button', { name: /\w{3} \d{1,2}, \d{4} - \w{3} \d{1,2}, \d{4}/ }).first();
}

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('table').first().locator('tbody tr');
}

test.describe('Agency Reporting', () => {
  test.setTimeout(120_000);
  test.skip(!email || !password, 'Set Agency UAT credentials to test the Reporting dashboard.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(agencyHomeUrl);
    await expect(page).toHaveURL(agencyHomeUrl);
    await expect(dashboardHeading(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('table').first()).toBeVisible({ timeout: 30_000 });
    await expect.poll(async () => dataRows(page).count(), { timeout: 30_000 }).toBeGreaterThan(0);
  });

  test('shows the Agency dashboard report shell, controls, KPIs and sections', async ({ page }) => {
    await expect(page.getByText('Understand growth and follow up across your franchise network.', { exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('button', { name: 'Reporting', exact: true })).toBeVisible();

    await expect(networkTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Stripe Financials', exact: true })).toHaveAttribute('aria-selected', 'false');
    await expect(networkHeading(page)).toBeVisible();
    await expect(page.getByText(/reporting · /)).toBeVisible();

    await expect(franchiseSelect(page)).toContainText('All franchises');
    await expect(dateRangeButton(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Refresh network dashboard', exact: true })).toBeEnabled();

    const main = page.getByRole('main');
    for (const pattern of [/new contacts/i, /new opportunities/i, /open opportunities/i, /estimated pipeline/i, /overdue crm tasks/i]) {
      await expect(main).toContainText(pattern);
    }
    for (const name of reportSections) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }

    for (const name of comparisonColumns) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByText(/results · Page 1 of 1/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Previous page', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();

    for (const name of ['View daily counts', 'View all source counts', 'View all pipeline stages']) {
      await expect(page.getByText(name, { exact: true })).toBeVisible();
    }
  });

  test('switches to Stripe Financials and back to Network Overview', async ({ page }) => {
    const stripeTab = page.getByRole('tab', { name: 'Stripe Financials', exact: true });
    await stripeTab.click();
    await expect(stripeTab).toHaveAttribute('aria-selected', 'true');
    await expect(networkTab(page)).toHaveAttribute('aria-selected', 'false');
    await expect(networkHeading(page)).toBeHidden();

    await networkTab(page).click();
    await expect(networkTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(stripeTab).toHaveAttribute('aria-selected', 'false');
    await expect(networkHeading(page)).toBeVisible();
  });

  test('opens and cancels the date range picker without changing the range', async ({ page }) => {
    const range = dateRangeButton(page);
    const before = (await range.innerText()).trim();
    await range.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    for (const name of ['Today', 'Yesterday', 'Last 7 days', 'Last 14 days', 'Last 30 days', 'This Week', 'Last Week', 'This Month', 'Last Month']) {
      await expect(dialog.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Update', exact: true })).toBeVisible();

    await dialog.getByRole('button', { name: 'Last 7 days', exact: true }).click();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(range).toHaveText(before);
  });

  test('filters by one franchise and resets to All franchises', async ({ page }) => {
    const select = franchiseSelect(page);
    const initialRows = await dataRows(page).count();
    expect(initialRows).toBeGreaterThan(1);

    await select.click();
    const options = page.getByRole('option');
    await expect(options.first()).toContainText('All franchises');
    expect(await options.count()).toBeGreaterThan(1);
    const optionName = (await options.nth(1).innerText()).trim();
    expect(optionName).not.toBe('');
    await options.nth(1).click();

    await expect(select).toContainText(optionName);
    await expect(page.getByText(/1 of 1 reporting ·/)).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count(), { timeout: 20_000 }).toBe(1);

    await select.click();
    await page.getByRole('option', { name: 'All franchises', exact: true }).click();
    await expect(select).toContainText('All franchises');
    await expect.poll(async () => dataRows(page).count(), { timeout: 20_000 }).toBe(initialRows);
  });

  test('expands the daily, source and pipeline detail tables', async ({ page }) => {
    const details = [
      { summary: 'View daily counts', columns: ['Date', 'New contacts', 'New opportunities'] },
      { summary: 'View all source counts', columns: ['Source', 'Contacts', 'Opportunities'] },
      { summary: 'View all pipeline stages', columns: ['Franchise / pipeline', 'Stage', 'Open'] },
    ];

    for (const { summary, columns } of details) {
      const control = page.getByText(summary, { exact: true });
      const container = control.locator('xpath=ancestor::details[1]');
      const table = container.getByRole('table');
      await expect(table).toBeHidden();

      await control.click();
      await expect(table).toBeVisible();
      await expect.poll(async () => table.locator('tbody tr').count()).toBeGreaterThan(0);
      for (const name of columns) {
        await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
      }

      await control.click();
      await expect(table).toBeHidden();
    }
  });

  test('refreshes the network dashboard without losing the report', async ({ page }) => {
    await page.getByRole('button', { name: 'Refresh network dashboard', exact: true }).click();
    await expect(page).toHaveURL(agencyHomeUrl);
    await expect(dashboardHeading(page)).toBeVisible({ timeout: 20_000 });
    await expect(networkHeading(page)).toBeVisible();
    await expect(page.getByRole('table').first()).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count(), { timeout: 20_000 }).toBeGreaterThan(0);
  });

  test('keeps the Agency reporting dashboard and session after reload', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(agencyHomeUrl);
    await expect(dashboardHeading(page)).toBeVisible({ timeout: 30_000 });
    await expect(networkTab(page)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('table').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
