// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const domainUrl = 'https://uat.franmantra.com/setting?tab=domain';
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Domain Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto('https://uat.franmantra.com/login');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.locator('a[href="/setting?tab=domain"]').click();
    await expect(page).toHaveURL(domainUrl);
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows domain columns and list controls', async ({ page }) => {
    for (const name of ['Root Domain', 'Hosts', 'Domain Type', 'Target Website', 'Provisioning', 'Verified At', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('searches for an unmatched domain', async ({ page }) => {
    await page.getByPlaceholder('Search records...').fill(`pw-${randomUUID()}.invalid`);
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await page.getByPlaceholder('Search records...').clear();
    await expect(page.getByPlaceholder('Search records...')).toHaveValue('');
  });

  test('requires a target website for a website domain', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Custom Domain', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: /^Website Domain Serve/ }).click();
    await expect(dialog.getByRole('combobox')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Brand Domain Use this host as the main CRM and app domain for this business.', exact: true }).click();
    await expect(dialog.getByRole('combobox')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the brand host step and returns to domain type selection', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Enter Host', exact: true })).toBeVisible();
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toBeEditable();
    await expect(dialog.getByRole('button', { name: 'Request Domain', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('closes an unsaved host and starts the wizard at domain selection', async ({ page }) => {
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await dialog.getByPlaceholder('example.com', { exact: true }).fill('playwright.example.com');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click();
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('keeps domain settings accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(domainUrl);
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
