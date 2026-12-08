// @ts-check
import { expect, test } from '@playwright/test';

export const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
export const loginUrl = new URL('/login', baseUrl).href;
const recoveryUrl = new URL('/forgot-password', baseUrl).href;

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} email
 * @param {string} password
 */
export async function signInWithPassword(page, email, password) {
  await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="email"]').fill(email);
  await page.getByRole('button', { name: 'Proceed', exact: true }).click();
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible({ timeout: 20_000 });
}

/** @param {string} email */
export function addRecoveryAndAlternateSignInTests(email) {
  test('opens password recovery, validates email, and returns to login', async ({ page }) => {
    await page.getByRole('link', { name: 'Click here', exact: true }).click();
    await expect(page).toHaveURL(recoveryUrl);
    await expect(page.getByRole('heading', { name: 'Forgot your Password?', exact: true })).toBeVisible();
    const address = page.getByPlaceholder('eg. abcd@gmail.com', { exact: true });
    const send = page.getByRole('button', { name: 'Send reset link', exact: true });
    const validation = page.getByText('Enter a valid email address', { exact: true });

    await send.click();
    await expect(validation).toBeVisible();
    await address.fill('invalid-email');
    await send.click();
    await expect(validation).toBeVisible();
    await expect(page).toHaveURL(recoveryUrl);
    await page.getByRole('link').and(page.locator('a[href="/login"]')).click();
    await expect(page).toHaveURL(loginUrl);
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('requests a reset link for a valid email address', async ({ page, context }) => {
    const address = 'playwright-recovery@example.com';
    await page.getByRole('link', { name: 'Click here', exact: true }).click();
    await expect(page).toHaveURL(recoveryUrl);
    await page.getByPlaceholder('eg. abcd@gmail.com', { exact: true }).fill(address);
    /** @param {import('@playwright/test').Request} request */
    const isResetRequest = request =>
      request.method() === 'POST' && new URL(request.url()).pathname === '/public/forgot-password';

    await context.route('**/public/forgot-password', route =>
      isResetRequest(route.request()) ? route.abort() : route.continue());
    const [request] = await Promise.all([
      context.waitForEvent('request', { predicate: isResetRequest, timeout: 20_000 }),
      page.getByRole('button', { name: 'Send reset link', exact: true }).click(),
    ]);
    expect(request.postDataJSON()).toMatchObject({ email: address });
  });

  for (const { label, host, path } of [
    { label: 'Login with Google', host: 'accounts.google.com', path: '/o/oauth2/v2/auth' },
    { label: 'Login with Microsoft Account', host: 'login.microsoftonline.com', path: '/common/oauth2/v2.0/authorize' },
  ]) {
    test(`${label} opens the provider authorization endpoint`, async ({ page, context }) => {
      /** @param {import('@playwright/test').Request} request */
      const isProviderNavigation = request =>
        request.isNavigationRequest() && new URL(request.url()).hostname === host;

      await context.route('**/*', route =>
        isProviderNavigation(route.request()) ? route.abort() : route.continue());
      const [request] = await Promise.all([
        context.waitForEvent('request', { predicate: isProviderNavigation, timeout: 20_000 }),
        page.getByRole('button', { name: label, exact: true }).click(),
      ]);
      const authorizationUrl = new URL(request.url());
      expect(authorizationUrl.protocol).toBe('https:');
      expect(authorizationUrl.pathname).toBe(path);
    });
  }

  test('opens OTP entry and switches back to password sign-in', async ({ page, context }) => {
    test.skip(!email, 'A registered test email for this role is required to open the OTP step.');
    await page.getByPlaceholder('eg. yourname@yourdomain.com', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    const requestCode = page.getByRole('button', { name: 'Sign in with OTP', exact: true });
    /** @param {import('@playwright/test').Request} request */
    const isOtpSend = request => request.method() === 'POST' && new URL(request.url()).pathname === '/auth/otp';

    await context.route('**/auth/otp', route =>
      isOtpSend(route.request()) ? route.abort() : route.continue());
    await Promise.all([
      context.waitForEvent('request', { predicate: isOtpSend, timeout: 20_000 }),
      requestCode.click(),
    ]);
    const verify = page.getByRole('button', { name: 'Verify Otp', exact: true });
    await expect(verify).toBeVisible();
    await expect(page.getByRole('textbox', { name: '', exact: true })).toBeEditable();
    await expect(page.getByRole('button', { name: /^Resend OTP in / })).toBeDisabled();
    await expect(page.locator('input[name="password"]')).toBeHidden();

    await page.getByRole('button', { name: 'Sign in with password', exact: true }).click();
    await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password');
    await expect(verify).toBeHidden();
  });
}
