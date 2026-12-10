// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: My Profile
// File: master-settings-profile.spec.js   |   Page: /setting?tab=profile
// Run:  npm.cmd run test:agency-master-settings-profile -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Profile tab opens read-only: name/email/contact/address fields disabled;
//      "Use on all outgoing messages" checkbox disabled.
//   2. Edit Profile enables the editable fields but keeps the login email
//      locked; Save/Password buttons appear; Cancel returns to read-only.
//   3. Cancel restores the saved first name; a reload also discards it.
//   4. Account Security shows Sign-in accounts and Two-factor authentication
//      plus official docs links.
//   Note: Master Profile has only Profile and Account Security tabs
//   (no Availability or Connections tabs like SubAccount).
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';
const profileUrl = 'https://uat.franmantra.com/setting?tab=profile';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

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


test.describe('FranMantra Profile Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master profile via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(profileUrl);
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
  });

  test('loads profile details in read-only mode', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Profile', exact: true })).toHaveAttribute('aria-selected', 'true');
    for (const name of ['profile.firstName', 'profile.lastName', 'email', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(`input[name="${name}"]`)).toBeDisabled();
    }
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Use on all outgoing messages', exact: true })).toBeDisabled();
  });

  test('enables profile edits while keeping the login email locked', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    for (const name of ['profile.firstName', 'profile.lastName', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(`input[name="${name}"]`)).toBeEditable();
    }
    await expect(page.getByPlaceholder('eg. john@example.com')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Password', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
  });

  test('cancels an unsaved name edit and preserves it after refresh', async ({ page }) => {
    const firstName = page.getByPlaceholder('eg. John', { exact: true });
    const original = await firstName.inputValue();
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    await firstName.fill(`${original} Playwright`);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(firstName).toBeDisabled();
    await page.reload();
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
    await expect(firstName).toHaveValue(original);
    await expect(page).toHaveURL(profileUrl);
  });

  test('opens security settings and the official setup guides', async ({ page }) => {
    await page.getByRole('tab', { name: 'Account Security', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Account Security', exact: true });
    await expect(panel.getByRole('heading', { name: 'Sign-in accounts', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Two-factor authentication', exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Sign-in account guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/connect-sign-in-account',
    );
    await expect(panel.getByRole('link', { name: 'Two-factor setup guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/set-up-two-factor-authentication',
    );
    await page.getByRole('tab', { name: 'Profile', exact: true }).click();
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email);
  });

});
