// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: AI Agents
// File: master-settings-ai-agents.spec.js   |   Page: /setting?tab=ai-agents
// Run:  npm.cmd run test:agency-master-settings-ai-agents -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Conversation AI / Voice AI Agent / Knowledge Base tabs each list their
//      columns, search, create button, export and Rows per page.
//   2. A random search in each list -> "No records found"; clearing resets.
//   3. Create Conversation AI opens the agent config; Bot Settings selected,
//      Bot Goals / Bot Training disabled; name draft cancelled.
//   4. Create a Voice Agent shows its tabs and Agent Identity; draft cancelled.
//   5. Create Knowledge Base dialog discards the name when closed.
//   6. Refresh keeps AI Agents open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const agentsUrl = 'https://uat.franmantra.com/setting?tab=ai-agents';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';
const lists = [
  { tab: 'Conversation AI', create: 'Create Conversation AI', columns: ['Agent Name', 'Description', 'Status', 'Created At'] },
  { tab: 'Voice AI Agent', create: 'Create a Voice Agent', columns: ['Name', 'Description', 'Created By', 'Created At'] },
  { tab: 'Knowledge Base', create: 'Create Knowledge Base', columns: ['Name', 'Description', 'Created By', 'Created At'] },
];

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** Switch from the Agency dashboard into the master-account workspace. */
async function switchToMaster(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /Switch organization/ })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}


test.describe('Master account AI Agents Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master ai-agents via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(agentsUrl, { waitUntil: 'domcontentloaded' });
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
    // Master Cancel stays on the agent configuration page and keeps
    // the draft in the field (no navigation back, no reset), unlike
    // SubAccount. Nothing is saved either way.
    await expect(page.getByRole('heading', { name: 'Conversation Agent Configuration', exact: true })).toBeVisible();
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
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Conversation AI', exact: true })).toBeVisible();
  });
});
