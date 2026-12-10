// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Operations
// File: settings-operations.spec.js   |   Page: /setting?tab=operations
// Run:  npm.cmd run test:admin-operations -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Operations.
//   2. Check the heading, description, Refresh, the Queue, Status, and Look up
//      by selectors, the lookup field and Apply, and the empty state.
//   3. Open Queue and confirm Workflow and schedule admissions, Inbox
//      notifications, and Internal events; pick each one.
//   4. Open Status and confirm Open failures, Needs attention, Retrying or
//      processing, Dismissed, and Recovered after review; pick each one.
//   5. Switch Look up by between Workspace ID (24 characters) and Record ID
//      (24 or 64 characters) and confirm the label and field change.
//   6. Apply an invalid and a valid Workspace ID and Record ID to see the
//      length validation message appear and clear. Nothing is created.
//   7. Use Refresh and confirm the page, URL, and filter stay.
//   8. Refresh the browser and confirm the page, session, and default filters.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const operationsUrl = new URL('/setting?tab=operations', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const queueOptions = ['Workflow and schedule admissions', 'Inbox notifications', 'Internal events'];
const statusOptions = ['Open failures', 'Needs attention', 'Retrying or processing', 'Dismissed', 'Recovered after review'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function operationsHeading(page) {
  return page.getByRole('heading', { name: 'Operations', exact: true, level: 1 });
}

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function comboboxes(page) {
  return page.getByRole('main').getByRole('combobox');
}

/** @param {import('@playwright/test').Page} page */
function lookupInput(page) {
  return page.locator('#operations-filter-id');
}

/** @param {import('@playwright/test').Page} page */
function lookupLabel(page) {
  return page.locator('label[for="operations-filter-id"]');
}

/** @param {import('@playwright/test').Page} page */
function applyButton(page) {
  return page.getByRole('button', { name: 'Apply', exact: true });
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} combobox
 * @param {string} name
 */
async function chooseOption(page, combobox, name) {
  await combobox.click();
  await page.getByRole('option', { name, exact: true }).click();
}

test.describe('SuperAdmin Operations', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Operations settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(operationsUrl);
    await expect(page).toHaveURL(operationsUrl);
    await expect(operationsHeading(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('No operations match these filters.', { exact: true })).toBeVisible();
  });

  test('shows the Operations page, controls and empty state', async ({ page }) => {
    await page.getByRole('button', { name: 'Page information', exact: true }).click();
    await expect(page.getByText('Review workflow, notification, and internal event failures across workspaces.', { exact: true })).toBeVisible();
    await expect(settingsSidebar(page).getByText('Operations', { exact: true })).toBeVisible();

    await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled();
    await expect(comboboxes(page)).toHaveCount(3);
    await expect(comboboxes(page).nth(0)).toContainText('Workflow and schedule admissions');
    await expect(comboboxes(page).nth(1)).toContainText('Open failures');
    await expect(page.locator('#operations-filter-mode')).toContainText('Workspace ID');
    await expect(lookupLabel(page)).toHaveText('Workspace ID');
    await expect(lookupInput(page)).toHaveValue('');
    await expect(lookupInput(page)).toHaveAttribute('maxlength', '24');
    await expect(applyButton(page)).toBeEnabled();
    await expect(page.getByText('No operations match these filters.', { exact: true })).toBeVisible();
  });

  test('lists the queue options and updates the selected queue', async ({ page }) => {
    const queue = comboboxes(page).nth(0);
    await queue.click();
    for (const name of queueOptions) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('option', { name: 'Inbox notifications', exact: true }).click();
    await expect(queue).toContainText('Inbox notifications');

    await chooseOption(page, queue, 'Internal events');
    await expect(queue).toContainText('Internal events');

    await chooseOption(page, queue, 'Workflow and schedule admissions');
    await expect(queue).toContainText('Workflow and schedule admissions');
    await expect(page.getByText('No operations match these filters.', { exact: true })).toBeVisible();
  });

  test('lists the status options and updates the selected status', async ({ page }) => {
    const status = comboboxes(page).nth(1);
    await status.click();
    for (const name of statusOptions) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');

    for (const name of statusOptions) {
      await chooseOption(page, status, name);
      await expect(status).toContainText(name);
    }
    await chooseOption(page, status, 'Open failures');
    await expect(status).toContainText('Open failures');
  });

  test('switches the lookup between Workspace ID and Record ID', async ({ page }) => {
    const mode = page.locator('#operations-filter-mode');
    await expect(lookupLabel(page)).toHaveText('Workspace ID');
    await expect(lookupInput(page)).toHaveAttribute('maxlength', '24');

    await mode.click();
    for (const name of ['Workspace ID', 'Record ID']) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('option', { name: 'Record ID', exact: true }).click();
    await expect(lookupLabel(page)).toHaveText('Record ID');
    await expect(lookupInput(page)).toHaveAttribute('maxlength', '64');

    await mode.click();
    await page.getByRole('option', { name: 'Workspace ID', exact: true }).click();
    await expect(lookupLabel(page)).toHaveText('Workspace ID');
    await expect(lookupInput(page)).toHaveAttribute('maxlength', '24');
  });

  test('validates the workspace ID length', async ({ page }) => {
    const input = lookupInput(page);

    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(page.getByText('Enter a 24-character workspace ID.', { exact: true })).toHaveCount(0);

    await input.fill('not-a-valid-id');
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Enter a 24-character workspace ID.', { exact: true })).toBeVisible();

    await input.fill('0123456789abcdef01234567');
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(page.getByText('Enter a 24-character workspace ID.', { exact: true })).toHaveCount(0);
    await expect(page.getByText('No operations match these filters.', { exact: true })).toBeVisible();
  });

  test('validates the record ID length', async ({ page }) => {
    const mode = page.locator('#operations-filter-mode');
    await mode.click();
    await page.getByRole('option', { name: 'Record ID', exact: true }).click();
    const input = lookupInput(page);

    await input.fill('abc');
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Enter a 24- or 64-character record ID.', { exact: true })).toBeVisible();

    await input.fill('z'.repeat(24));
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'true');

    await input.fill('0123456789abcdef01234567');
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(page.getByText('Enter a 24- or 64-character record ID.', { exact: true })).toHaveCount(0);

    await input.fill('0123456789abcdef'.repeat(4));
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  test('refreshes without losing the page or the filter', async ({ page }) => {
    const input = lookupInput(page);
    await input.fill('0123456789abcdef01234567');
    await applyButton(page).click();
    await expect(input).toHaveAttribute('aria-invalid', 'false');

    await page.getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(page).toHaveURL(operationsUrl);
    await expect(operationsHeading(page)).toBeVisible();
    await expect(input).toHaveValue('0123456789abcdef01234567');
    await expect(page.getByText('No operations match these filters.', { exact: true })).toBeVisible();
  });

  test('keeps the Operations page and session after reload', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(operationsUrl);
    await expect(operationsHeading(page)).toBeVisible({ timeout: 20_000 });
    await expect(comboboxes(page).nth(0)).toContainText('Workflow and schedule admissions');
    await expect(comboboxes(page).nth(1)).toContainText('Open failures');
    await expect(page.locator('#operations-filter-mode')).toContainText('Workspace ID');
    await expect(lookupInput(page)).toHaveValue('');
    await expect(lookupInput(page)).toHaveAttribute('aria-invalid', 'false');
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
