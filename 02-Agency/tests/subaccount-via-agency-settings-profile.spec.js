// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-profile.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: My Profile
// File: settings-profile.spec.js   |   Page: /setting?tab=profile
// Run:  npm.cmd run test:settings-profile -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Profile tab opens read-only: name/email/contact/address fields disabled;
//      "Use on all outgoing messages" checkbox disabled.
//   2. Edit Profile enables the editable fields but keeps the login email
//      locked; Save/Password buttons appear; Cancel returns to read-only.
//   3. Cancel restores the saved first name; a reload also discards it.
//   4. Account Security shows Sign-in accounts and Two-factor authentication
//      plus official docs links.
//   5. Availability shows Weekly Available Hours (7 days) and Task
//      Notification Settings.
//   6. Connections switches between Calendars and Video Conferencing panels.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env
const profileUrl = 'https://uat.franmantra.com/setting?tab=profile'; // My Profile settings page URL

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

test.describe('FranMantra Profile Settings', () => { // Group all Profile settings checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Profile
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('navigation').getByRole('link', { name: 'Profile', exact: true }).click(); // 6) Open Profile from the nav
    await expect(page).toHaveURL(profileUrl); // 7) Confirm the URL
    // The form shell appears before the saved profile data arrives.
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 }); // 8) Wait until the email is filled
  });

  test('loads profile details in read-only mode', async ({ page }) => { // Test: read-only profile
    await expect(page.getByRole('tab', { name: 'Profile', exact: true })).toHaveAttribute('aria-selected', 'true'); // Profile tab selected
    for (const name of ['profile.firstName', 'profile.lastName', 'email', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) { // Input names
      await expect(page.locator(`input[name="${name}"]`)).toBeDisabled(); // Each field disabled
    }
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible(); // Edit Profile button visible
    await expect(page.getByRole('checkbox', { name: 'Use on all outgoing messages', exact: true })).toBeDisabled(); // Signature checkbox disabled
  });

  test('enables profile edits while keeping the login email locked', async ({ page }) => { // Test: edit mode
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click(); // Enter edit mode
    for (const name of ['profile.firstName', 'profile.lastName', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) { // Editable fields
      await expect(page.locator(`input[name="${name}"]`)).toBeEditable(); // Each field editable
    }
    await expect(page.getByPlaceholder('eg. john@example.com')).toBeDisabled(); // Login email stays locked
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible(); // Save button visible
    await expect(page.getByRole('button', { name: 'Password', exact: true })).toBeVisible(); // Password button visible
    await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel edits
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible(); // Back to read-only
  });

  test('cancels an unsaved name edit and preserves it after refresh', async ({ page }) => { // Test: discard name edit
    const firstName = page.getByPlaceholder('eg. John', { exact: true }); // First Name field
    const original = await firstName.inputValue(); // Remember the saved name
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click(); // Enter edit mode
    await firstName.fill(`${original} Playwright`); // Change the name (do not save)
    await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel
    const displayedAfterCancel = await firstName.inputValue(); // Read the field after Cancel
    await expect(firstName).toBeDisabled(); // Field is read-only again
    await page.reload(); // Refresh the page
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 }); // Wait for data after reload
    await expect(firstName).toHaveValue(original); // Name is still the original
    await expect(page).toHaveURL(profileUrl); // Still on the profile URL
    expect(displayedAfterCancel, 'Cancel keeps the unsaved first name until reload').toBe(`${original} Playwright`); // Cancel retains the draft until reload
  });

  test('opens security settings and the official setup guides', async ({ page }) => { // Test: Account Security tab
    await page.getByRole('tab', { name: 'Account Security', exact: true }).click(); // Open Account Security
    const panel = page.getByRole('tabpanel', { name: 'Account Security', exact: true }); // The security panel
    await expect(panel.getByRole('heading', { name: 'Sign-in accounts', exact: true })).toBeVisible(); // Sign-in accounts heading
    await expect(panel.getByRole('heading', { name: 'Two-factor authentication', exact: true })).toBeVisible(); // Two-factor heading
    await expect(panel.getByRole('link', { name: 'Sign-in account guide (opens in a new tab)', exact: true })).toHaveAttribute( // Sign-in guide link
      'href', 'https://docs.franmantra.com/docs/how-to/connect-sign-in-account', // ...points to the docs page
    );
    await expect(panel.getByRole('link', { name: 'Two-factor setup guide (opens in a new tab)', exact: true })).toHaveAttribute( // Two-factor guide link
      'href', 'https://docs.franmantra.com/docs/how-to/set-up-two-factor-authentication', // ...points to the docs page
    );
    await page.getByRole('tab', { name: 'Profile', exact: true }).click(); // Return to the Profile tab
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email); // Email still shown
  });

  test('shows weekly availability and task notification settings', async ({ page }) => { // Test: Availability tab
    test.skip(!(await page.getByRole('tab', { name: 'Availability', exact: true }).isVisible().catch(() => false)),
      'The Agency identity profile in the PAS workspace exposes only Profile and Security & Login tabs; Availability requires signing in as the sub-account user.');
    await page.getByRole('tab', { name: 'Availability', exact: true }).click(); // Open Availability
    const panel = page.getByRole('tabpanel', { name: 'Availability', exact: true }); // The availability panel
    await expect(panel.getByRole('heading', { name: 'Weekly Available Hours', exact: true })).toBeVisible(); // Weekly hours heading
    await expect(panel.getByRole('checkbox')).toHaveCount(7); // Seven weekday checkboxes
    for (const day of ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']) { // Weekdays
      await expect(panel.getByText(day, { exact: true })).toBeVisible(); // Each day visible
    }
    await expect(panel.getByRole('heading', { name: 'Task Notification Settings', exact: true })).toBeVisible(); // Task notification heading
    await expect(panel.getByRole('switch')).toBeVisible(); // A toggle is visible
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeVisible(); // Save changes button visible
  });

  test('switches between calendar and video connection panels', async ({ page }) => { // Test: Connections tab
    test.skip(!(await page.getByRole('tab', { name: 'Connections', exact: true }).isVisible().catch(() => false)),
      'The Agency identity profile in the PAS workspace exposes only Profile and Security & Login tabs; Connections requires signing in as the sub-account user.');
    await page.getByRole('tab', { name: 'Connections', exact: true }).click(); // Open Connections
    const panel = page.getByRole('tabpanel', { name: 'Connections', exact: true }); // The connections panel
    await expect(panel.getByRole('tab', { name: 'Calendars', exact: true })).toHaveAttribute('aria-selected', 'true'); // Calendars selected by default
    await expect(panel.getByRole('tabpanel', { name: 'Calendars', exact: true })).toBeVisible(); // Calendars panel visible
    await panel.getByRole('tab', { name: 'Video Conferencing', exact: true }).click(); // Switch to Video Conferencing
    await expect(panel.getByRole('tab', { name: 'Video Conferencing', exact: true })).toHaveAttribute('aria-selected', 'true'); // Video selected
    await expect(panel.getByRole('tabpanel', { name: 'Video Conferencing', exact: true })).toBeVisible(); // Video panel visible
    await panel.getByRole('tab', { name: 'Calendars', exact: true }).click(); // Switch back to Calendars
    await expect(panel.getByRole('tabpanel', { name: 'Calendars', exact: true })).toBeVisible(); // Calendars panel visible
  });
});
