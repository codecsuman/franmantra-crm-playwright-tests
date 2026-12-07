// @ts-check
import { test, expect } from '@playwright/test';
import loginData from '../TestData/login.data.js';

// Set FRANMANTRA_URL, FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env before running.
const baseUrl = process.env.FRANMANTRA_URL || '';
const loginUrl = `${baseUrl}/login`;
const homeUrl = `${baseUrl}/`;
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

// Login traces and videos can contain credentials and session data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('FranMantra login', () => {
  test.setTimeout(60_000);

  test.beforeEach(async ({ page }) => {
    await page.goto(loginUrl);
    // UAT loads the login form after the initial application shell.
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows email login and Google and Microsoft sign-in buttons', async ({ page }) => {
    await expect(page.getByText('Welcome to Franmantra', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('eg. yourname@yourdomain.com')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Login with Google', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login with Google', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Login with Microsoft Account', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login with Microsoft Account', exact: true })).toBeEnabled();
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  test('requires an email before proceeding', async ({ page }) => {
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await expect(page.getByText('Email is required', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(loginUrl);
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  test('rejects an incorrectly formatted email', async ({ page }) => {
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(loginData.invalidEmail);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await expect(page.getByText('Enter a valid email address', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(loginUrl);
    await expect(page.locator('input[name="password"]')).toBeHidden();
  });

  test('links to password recovery', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Click here', exact: true })).toHaveAttribute(
      'href', '/forgot-password',
    );
  });

  test.describe('registered account', () => {
    test.beforeEach(async ({ page }) => {
      test.skip(!email, 'Set FRANMANTRA_EMAIL to a registered UAT test account.');
      await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email);
      await page.getByRole('button', { name: 'Proceed', exact: true }).click();
      await expect(page.locator('input[name="password"]')).toBeVisible();
    });

    test('opens the password step and offers OTP sign-in', async ({ page }) => {
      await expect(page.locator('input[name="email"]')).toHaveValue(email);
      await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password');
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign in with OTP', exact: true })).toBeVisible();
    });

    test('requires a password', async ({ page }) => {
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page.getByText('Password is required', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(loginUrl);
    });

    test('signs in successfully and keeps the session after refresh', async ({ page }) => {
      test.skip(!password, 'Set FRANMANTRA_PASSWORD to run successful login.');
      await page.locator('input[name="password"]').fill(password);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();

      await expect(page).toHaveURL(homeUrl, { timeout: 20_000 });
      await expect(page.getByRole('button').filter({ hasText: email })).toBeVisible({ timeout: 20_000 });

      await page.reload();
      await expect(page.getByRole('button').filter({ hasText: email })).toBeVisible({ timeout: 20_000 });
      await expect(page).toHaveURL(homeUrl);
      await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeHidden();
    });
  });
});
