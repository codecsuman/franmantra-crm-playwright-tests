// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Profile
// File: settings-profile.spec.js   |   Page: /setting?tab=profile
// Run:  npm.cmd run test:agency-settings-profile -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Profile.
//      The Profile tab opens read-only: name/email/contact/address
//      fields and dropdowns disabled; the email-signature checkbox
//      is disabled.
//   2. Edit Profile enables the editable fields but keeps the login
//      email locked; Save/Password/Cancel appear. Cancel returns to
//      read-only. Save and Password are never clicked.
//   3. Change the first name and Cancel; after a refresh the saved
//      name is unchanged (the draft may stay visible until reload).
//   4. Account Security tab shows Sign-in accounts and Two-factor
//      authentication with the official docs links (the Connect /
//      Set up buttons are checked visible only, never clicked).
//   5. Refresh keeps the Profile tab and session.
//   Note: Agency Profile has no Availability or Connections tabs.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const profileUrl = new URL('/setting?tab=profile', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {string} name */
function profileInput(name) {
  return `input[name="${name}"]`;
}

test.describe('Agency Profile Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Profile.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(profileUrl);
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
    await expect(page.getByRole('tab', { name: 'Profile', exact: true })).toHaveAttribute('aria-selected', 'true');
  });

  test('loads profile details in read-only mode', async ({ page }) => {
    const panel = page.getByRole('tabpanel', { name: 'Profile', exact: true });
    await expect(panel.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(panel).toContainText(email);
    for (const name of ['profile.firstName', 'profile.lastName', 'email', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(profileInput(name))).toBeDisabled();
    }
    const dropdowns = panel.getByRole('combobox');
    await expect(dropdowns).toHaveCount(4);
    for (let i = 0; i < (await dropdowns.count()); i++) {
      await expect(dropdowns.nth(i)).toBeDisabled();
    }
    await expect(panel.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
    await expect(panel.getByRole('checkbox', { name: 'Use on all outgoing messages', exact: true })).toBeDisabled();
  });

  test('enables profile edits while keeping the login email locked', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    for (const name of ['profile.firstName', 'profile.lastName', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(profileInput(name))).toBeEditable();
    }
    await expect(page.getByPlaceholder('eg. john@example.com')).toBeDisabled();
    await expect(page.getByRole('checkbox', { name: 'Use on all outgoing messages', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Password', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
    await expect(page.locator(profileInput('profile.firstName'))).toBeDisabled();
  });

  test('cancels an unsaved name edit and preserves it after refresh', async ({ page }) => {
    const firstName = page.getByPlaceholder('eg. John', { exact: true });
    const original = await firstName.inputValue();
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    await firstName.fill(`${original} Playwright`);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(firstName).toBeDisabled();
    // Note: Agency Cancel does not immediately repaint the saved name
    // (the draft stays in the field until reload), unlike SubAccount.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
    await expect(firstName).toHaveValue(original);
    await expect(page).toHaveURL(profileUrl);
  });

  test('opens security settings and the official setup guides', async ({ page }) => {
    await page.getByRole('tab', { name: 'Account Security', exact: true }).click();
    await expect(page).toHaveURL(/sub-tab=security/);
    const panel = page.getByRole('tabpanel', { name: 'Account Security', exact: true });
    await expect(panel.getByRole('heading', { name: 'Sign-in accounts', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Two-factor authentication', exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Sign-in account guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/connect-sign-in-account',
    );
    await expect(panel.getByRole('link', { name: 'Two-factor setup guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/set-up-two-factor-authentication',
    );
    await expect(panel.getByRole('button', { name: 'Connect Google', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Connect Microsoft', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Set up authenticator', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Use email codes', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Profile', exact: true }).click();
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email);
  });

  test('keeps the profile after refresh', async ({ page }) => {
    const firstName = page.getByPlaceholder('eg. John', { exact: true });
    await expect(firstName).toHaveValue(/.+/, { timeout: 20_000 });
    const original = await firstName.inputValue();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(profileUrl);
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
    await expect(firstName).toHaveValue(original);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
