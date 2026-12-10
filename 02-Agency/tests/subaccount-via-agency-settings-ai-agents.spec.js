// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-ai-agents.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: AI Agents
// File: settings-ai-agents.spec.js   |   Page: /setting?tab=ai-agents
// Run:  npm.cmd run test:settings-ai-agents -- --headed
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
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name strings
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const agentsUrl = 'https://uat.franmantra.com/setting?tab=ai-agents'; // AI Agents settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env
const lists = [ // The three AI lists to check, with their create button and columns
  { tab: 'Conversation AI', create: 'Create Conversation AI', columns: ['Agent Name', 'Description', 'Status', 'Created At'] }, // Conversation AI list
  { tab: 'Voice AI Agent', create: 'Create a Voice Agent', columns: ['Name', 'Description', 'Created By', 'Created At'] }, // Voice AI list
  { tab: 'Knowledge Base', create: 'Create Knowledge Base', columns: ['Name', 'Description', 'Created By', 'Created At'] }, // Knowledge Base list
];

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount AI Agents Settings', () => { // Group all AI Agents checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open AI Agents
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.locator('a[href="/setting?tab=ai-agents"]').click(); // 7) Click the AI Agents link
    await expect(page).toHaveURL(agentsUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Conversation AI', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // 9) Conversation AI selected
  });

  for (const { tab, create, columns } of lists) { // For each AI list...
    test(`shows the ${tab} list and controls`, async ({ page }) => { // Test: list + controls per tab
      await page.getByRole('tab', { name: tab, exact: true }).click(); // Open this tab
      const panel = page.getByRole('tabpanel', { name: tab, exact: true }); // Its panel
      await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true'); // Tab is selected
      await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search editable
      await expect(panel.getByRole('button', { name: create, exact: true })).toBeEnabled(); // Create button enabled
      for (const column of columns) { // For each column
        await expect(panel.getByRole('columnheader', { name: column, exact: true })).toBeVisible(); // Column visible
      }
      await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
      await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    });
  }

  test('searches for unmatched records in each AI list', async ({ page }) => { // Test: empty search per list
    for (const { tab } of lists) { // For each AI list...
      await page.getByRole('tab', { name: tab, exact: true }).click(); // Open this tab
      const panel = page.getByRole('tabpanel', { name: tab, exact: true }); // Its panel
      const search = panel.getByPlaceholder('Search records...'); // Its search box
      await search.fill(`pw-no-match-${randomUUID()}`); // Search for a unique string
      await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
      await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
      await search.clear(); // Clear the search
      await expect(search).toHaveValue(''); // Search box is empty
    }
  });

  test('opens conversation bot settings and cancels an unsaved name', async ({ page }) => { // Test: conversation config
    await page.getByRole('button', { name: 'Create Conversation AI', exact: true }).click(); // Open the conversation config
    await expect(page.getByRole('heading', { name: 'Conversation Agent Configuration', exact: true })).toBeVisible({ timeout: 20_000 }); // Config heading visible
    await expect(page.getByRole('tab', { name: 'Bot Settings', exact: true })).toHaveAttribute('aria-selected', 'true'); // Bot Settings selected
    await expect(page.getByRole('tab', { name: 'Bot Goals', exact: true })).toBeDisabled(); // Bot Goals disabled
    await expect(page.getByRole('tab', { name: 'Bot Training', exact: true })).toBeDisabled(); // Bot Training disabled
    const botDraft = `PW unsaved ${randomUUID()}`; // Draft bot name
    await page.getByPlaceholder('Enter bot name', { exact: true }).fill(botDraft); // Type a draft name
    await expect(page.getByRole('button', { name: 'Off Turn off Conversation AI', exact: true })).toBeVisible(); // Off option visible
    await expect(page.getByRole('button', { name: 'Suggestive Suggests prompts within chat window', exact: true })).toBeVisible(); // Suggestive option visible
    await expect(page.getByRole('button', { name: 'Auto Pilot Bot replies automatically based on trained data', exact: true })).toBeVisible(); // Auto Pilot option visible
    await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(page.getByPlaceholder('Enter bot name', { exact: true })).toHaveValue(botDraft); // Cancel keeps the draft on the config page
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible(); // The config page is still open
  });

  test('opens voice agent configuration and cancels', async ({ page }) => { // Test: voice config
    await page.getByRole('tab', { name: 'Voice AI Agent', exact: true }).click(); // Open Voice AI Agent
    await page.getByRole('button', { name: 'Create a Voice Agent', exact: true }).click(); // Open the voice config
    await expect(page.getByRole('heading', { name: 'Create Voice Agent', exact: true })).toBeVisible({ timeout: 20_000 }); // Heading visible
    for (const tab of ['Behavior', 'Voice', 'Knowledge', 'Routing & Handoff', 'Business Hours', 'Post-call', 'Analytics']) { // Voice config tabs
      await expect(page.getByRole('tab', { name: tab, exact: true })).toBeVisible(); // Each tab visible
    }
    await expect(page.getByRole('heading', { name: 'Agent Identity', exact: true })).toBeVisible(); // Agent Identity heading visible
    await page.getByPlaceholder('e.g., Front Desk Support', { exact: true }).fill(`PW unsaved ${randomUUID()}`); // Type a draft name
    await expect(page.getByRole('combobox', { name: 'LLM Model *', exact: true })).toBeVisible(); // LLM Model dropdown visible
    await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(page).toHaveURL(agentsUrl); // Back on the agents URL
    await expect(page.getByRole('tab', { name: 'Voice AI Agent', exact: true })).toBeVisible(); // Tab still visible
  });

  test('discards an unsaved knowledge base form', async ({ page }) => { // Test: knowledge base discard
    await page.getByRole('tab', { name: 'Knowledge Base', exact: true }).click(); // Open Knowledge Base
    await page.getByRole('button', { name: 'Create Knowledge Base', exact: true }).click(); // Open the dialog
    const dialog = page.getByRole('dialog', { name: 'Create Knowledge Base', exact: true }); // The dialog
    const name = dialog.getByPlaceholder('eg . Knowledge Base', { exact: true }); // Name field
    await name.fill(`PW unsaved ${randomUUID()}`); // Type a draft name
    await expect(dialog.getByRole('textbox')).toHaveCount(2); // Two text inputs exist
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog closes
    await page.getByRole('button', { name: 'Create Knowledge Base', exact: true }).click(); // Reopen the dialog
    await expect(name).toHaveValue(''); // Draft name discarded
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the dialog
  });

  test('keeps AI settings accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(agentsUrl); // Still on the agents URL
    await expect(page.getByRole('tab', { name: 'Conversation AI', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // Conversation AI selected
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
    await expect(page.getByRole('button', { name: 'Create Conversation AI', exact: true })).toBeVisible(); // Create button visible
  });
});
