// @ts-check
import { test, expect } from '@playwright/test';

const homeUrl = 'https://uat.franmantra.com/';
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';
const dashboardName = 'PAS Digital Technology dashboard';
const dateRangeName = /^[A-Z][a-z]{2} \d{1,2}, \d{4} - [A-Z][a-z]{2} \d{1,2}, \d{4}$/;

// Authentication runs in each isolated browser context.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('PAS Digital Technology dashboard', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto(`${homeUrl}login`);
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test('loads the correct user, organization and module navigation', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
    await expect(page.getByRole('button', {
      name: 'Switch organization, current organization: PAS Digital Technology', exact: true,
    })).toBeVisible();

    const navigation = page.getByRole('navigation');
    for (const [name, href] of Object.entries({
      Dashboard: '/', Accounts: '/accounts', Contacts: '/contacts', Workflow: '/workflow',
      Pipeline: '/pipeline', Tasks: '/tasks', Calendar: '/calendar', Reports: '/reports',
    })) {
      const link = navigation.getByRole('link', { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
    }
  });

  test('displays KPI summaries and the three insight sections', async ({ page }) => {
    const indicators = page.getByRole('region', { name: 'Key performance indicators', exact: true });
    for (const label of ['Total leads', 'Winning deals', 'Open sales value', 'Win rate']) {
      await expect(indicators.getByText(label, { exact: true })).toBeVisible();
    }
    for (const name of ['What is happening?', 'Where is the problem?', 'Why is it happening?']) {
      await expect(page.getByRole('region', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('heading', { name: 'New Opportunity Status', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Opportunity Source Report', exact: true })).toBeVisible();
  });

  test('switches opportunity status between donut and bar charts', async ({ page }) => {
    const section = page.getByRole('region', { name: 'What is happening?', exact: true });
    await section.getByRole('tab', { name: 'Donut', exact: true }).click();
    await expect(section.getByRole('tab', { name: 'Donut', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(section.getByRole('tabpanel', { name: 'Donut', exact: true })).toBeVisible();
    await section.getByRole('tab', { name: 'Bar Chart', exact: true }).click();
    await expect(section.getByRole('tab', { name: 'Bar Chart', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(section.getByRole('tabpanel', { name: 'Bar Chart', exact: true })).toBeVisible();
  });

  test('cancels a date range edit and preserves the displayed range', async ({ page }) => {
    const rangeButton = page.getByRole('main').getByRole('button', { name: dateRangeName });
    const originalRange = await rangeButton.innerText();
    await rangeButton.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Yesterday', exact: true }).click();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(rangeButton).toHaveText(originalRange);
  });

  test('applies a different reporting window', async ({ page }) => {
    const rangeButton = page.getByRole('main').getByRole('button', { name: dateRangeName });
    const originalRange = await rangeButton.innerText();
    await rangeButton.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Yesterday', exact: true }).click();
    await dialog.getByRole('button', { name: 'Update', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(rangeButton).not.toHaveText(originalRange);
    await expect(page.getByRole('region', { name: 'Key performance indicators', exact: true })).toBeVisible();
  });

  test('opens card settings and closes them without saving', async ({ page }) => {
    await page.getByRole('button', { name: 'Manage cards', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Manage dashboard cards', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Available cards', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'New Opportunity Status', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible();
  });

  test('opens Contacts and returns to the dashboard', async ({ page }) => {
    const navigation = page.getByRole('navigation');
    await navigation.getByRole('link', { name: 'Contacts', exact: true }).click();
    await expect(page).toHaveURL(`${homeUrl}contacts`);
    await navigation.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page).toHaveURL(homeUrl);
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('keeps the signed-in dashboard available after refresh', async ({ page }) => {
    await page.reload();
    await expect(page.getByRole('heading', { name: dashboardName, exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
    await expect(page).toHaveURL(homeUrl);
  });
});
