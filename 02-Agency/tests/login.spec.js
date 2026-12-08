// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Login
// File: login.spec.js   |   Page: /login
// Run:  npm.cmd run test:agency-login -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open the shared login screen and check missing and malformed emails.
//   2. Open recovery, validate the email, and inspect a reset request.
//   3. Check the Google and Microsoft authorization redirects and OTP entry.
//      The automated run stops at the provider and intercepts OTP delivery.
//   4. Sign in with the Agency test account and refresh the Agency dashboard.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { addRecoveryAndAlternateSignInTests, baseUrl, loginUrl } from '../../test-support/authentication';

const homeUrl = new URL('/', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('FranMantra Agency login', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('validates missing and malformed emails on the shared login screen', async ({ page }) => {
    const proceed = page.getByRole('button', { name: 'Proceed', exact: true });
    const address = page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true });
    await expect(page.getByRole('heading', { name: 'Welcome to Franmantra', exact: true })).toBeVisible();
    await proceed.click();
    await expect(page.getByText('Email is required', { exact: true })).toBeVisible();
    await address.fill('invalid-email');
    await proceed.click();
    await expect(page.getByText('Enter a valid email address', { exact: true })).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeHidden();
    await expect(page).toHaveURL(loginUrl);
  });

  addRecoveryAndAlternateSignInTests(email);

  test('requires a password for a registered Agency account', async ({ page }) => {
    test.skip(!email, 'Set FRANMANTRA_AGENCY_EMAIL to verify the Agency password step.');
    await page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByText('Password is required', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(loginUrl);
  });

  test('opens the Agency dashboard and retains the session after refresh', async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency login.');
    await page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const dashboard = page.getByRole('heading', { name: 'Agency dashboard', exact: true });
    const subAccounts = page.getByRole('navigation', { name: 'Main', exact: true })
      .getByRole('button', { name: 'Sub Accounts', exact: true });

    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 });
    await expect(dashboard).toBeVisible({ timeout: 20_000 });
    await expect(subAccounts).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(homeUrl);
    await expect(dashboard).toBeVisible({ timeout: 20_000 });
    await expect(subAccounts).toBeVisible();
  });
});
