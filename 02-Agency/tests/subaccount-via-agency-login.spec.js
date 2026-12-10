// @ts-check
// ---------------------------------------------------------------------------
// LOGIN CHECKS — same checks as 01-SubAccount/tests/login.spec.js
// Setup: same login-page checks, using the Agency credentials from .env.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Login
// File: login.spec.js   |   Page: /login
// Run:  npx.cmd playwright test 01-SubAccount/tests/login.spec.js --project=subaccount --workers=1
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open /login and check the email box, Proceed, Google and Microsoft buttons.
//   2. Click Proceed with no email -> "Email is required".
//   3. Enter a bad email -> "Enter a valid email address".
//   4. Check "Click here" goes to /forgot-password.
//   5. With a real test account: password step, empty password error, then a
//      successful sign in that survives a page refresh.
//   6. Open recovery, validate the email, and inspect a reset request.
//   7. Open Google and Microsoft authorization. Stop at the provider.
//   8. Open OTP entry, check the resend timer, and switch back to password.
//      The automated run intercepts OTP delivery.
// Notes:
//   - Needs FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD in .env.
//   - Some sub-tests are skipped automatically when credentials are missing.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import loginData from '../../01-SubAccount/TestData/login.data.js'; // Bad/valid email samples used below
import { addRecoveryAndAlternateSignInTests } from '../../test-support/authentication';
import { agencyEmail, agencyPassword } from '../test-support/switch-organization';

// Set FRANMANTRA_URL, FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD in .env before running.
const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL from .env
const loginUrl = new URL('/login', baseUrl).href; // Full login page URL
const homeUrl = new URL('/', baseUrl).href; // Full home page URL used after a successful sign in
const email = agencyEmail; // Registered test email from .env
const password = agencyPassword; // Test password from .env

// Login traces and videos can contain credentials and session data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

test.describe('FranMantra login', () => { // Group all login checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: open the login page
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' }); // Open /login
    // UAT loads the login form after the initial application shell.
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeVisible({ timeout: 20_000 }); // Wait for the Proceed button
  });

  test('shows email login and Google and Microsoft sign-in buttons', async ({ page }) => { // Test: first screen layout
    await expect(page.getByText('Welcome to Franmantra', { exact: true })).toBeVisible(); // Welcome text shows
    await expect(page.getByPlaceholder('eg. yourname@yourdomain.com')).toBeEditable(); // Email box is editable
    await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeEnabled(); // Proceed is enabled
    await expect(page.getByRole('button', { name: 'Login with Google', exact: true })).toBeVisible(); // Google button visible
    await expect(page.getByRole('button', { name: 'Login with Google', exact: true })).toBeEnabled(); // Google button enabled
    await expect(page.getByRole('button', { name: 'Login with Microsoft Account', exact: true })).toBeVisible(); // Microsoft button visible
    await expect(page.getByRole('button', { name: 'Login with Microsoft Account', exact: true })).toBeEnabled(); // Microsoft button enabled
    await expect(page.locator('input[name="password"]')).toBeHidden(); // Password box is hidden until Proceed
  });

  test('requires an email before proceeding', async ({ page }) => { // Test: empty email validation
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // Click Proceed with empty email
    await expect(page.getByText('Email is required', { exact: true })).toBeVisible(); // Validation message appears
    await expect(page).toHaveURL(loginUrl); // Still on the login page
    await expect(page.locator('input[name="password"]')).toBeHidden(); // Password box stays hidden
  });

  test('rejects an incorrectly formatted email', async ({ page }) => { // Test: bad email validation
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(loginData.invalidEmail); // Type a badly formatted email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // Click Proceed
    await expect(page.getByText('Enter a valid email address', { exact: true })).toBeVisible(); // Format error appears
    await expect(page).toHaveURL(loginUrl); // Still on the login page
    await expect(page.locator('input[name="password"]')).toBeHidden(); // Password box stays hidden
  });

  test('links to password recovery', async ({ page }) => { // Test: forgot-password link
    await expect(page.getByRole('link', { name: 'Click here', exact: true })).toHaveAttribute( // The "Click here" link...
      'href', '/forgot-password', // ...points to the forgot-password page
    );
  });

  addRecoveryAndAlternateSignInTests(email);

  test.describe('registered account', () => { // Sub-group: needs a real registered email
    test.beforeEach(async ({ page }) => { // Runs before each registered-account test
      test.skip(!email, 'Set FRANMANTRA_AGENCY_EMAIL to a registered UAT test account.'); // Skip if no email is configured
      await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email); // Type the registered email
      await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // Advance
      await expect(page.locator('input[name="password"]')).toBeVisible(); // Password box appears
    });

    test('opens the password step and offers OTP sign-in', async ({ page }) => { // Test: password step layout
      await expect(page.locator('input[name="email"]')).toHaveValue(email); // Email field keeps the typed email
      await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password'); // Password input is masked
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible(); // Sign in button visible
      await expect(page.getByRole('button', { name: 'Sign in with OTP', exact: true })).toBeVisible(); // OTP sign-in button visible
    });

    test('requires a password', async ({ page }) => { // Test: empty password validation
      await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // Click Sign in with empty password
      await expect(page.getByText('Password is required', { exact: true })).toBeVisible(); // Validation message appears
      await expect(page).toHaveURL(loginUrl); // Still on the login page
    });

    test('signs in successfully and keeps the session after refresh', async ({ page }) => { // Test: real sign in + refresh
      test.skip(!password, 'Set FRANMANTRA_AGENCY_PASSWORD to run successful login.'); // Skip if no password is configured
      await page.locator('input[name="password"]').fill(password); // Type the password
      await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // Click Sign in

      await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // Land on the home page
      // The Agency avatar shows initials only, so open the account menu to see the email.
      const accountMenu = page.getByRole('button', { name: 'Account menu', exact: true });
      await expect(accountMenu).toBeVisible({ timeout: 20_000 }); // Signed in
      await accountMenu.click();
      await expect(page.getByRole('dialog').last()).toContainText(email, { timeout: 20_000 }); // Signed-in email in the menu
      await page.keyboard.press('Escape');

      await page.reload(); // Refresh the page
      await expect(page).toHaveURL(homeUrl); // Still on the home page
      await expect(accountMenu).toBeVisible({ timeout: 20_000 }); // Still signed in after refresh
      await accountMenu.click();
      await expect(page.getByRole('dialog').last()).toContainText(email, { timeout: 20_000 }); // Same account after refresh
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: 'Proceed', exact: true })).toBeHidden(); // Not sent back to login
    });
  });
});
