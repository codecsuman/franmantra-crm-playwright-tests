// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency switches to a Sub Account
// File: account-switch-subaccount.spec.js   |   Entry: Sub Accounts > Login as / Organization switcher
// Run:  npm.cmd run test:agency-switch-subaccount -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as Agency, open Sub Accounts (/business), open a
//      row's menu and choose Login as. The "Switch to sub account"
//      dialog defaults to Continue as agency; Cancel dismisses it
//      and changes nothing.
//   2. Switch into a sub-account workspace with Continue as
//      agency (via Login as, and via the account-menu
//      Organization switcher): the heading becomes
//      "<sub-account> dashboard" and the sidebar Switch
//      organization button names the sub-account.
//   3. In the workspace, Switch organization opens the Current
//      Organization dialog (search + organization buttons +
//      Return to agency). Return to agency lands back on the
//      Agency dashboard.
//   4. Sign in as a user: picking that radio requires choosing a
//      user (Continue stays disabled until one is picked), then
//      Continue lands in the same sub-account workspace; return
//      to agency the same way.
//   The same Agency email/password is used throughout and no
//   data is changed inside the sub-account.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const homeUrl = new URL('/', baseUrl).href;
const businessUrl = new URL('/business', baseUrl).href;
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

/** Open Login as for the first sub-account row that has a menu. */
async function openLoginAsDialog(page) {
  await page.goto(businessUrl, { waitUntil: 'domcontentloaded' });
  const panel = page.getByRole('main');
  await expect.poll(async () => panel.getByRole('table').locator('tbody tr').count(), { timeout: 30_000 }).toBeGreaterThan(0);
  const menuButton = panel.getByRole('button', { name: 'Open menu', exact: true }).first();
  await expect(menuButton).toBeVisible({ timeout: 20_000 });
  await menuButton.click();
  const loginAs = page.getByRole('menuitem', { name: /Login as/ });
  await expect(loginAs).toBeVisible({ timeout: 20_000 });
  await loginAs.click();
  const dialog = switchDialog(page);
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  return dialog;
}

test.describe('Agency switches to a sub-account', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify account switching.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(homeUrl, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test('opens the Login as switch dialog from Sub Accounts and cancels unchanged', async ({ page }) => {
    const dialog = await openLoginAsDialog(page);
    await expect(dialog.getByRole('heading', { name: 'Switch to sub account', exact: true })).toBeVisible();
    await expect(dialog.getByText('Continue with your agency access or sign in as a user in this account.', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /Continue as agency/ })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /Sign in as a user/ })).not.toBeChecked();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(businessUrl);
  });

  test('switches to a sub-account via Login as (Continue as agency) and returns', async ({ page }) => {
    const dialog = await openLoginAsDialog(page);
    await continueAsAgency(page);
    await expect(dialog).toBeHidden();
    // The heading names the organization we switched into.
    const heading = page.getByRole('heading', { level: 1 }).first();
    await expect(heading).toContainText(/dashboard/, { timeout: 30_000 });
    const headingText = (await heading.innerText()).replace(/\s*-\s*.*$/, '').replace(/\s+dashboard\s*$/i, '').trim();
    expect(headingText).not.toBe('');
    await expectInOrganization(page, headingText);
    await returnToAgency(page);
  });

  test('switches to a sub-account via the organization switcher and returns', async ({ page }) => {
    const listbox = await openOrgSwitcher(page);
    const subOption = listbox.getByRole('option', { name: /sub-account/ }).first();
    const subName = await optionOrgName(subOption);
    expect(subName).not.toBe('');
    await subOption.click();
    await continueAsAgency(page);
    await expectInOrganization(page, subName);
    await returnToAgency(page);
  });

  test('shows the Current Organization dialog inside a sub-account workspace', async ({ page }) => {
    const listbox = await openOrgSwitcher(page);
    const subOption = listbox.getByRole('option', { name: /sub-account/ }).first();
    const subName = await optionOrgName(subOption);
    await subOption.click();
    await continueAsAgency(page);
    await expectInOrganization(page, subName);

    await page.getByRole('button', { name: /Switch organization/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Current Organization', exact: true });
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await expect(dialog).toContainText(subName);
    await expect(dialog.getByRole('button', { name: 'Return to agency', exact: true })).toBeVisible();
    const search = dialog.getByPlaceholder('Search organizations', { exact: true });
    await expect(search).toBeEditable();
    await search.fill('suman');
    await expect(dialog.getByRole('button', { name: /suman Sub-account/i })).toBeVisible();
    await search.clear();

    await dialog.getByRole('button', { name: 'Return to agency', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Agency dashboard', exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test('signs in as a chosen sub-account user and returns to Agency', async ({ page }) => {
    const dialog = await openLoginAsDialog(page);
    await dialog.getByRole('radio', { name: /Sign in as a user/ }).click();
    await expect(dialog.getByRole('radio', { name: /Sign in as a user/ })).toBeChecked();
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();

    const userSelect = dialog.getByRole('combobox', { name: 'User', exact: true });
    await expect(userSelect).toBeVisible();
    await expect(userSelect.locator('option').first()).toContainText('Choose a user');
    await expect.poll(async () => userSelect.locator('option').count()).toBeGreaterThan(1);
    await userSelect.selectOption({ index: 1 });
    await expect(userSelect).not.toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();

    await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
    const heading = page.getByRole('heading', { level: 1 }).first();
    await expect(heading).toContainText(/dashboard/, { timeout: 30_000 });
    await returnToAgency(page);
  });
});
