// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-connections.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Connections
// File: settings-connections.spec.js   |   Page: /setting?tab=services
// Run:  npm.cmd run test:settings-connections -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. App Connections Business/Personal switch changes the description.
//   2. New Connection lists Business and Personal providers.
//   3. Twilio config shows SID/token fields; Save Connection is disabled until
//      a connection name is entered.
//   4. Custom Smtp config shows SMTP fields; Back returns to the chooser.
//   5. A draft connection name is discarded when closed and reopened.
//   6. Refresh keeps App Connections open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const connectionsUrl = 'https://uat.franmantra.com/setting?tab=services'; // App Connections page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

async function openProvider(page, provider) { // Helper: open a provider's auth form
  await page.getByRole('button', { name: 'New Connection', exact: true }).click(); // Open New Connection
  await page.getByRole('dialog', { name: 'New Connection', exact: true }).getByText(provider, { exact: true }).click(); // Pick the provider
  const dialog = page.getByRole('dialog', { name: 'Configure Authentication', exact: true }); // The auth dialog
  await expect(dialog.getByRole('heading', { name: provider, exact: true })).toBeVisible({ timeout: 20_000 }); // Provider heading visible
  await expect(dialog.getByRole('textbox', { name: 'Connection Name *', exact: true })).toBeVisible(); // Connection Name field visible
  return dialog; // Return the dialog for further checks
}

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 20_000 }); // Disable recording; 20s per action

test.describe('SubAccount All Connections Settings', () => { // Group all Connections checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open App Connections
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.locator('a[href="/setting?tab=services"]').click(); // 7) Click the App Connections link
    await expect(page).toHaveURL(connectionsUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) App Connections heading visible
  });

  test('switches between business and personal connections', async ({ page }) => { // Test: Business/Personal switch
    await expect(page.getByText('Manage your business app integrations and credentials', { exact: true })).toBeVisible(); // Business description shown
    await page.getByRole('button', { name: 'Personal', exact: true }).click(); // Switch to Personal
    await expect(page.getByText('Manage your personal app integrations and credentials', { exact: true })).toBeVisible(); // Personal description shown
    await page.getByRole('button', { name: 'Business', exact: true }).click(); // Switch back to Business
    await expect(page.getByText('Manage your business app integrations and credentials', { exact: true })).toBeVisible(); // Business description shown
    await expect(page.getByRole('main')).toContainText('Need reauthorization'); // Reauthorization text present
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled(); // New Connection enabled
  });

  for (const { scope, providers } of [ // For each scope and its providers...
    { scope: 'Business', providers: ['Twilio', 'Custom Smtp', 'Facebook', 'Instagram', 'Mailgun', 'WhatsApp'] }, // Business providers
    { scope: 'Personal', providers: ['Gmail (Two Way sync)', 'Google Calendar', 'Google Tasks', 'Outlook Calendar', 'Google Meet', 'Outlook Email'] }, // Personal providers
  ]) {
    test(`loads available integrations for ${scope} connections`, async ({ page }) => { // Test: provider list per scope
      await page.getByRole('button', { name: scope, exact: true }).click(); // Switch to this scope
      await page.getByRole('button', { name: 'New Connection', exact: true }).click(); // Open New Connection
      const dialog = page.getByRole('dialog', { name: 'New Connection', exact: true }); // The chooser dialog
      await expect(dialog.getByRole('heading', { name: 'Choose an Integration', exact: true })).toBeVisible(); // Chooser heading visible
      for (const provider of providers) { // For each provider
        await expect(dialog.getByText(provider, { exact: true })).toBeVisible({ timeout: 20_000 }); // Provider visible
      }
      await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the chooser
      await expect(dialog).toBeHidden(); // Dialog hidden
    });
  }

  test('shows Twilio credential fields and requires a connection name', async ({ page }) => { // Test: Twilio config
    const dialog = await openProvider(page, 'Twilio'); // Open Twilio config
    await expect(dialog.getByPlaceholder('Enter your Twilio account SID', { exact: true })).toBeEditable(); // SID field editable
    await expect(dialog.getByPlaceholder('Enter your Twilio auth token', { exact: true })).toBeEditable(); // Auth token field editable
    await expect(dialog.getByRole('switch')).toBeVisible(); // A switch visible
    await expect(dialog.getByText('Connection name is required', { exact: true })).toBeVisible(); // Required message visible
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled(); // Save disabled while empty
    const name = dialog.getByRole('textbox', { name: 'Connection Name *', exact: true }); // Connection Name field
    await name.fill('PW unsaved Twilio'); // Type a (draft) name
    await expect(dialog.getByText('Connection name is required', { exact: true })).toBeHidden(); // Required message hides
    await name.clear(); // Clear the field again
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled(); // Save disabled again
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
  });

  test('shows SMTP configuration fields and returns to the provider chooser', async ({ page }) => { // Test: SMTP config + Back
    const dialog = await openProvider(page, 'Custom Smtp'); // Open Custom Smtp config
    for (const placeholder of ['eg. google', 'smtp.example.com', 'your_username', 'your_email@example.com', 'your_password']) { // SMTP fields by placeholder
      await expect(dialog.getByPlaceholder(placeholder, { exact: true })).toBeEditable(); // Each field editable
    }
    await expect(dialog.getByRole('spinbutton', { name: '587', exact: true })).toBeEditable(); // Port field editable
    await expect(dialog.getByRole('switch')).toBeVisible(); // A switch visible
    await expect(dialog.getByRole('button', { name: 'Save Connection', exact: true })).toBeDisabled(); // Save disabled while empty
    await dialog.getByRole('button', { name: 'Back', exact: true }).click(); // Go back to the chooser
    const chooser = page.getByRole('dialog', { name: 'New Connection', exact: true }); // The chooser dialog
    await expect(chooser.getByRole('heading', { name: 'Choose an Integration', exact: true })).toBeVisible(); // Chooser heading visible
    await chooser.getByRole('button', { name: 'Close', exact: true }).click(); // Close the chooser
  });

  test('discards an unsaved connection name when closed', async ({ page }) => { // Test: discard draft name
    const dialog = await openProvider(page, 'Twilio'); // Open Twilio config
    await dialog.getByRole('textbox', { name: 'Connection Name *', exact: true }).fill('PW cancelled connection'); // Type a draft name
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden
    const reopened = await openProvider(page, 'Twilio'); // Reopen Twilio config
    await expect(reopened.getByRole('textbox', { name: 'Connection Name *', exact: true })).toHaveValue(''); // Draft name discarded
    await reopened.getByRole('button', { name: 'Close', exact: true }).click(); // Close the dialog
  });

  test('keeps All Connections accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(connectionsUrl); // Still on the connections URL
    await expect(page.getByRole('heading', { name: 'App Connections', exact: true })).toBeVisible({ timeout: 20_000 }); // Heading visible
    await expect(page.getByRole('button', { name: 'New Connection', exact: true })).toBeEnabled(); // New Connection enabled
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
