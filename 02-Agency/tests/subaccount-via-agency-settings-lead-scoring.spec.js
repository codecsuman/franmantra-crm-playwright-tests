// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-lead-scoring.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Lead Scoring
// File: settings-lead-scoring.spec.js   |   Page: /setting?tab=leadScoring
// Run:  npm.cmd run test:settings-lead-scoring -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the master control, category weights, and disabled Save button.
//   2. Expand a default rule and check its points and cap, then collapse it.
//   3. Check the Custom Rules and Inactivity Penalties sections.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Lead Scoring Settings', () => { // Group all Lead Scoring checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Lead Scoring
    await openSettingsPage(page, 'leadScoring', 'Lead Scoring'); // Log in and open the tab via the helper
    await expect(page.getByRole('main').getByRole('heading', { name: 'Lead Scoring', exact: true })) // Expect the Lead Scoring heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows the scoring controls and category weights', async ({ page }) => { // Test: controls + weights
    const main = page.getByRole('main'); // The main area
    await expect(main.getByRole('switch', { name: 'Enable lead scoring', exact: true })).toBeEnabled(); // Master switch enabled
    await expect(main.getByRole('button', { name: 'Reset', exact: true })).toBeVisible(); // Reset visible
    await expect(main.getByRole('button', { name: 'Save', exact: true })).toBeDisabled(); // Save disabled until changed
    await expect(main.getByRole('heading', { name: 'How scoring works', exact: true })).toBeVisible(); // Explainer heading visible
    for (const weight of [/^Profile\s*30%$/, /^Behaviour\s*50%$/, /^Opportunity\s*20%$/]) { // Category weights
      await expect(main.getByText(weight)).toBeVisible(); // Each weight visible
    }
  });

  test('expands and collapses the points and cap controls for a default rule', async ({ page }) => { // Test: expand/collapse rule
    const defaults = page.getByRole('group').filter({ // The Default Rules group...
      has: page.getByRole('heading', { name: 'Default Rules', exact: true }), // ...identified by its heading
    });
    const expand = defaults.getByRole('button', { name: 'Expand rule', exact: true }).first(); // First Expand rule button
    await expand.click(); // Expand the rule
    await expect(defaults.getByText('Points', { exact: true })).toBeVisible(); // Points label visible
    await expect(defaults.getByText('Cap', { exact: true })).toBeVisible(); // Cap label visible
    const fields = defaults.getByRole('spinbutton'); // The numeric inputs
    await expect(fields).toHaveCount(2); // Points + Cap = two inputs
    await expect(fields.first()).toBeEditable(); // Points input editable
    await expect(fields.last()).toBeEditable(); // Cap input editable

    await defaults.getByRole('button', { name: 'Collapse rule', exact: true }).click(); // Collapse the rule
    await expect(fields).toHaveCount(0); // Inputs are gone
    await expect(expand).toBeVisible(); // Expand button is back
  });

  test('shows custom rule controls and inactivity penalty inputs', async ({ page }) => { // Test: custom rules + penalties
    const main = page.getByRole('main'); // The main area
    const custom = main.getByRole('group').filter({ // The Custom Rules group...
      has: page.getByRole('heading', { name: 'Custom Rules', exact: true }), // ...identified by its heading
    });
    await expect(custom.getByRole('button', { name: 'Add Rule', exact: true })).toBeEnabled(); // Add Rule enabled
    await expect(main.getByRole('heading', { name: 'Inactivity Penalties', exact: true })).toBeVisible(); // Penalties heading visible
    await expect(main.getByRole('spinbutton').first()).toBeEditable(); // First penalty input editable
  });
});
