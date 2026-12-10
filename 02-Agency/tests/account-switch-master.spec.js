// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency switches to Master account
// File: account-switch-master.spec.js   |   Entry: Account menu > Organization
// Run:  npm.cmd run test:agency-switch-master -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as Agency, open the account-menu Organization
//      switcher, and check the organizations (agency selected,
//      master-account, sub-accounts) plus the search filter.
//   2. Pick the master-account organization. In the "Switch to
//      sub account" dialog, Continue as agency is the default;
//      Cancel returns to the Agency dashboard unchanged.
//   3. Continue as agency into the master workspace: the heading
//      becomes "<master> dashboard" and the sidebar shows the
//      Switch organization button for the master organization.
//      A refresh stays in the master workspace.
//   4. Use Switch organization > Return to agency to land back
//      on the Agency dashboard.
//   The same Agency email/password is used throughout; no new
//   credentials are needed and no data is changed.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const homeUrl = new URL('/', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 20_000 });

/** Open the organization switcher from the Agency account menu. */
async function openOrgSwitcher(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  return listbox;
}

/** Organization display name from a switcher option (name + type suffix). */
async function optionOrgName(option) {
  const lines = (await option.innerText()).split('\n').map(line => line.trim()).filter(Boolean);
  return (lines[0] || '').replace(/\s*(master-account|sub-account|agency)\s*$/i, '').trim();
}

/** The "Switch to sub account" confirmation dialog. */
function switchDialog(page) {
  return page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
}

/** Continue the switch dialog with the default agency access. */
async function continueAsAgency(page) {
  const dialog = switchDialog(page);
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await expect(dialog.getByRole('radio', { name: /Continue as agency/ })).toBeChecked();
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
}

/** Assert the workspace heading + switcher show the given organization. */
async function expectInOrganization(page, orgName) {
  const heading = page.getByRole('heading', { level: 1 }).first();
  await expect(heading).toContainText(orgName, { timeout: 30_000 });
  await expect(heading).toContainText(/dashboard/);
  await expect(page.getByRole('button', { name: /Switch organization/ })).toHaveAttribute(
    'aria-label', new RegExp(orgName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  );
}

/** Switch back to the Agency dashboard via Return to agency. */
async function returnToAgency(page) {
  await page.getByRole('button', { name: /Switch organization/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Current Organization', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Return to agency', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(homeUrl);
}

test.describe('Agency switches to the master account', () => {
  test.setTimeout(180_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify account switching.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test('lists organizations in the switcher and filters them by search', async ({ page }) => {
    const listbox = await openOrgSwitcher(page);
    await expect(listbox.getByText('My Organizations', { exact: true })).toBeVisible();
    await expect(listbox.getByRole('option', { name: /agency$/i }).first()).toHaveAttribute('aria-selected', 'true');
    await expect(listbox.getByRole('option', { name: /master-account/ })).toBeVisible();
    await expect.poll(async () => listbox.getByRole('option', { name: /sub-account/ }).count()).toBeGreaterThan(0);

    const search = listbox.getByPlaceholder('Search...', { exact: true });
    await expect(search).toBeEditable();
    await search.fill('PAS');
    await expect(listbox.getByRole('option', { name: /PAS.*sub-account/ })).toBeVisible();
    await expect(listbox.getByRole('option', { name: /master-account/ })).toHaveCount(0);
    await search.clear();
    await expect(listbox.getByRole('option', { name: /master-account/ })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible();
  });

  test('cancels the switch dialog and stays on the Agency dashboard', async ({ page }) => {
    const listbox = await openOrgSwitcher(page);
    await listbox.getByRole('option', { name: /master-account/ }).click();
    const dialog = switchDialog(page);
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await expect(dialog.getByRole('heading', { name: 'Switch to sub account', exact: true })).toBeVisible();
    await expect(dialog.getByText('Continue with your agency access or sign in as a user in this account.', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /Continue as agency/ })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Sign in as a user/ })).not.toBeChecked();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible();
    await expect(page).toHaveURL(homeUrl);
  });

  test('switches to the master account, survives refresh, and returns to Agency', async ({ page }) => {
    const listbox = await openOrgSwitcher(page);
    const masterOption = listbox.getByRole('option', { name: /master-account/ });
    const masterName = await optionOrgName(masterOption);
    expect(masterName).not.toBe('');
    await masterOption.click();
    await continueAsAgency(page);
    await expectInOrganization(page, masterName);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectInOrganization(page, masterName);

    await returnToAgency(page);
  });
});
