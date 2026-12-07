// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const agentsUrl = 'https://uat.franmantra.com/setting?tab=ai-agents';
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';
const lists = [
  { tab: 'Conversation AI', create: 'Create Conversation AI', columns: ['Agent Name', 'Description', 'Status', 'Created At'] },
  { tab: 'Voice AI Agent', create: 'Create a Voice Agent', columns: ['Name', 'Description', 'Created By', 'Created At'] },
  { tab: 'Knowledge Base', create: 'Create Knowledge Base', columns: ['Name', 'Description', 'Created By', 'Created At'] },
];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount AI Agents Settings', () => {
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
    await page.locator('a[href="/setting?tab=ai-agents"]').click();
    await expect(page).toHaveURL(agentsUrl);
    await expect(page.getByRole('tab', { name: 'Conversation AI', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
  });

  for (const { tab, create, columns } of lists) {
    test(`shows the ${tab} list and controls`, async ({ page }) => {
      await page.getByRole('tab', { name: tab, exact: true }).click();
      const panel = page.getByRole('tabpanel', { name: tab, exact: true });
      await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true');
      await expect(panel.getByPlaceholder('Search records...')).toBeEditable();
      await expect(panel.getByRole('button', { name: create, exact: true })).toBeEnabled();
      for (const column of columns) {
        await expect(panel.getByRole('columnheader', { name: column, exact: true })).toBeVisible();
      }
      await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
      await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
    });
  }

  test('searches for unmatched records in each AI list', async ({ page }) => {
    for (const { tab } of lists) {
      await page.getByRole('tab', { name: tab, exact: true }).click();
      const panel = page.getByRole('tabpanel', { name: tab, exact: true });
      const search = panel.getByPlaceholder('Search records...');
      await search.fill(`pw-no-match-${randomUUID()}`);
      await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 });
      await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
      await search.clear();
      await expect(search).toHaveValue('');
    }
  });

  test('opens conversation bot settings and cancels an unsaved name', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Conversation AI', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Conversation Agent Configuration', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('tab', { name: 'Bot Settings', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Bot Goals', exact: true })).toBeDisabled();
    await expect(page.getByRole('tab', { name: 'Bot Training', exact: true })).toBeDisabled();
    await page.getByPlaceholder('Enter bot name', { exact: true }).fill(`PW unsaved ${randomUUID()}`);
    await expect(page.getByRole('button', { name: 'Off Turn off Conversation AI', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Suggestive Suggests prompts within chat window', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Auto Pilot Bot replies automatically based on trained data', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page).toHaveURL(agentsUrl);
    await expect(page.getByRole('button', { name: 'Create Conversation AI', exact: true })).toBeVisible();
  });

  test('opens voice agent configuration and cancels', async ({ page }) => {
    await page.getByRole('tab', { name: 'Voice AI Agent', exact: true }).click();
    await page.getByRole('button', { name: 'Create a Voice Agent', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Create Voice Agent', exact: true })).toBeVisible({ timeout: 20_000 });
    for (const tab of ['Behavior', 'Voice', 'Knowledge', 'Routing & Handoff', 'Business Hours', 'Post-call', 'Analytics']) {
      await expect(page.getByRole('tab', { name: tab, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('heading', { name: 'Agent Identity', exact: true })).toBeVisible();
    await page.getByPlaceholder('e.g., Front Desk Support', { exact: true }).fill(`PW unsaved ${randomUUID()}`);
    await expect(page.getByRole('combobox', { name: 'LLM Model *', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page).toHaveURL(agentsUrl);
    await expect(page.getByRole('tab', { name: 'Voice AI Agent', exact: true })).toBeVisible();
  });

  test('discards an unsaved knowledge base form', async ({ page }) => {
    await page.getByRole('tab', { name: 'Knowledge Base', exact: true }).click();
    await page.getByRole('button', { name: 'Create Knowledge Base', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Knowledge Base', exact: true });
    const name = dialog.getByPlaceholder('eg . Knowledge Base', { exact: true });
    await name.fill(`PW unsaved ${randomUUID()}`);
    await expect(dialog.getByRole('textbox')).toHaveCount(2);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Create Knowledge Base', exact: true }).click();
    await expect(name).toHaveValue('');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  });

  test('keeps AI settings accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(agentsUrl);
    await expect(page.getByRole('tab', { name: 'Conversation AI', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
    await expect(page.getByRole('button', { name: 'Create Conversation AI', exact: true })).toBeVisible();
  });
});
