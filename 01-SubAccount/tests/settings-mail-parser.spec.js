// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const parserUrl = 'https://uat.franmantra.com/setting?tab=parser';
const builderUrl = 'https://uat.franmantra.com/parser/builder';
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

async function openBuilder(page) {
  await page.getByRole('button', { name: 'Create Parser', exact: true }).click();
  await expect(page).toHaveURL(builderUrl);
  await expect(page.getByRole('heading', { name: 'Create New Parser', exact: true })).toBeVisible({ timeout: 20_000 });
}

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Mail Parser Settings', () => {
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
    await page.locator('a[href="/setting?tab=parser"]').click();
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows parser columns and list controls', async ({ page }) => {
    for (const name of ['Name', 'Identifier', 'Priority', 'Source', 'Status', 'Created At', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty result for an unmatched parser', async ({ page }) => {
    await page.getByPlaceholder('Search records...').fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await page.getByPlaceholder('Search records...').clear();
    await expect(page.getByPlaceholder('Search records...')).toHaveValue('');
  });

  test('opens the builder and returns to the parser list', async ({ page }) => {
    await openBuilder(page);
    await expect(page.getByPlaceholder('eg. Franmantra Leads', { exact: true })).toBeEditable();
    await expect(page.getByPlaceholder('eg. franmantra-leads-124', { exact: true })).toBeEditable();
    await expect(page.getByRole('spinbutton', { name: 'eg. 1-100', exact: true })).toBeEditable();
    await expect(page.getByRole('switch', { name: 'Published', exact: true })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Parser Notifications', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Parsed Fields', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Mail Parser', exact: true }).click();
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible();
  });

  test('requires a parser name and identifier', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Create Parser', exact: true }).click();
    await expect(page.getByText('Parser name is required', { exact: true })).toBeVisible();
    await expect(page.getByText('Identifier is required', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(builderUrl);
  });

  test('switches between a custom source and source selection', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Enter a custom source', exact: true }).click();
    await page.getByPlaceholder('eg. form', { exact: true }).fill('Playwright form');
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Choose from Sources', exact: true }).click();
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('eg. form', { exact: true })).toBeHidden();
  });

  test('edits sample email content within the unsaved builder', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const content = 'Name: Playwright Lead\nEmail: playwright@example.com';
    await page.getByPlaceholder('Paste your email content here...', { exact: true }).fill(content);
    await page.getByRole('button', { name: 'Save Content', exact: true }).click();
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toHaveValue(content);
  });

  test('cancels edits to the sample email content', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const content = page.getByPlaceholder('Paste your email content here...', { exact: true });
    const original = await content.inputValue();
    await content.fill('Unsaved Playwright email');
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(content).toHaveValue(original);
  });

  test('keeps Mail Parser accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
