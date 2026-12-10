// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Lead Scoring
// File: master-settings-lead-scoring.spec.js   |   Page: /setting?tab=leadScoring
// Run:  npm.cmd run test:agency-master-settings-lead-scoring -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the master control, category weights, and disabled Save button.
//   2. Expand a default rule and check its points and cap, then collapse it.
//   3. Check the Custom Rules and Inactivity Penalties sections.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';


const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';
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


test.describe('Master account Lead Scoring Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master lead-scoring via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(new URL('/setting?tab=leadScoring', baseUrl).href, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('main').getByRole('heading', { name: 'Lead Scoring', exact: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the scoring controls and category weights', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('switch', { name: 'Enable lead scoring', exact: true })).toBeEnabled();
    await expect(main.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await expect(main.getByRole('heading', { name: 'How scoring works', exact: true })).toBeVisible();
    for (const weight of [/^Profile\s*30%$/, /^Behaviour\s*50%$/, /^Opportunity\s*20%$/]) {
      await expect(main.getByText(weight)).toBeVisible();
    }
  });

  test('expands and collapses the points and cap controls for a default rule', async ({ page }) => {
    const defaults = page.getByRole('group').filter({
      has: page.getByRole('heading', { name: 'Default Rules', exact: true }),
    });
    const expand = defaults.getByRole('button', { name: 'Expand rule', exact: true }).first();
    test.skip(await expand.isDisabled(), 'Lead scoring is disabled in Master, so rule editors are locked.');
    await expand.click();
    await expect(defaults.getByText('Points', { exact: true })).toBeVisible();
    await expect(defaults.getByText('Cap', { exact: true })).toBeVisible();
    const fields = defaults.getByRole('spinbutton');
    await expect(fields).toHaveCount(2);
    await expect(fields.first()).toBeEditable();
    await expect(fields.last()).toBeEditable();

    await defaults.getByRole('button', { name: 'Collapse rule', exact: true }).click();
    await expect(fields).toHaveCount(0);
    await expect(expand).toBeVisible();
  });

  test('shows custom rule controls and inactivity penalty inputs', async ({ page }) => {
    const main = page.getByRole('main');
    const custom = main.getByRole('group').filter({
      has: page.getByRole('heading', { name: 'Custom Rules', exact: true }),
    });
    // Lead scoring is off in Master, so Add Rule is locked.
    await expect(custom.getByRole('button', { name: 'Add Rule', exact: true })).toBeDisabled();
    await expect(main.getByRole('heading', { name: 'Inactivity Penalties', exact: true })).toBeVisible();
    await expect(main.getByRole('spinbutton').first()).toBeVisible();
  });
});
