// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Login
// File: login.spec.js   |   Page: /login
// Run:  npm.cmd run test:admin-login -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the shared login screen, recovery link, and alternate sign-ins.
//   2. Try an empty email and an invalid email format.
//   3. Proceed with a SuperAdmin test email and check password and OTP options.
//   4. Submit an empty password and check the validation.
//   5. Sign in, check the Super Admin account panel, and refresh to confirm
//      the session and agency navigation remain available.
//   6. Open recovery, validate the email, and inspect a reset request.
//   7. Open Google and Microsoft authorization. Stop at the provider.
//   8. Open OTP entry, check the resend timer, and switch back to password.
//      The automated run intercepts OTP delivery.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { addRecoveryAndAlternateSignInTests, baseUrl, loginUrl } from '../../test-support/authentication';

const homeUrl = new URL('/', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('FranMantra SuperAdmin login', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows the email entry, recovery link, and alternate sign-ins', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Welcome to Franmantra', exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true })).toBeEditable();
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeEnabled();
    await expect(page.getByRole('link', { name: 'Click here', exact: true })).toHaveAttribute('href', '/forgot-password');
    for (const name of ['Login with Google', 'Login with Microsoft Account']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeEnabled();
    }
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  test('requires an email before proceeding', async ({ page }) => {
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await expect(page.getByText('Email is required', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(loginUrl);
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  test('rejects an invalid email format', async ({ page }) => {
    await page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true }).fill('invalid-email');
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await expect(page.getByText('Enter a valid email address', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(loginUrl);
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  addRecoveryAndAlternateSignInTests(email);

  test.describe('registered SuperAdmin', () => {
    test.skip(!email, 'Set FRANMANTRA_SUPERADMIN_EMAIL to a registered SuperAdmin UAT account.');

    test.beforeEach(async ({ page }) => {
      await page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true }).fill(email);
      await page.getByRole('button', { name: 'Proceed', exact: true }).click();
      await expect(page.locator('input[name="password"]')).toBeVisible({ timeout: 20_000 });
    });

    test('offers password and OTP sign-in', async ({ page }) => {
      await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password');
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign in with OTP', exact: true })).toBeVisible();
    });

    test('requires a password when using password sign-in', async ({ page }) => {
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page.getByText('Password is required', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(loginUrl);
    });

    test('opens the SuperAdmin workspace and retains the session after refresh', async ({ page }) => {
      test.skip(!password, 'Set FRANMANTRA_SUPERADMIN_PASSWORD to verify authenticated access.');
      await page.locator('input[name="password"]').fill(password);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();

      const agencies = page.getByRole('navigation', { name: 'Main', exact: true })
        .getByRole('button', { name: 'Agencies', exact: true });
      const account = page.getByRole('button', { name: 'Account menu', exact: true });
      const adminProfile = page.getByRole('heading', { name: 'Super Admin', exact: true });

      await expect(page).toHaveURL(homeUrl, { timeout: 20_000 });
      await expect(agencies).toBeVisible({ timeout: 20_000 });
      await account.click();
      await expect(adminProfile).toBeVisible();

      await page.reload();
      await expect(page).toHaveURL(homeUrl);
      await expect(agencies).toBeVisible({ timeout: 20_000 });
      await account.click();
      await expect(adminProfile).toBeVisible();
    });
  });
});
