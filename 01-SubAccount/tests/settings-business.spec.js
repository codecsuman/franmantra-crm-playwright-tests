// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Business
// File: settings-business.spec.js   |   Page: /setting?tab=business
// Run:  npm.cmd run test:settings-business -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Business Details profile form; Business Appearance, Navigation Settings,
//      Phone Numbers, Territory Settings tabs.
//   2. Switching tabs updates the URL (sub-tab=...) and the panel.
//   3. Appearance branding controls; Navigation drag/move controls.
//   4. Phone Numbers empty state; Territory routing off by default.
//   5. Connect Brand Domain dialog opens and closes without change.
//   6. Refresh keeps settings and the business name.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const businessUrl = `${homeUrl}setting?tab=business`; // Business settings page URL
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function businessPanel(page) { // Helper: the Business Details panel
  return page.getByRole('tabpanel', { name: 'Business Details', exact: true }); // Panel named "Business Details"
}

function appearancePanel(page) { // Helper: the Business Appearance panel
  return page.getByRole('tabpanel', { name: 'Business Appearance', exact: true }); // Panel named "Business Appearance"
}

function navigationPanel(page) { // Helper: the Navigation Settings panel
  return page.getByRole('tabpanel', { name: 'Navigation Settings', exact: true }); // Panel named "Navigation Settings"
}

function phonePanel(page) { // Helper: the Phone Numbers panel
  return page.getByRole('tabpanel', { name: 'Phone Numbers', exact: true }); // Panel named "Phone Numbers"
}

function territoryPanel(page) { // Helper: the Territory Settings panel
  return page.getByRole('tabpanel', { name: 'Territory Settings', exact: true }); // Panel named "Territory Settings"
}

function brandDomainDialog(page) { // Helper: the Custom Domain dialog
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Custom Domain', exact: true }) }); // Dialog containing the Custom Domain heading
}

test.describe('FranMantra Business Settings', () => { // Group all Business settings checks
  test.setTimeout(90_000); // Allow up to 90 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Business settings
    if (!email || !password) { // If credentials are missing...
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.'); // ...stop with a clear message
    }
    await page.goto(loginUrl); // 1) Open the login page
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email); // 2) Type the email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
    await page.locator('input[name="password"]').fill(password); // 4) Type the password
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('complementary').getByRole('link', { name: 'Business', exact: true }).click(); // 7) Click Business in the side panel
    await expect(page).toHaveURL(businessUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // 9) Business Details selected
    await expect(businessPanel(page)).toBeVisible({ timeout: 20_000 }); // 10) Business panel visible
  });

  test('shows the business tabs and the profile form', async ({ page }) => { // Test: tabs + profile form
    for (const name of ['Business Details', 'Business Appearance', 'Navigation Settings', 'Phone Numbers', 'Territory Settings']) { // Expected tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each tab visible
    }

    const panel = businessPanel(page); // The Business Details panel
    await expect(panel.getByText('Business profile', { exact: true })).toBeVisible(); // "Business profile" text visible
    await expect(panel.getByText('Up to date', { exact: true })).toBeVisible(); // "Up to date" text visible

    const nameInput = panel.getByPlaceholder('eg. Sunshine Bakery', { exact: true }); // The business name field
    await expect(nameInput).toHaveValue(/.+/, { timeout: 20_000 }); // It has a saved value
    const businessName = await nameInput.inputValue(); // Read the business name
    await expect(panel.getByRole('heading', { level: 2, name: businessName, exact: true })).toBeVisible(); // H2 heading shows the business name

    for (const heading of ['How customers recognize you', 'Where this business operates', 'What your business does', 'Extend your brand beyond the CRM']) { // Section headings
      await expect(panel.getByRole('heading', { name: heading, exact: true })).toBeVisible(); // Each section heading visible
    }

    await expect(panel.getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toHaveValue(businessName); // Name field shows the business name
    await expect(panel.getByPlaceholder('eg. Sunshine Bakery LLC')).toBeEditable(); // Legal name field editable
    await expect(panel.getByPlaceholder('eg.contact@sunshinebakery.com')).toHaveValue(/@/); // Email field contains an @
    await expect(panel.locator('input[type="tel"]')).toHaveValue(/.+/); // Phone field has a value
    await expect(panel.getByPlaceholder('eg. John Smith')).toBeEditable(); // Contact name field editable
    await expect(panel.getByPlaceholder('eg.www.sunshinebakery.com')).toBeEditable(); // Website field editable
    await expect(panel.getByPlaceholder('e.g., 123 Main St, Suite 200')).toBeEditable(); // Street field editable
    await expect(panel.getByPlaceholder('eg. 78701')).toBeEditable(); // Zip field editable
    await expect(panel.getByPlaceholder('Describe your business in a few words')).toBeEditable(); // Description field editable

    for (const name of ['Country *', 'State *', 'City *', 'Timezone *', 'Business Niche', 'Business Type', 'Business Industry', 'Number of Employees']) { // Expected dropdowns
      await expect(panel.getByRole('combobox', { name, exact: true })).toBeVisible(); // Each dropdown visible
    }

    await expect(panel.getByText('Web Key', { exact: true })).toBeVisible(); // Web Key label visible
    await expect(panel.locator('input[disabled]')).toHaveValue(/^[0-9a-f-]{36}$/); // Web Key is a read-only UUID

    const switches = panel.getByRole('switch'); // The settings switches
    await expect(switches).toHaveCount(2); // Exactly two switches exist
    await expect(switches.nth(0)).toBeChecked(); // First switch is on
    await expect(switches.nth(1)).toBeChecked(); // Second switch is on
    await expect(panel.getByText('Link Shortener', { exact: true })).toBeVisible(); // Link Shortener label visible
    await expect(panel.getByText('Link Manager', { exact: true })).toBeVisible(); // Link Manager label visible

    await expect(panel.getByText('No brand domain connected yet', { exact: true })).toBeVisible(); // No domain connected message
    await expect(panel.getByRole('button', { name: 'Connect Brand Domain', exact: true })).toBeEnabled(); // Connect Brand Domain enabled
  });

  test('switches between the business settings tabs', async ({ page }) => { // Test: tab switching + URL
    await page.getByRole('tab', { name: 'Business Appearance', exact: true }).click(); // Open Business Appearance
    await expect(page).toHaveURL(/sub-tab=appearance/); // URL shows appearance sub-tab
    await expect(page.getByRole('tab', { name: 'Business Appearance', exact: true })).toHaveAttribute('aria-selected', 'true'); // Appearance selected
    await expect(appearancePanel(page).getByRole('heading', { name: 'Business Appearance', exact: true })).toBeVisible(); // Appearance heading visible

    await page.getByRole('tab', { name: 'Navigation Settings', exact: true }).click(); // Open Navigation Settings
    await expect(page).toHaveURL(/sub-tab=navbar/); // URL shows navbar sub-tab
    await expect(page.getByRole('tab', { name: 'Navigation Settings', exact: true })).toHaveAttribute('aria-selected', 'true'); // Navigation selected
    await expect(navigationPanel(page).getByRole('heading', { name: 'Navigation Settings', exact: true })).toBeVisible(); // Navigation heading visible

    await page.getByRole('tab', { name: 'Phone Numbers', exact: true }).click(); // Open Phone Numbers
    await expect(page).toHaveURL(/sub-tab=phone-number/); // URL shows phone-number sub-tab
    await expect(page.getByRole('tab', { name: 'Phone Numbers', exact: true })).toHaveAttribute('aria-selected', 'true'); // Phone Numbers selected
    await expect(phonePanel(page).getByRole('button', { name: 'Add', exact: true })).toBeVisible(); // Add button visible

    await page.getByRole('tab', { name: 'Territory Settings', exact: true }).click(); // Open Territory Settings
    await expect(page).toHaveURL(/sub-tab=territory/); // URL shows territory sub-tab
    await expect(page.getByRole('tab', { name: 'Territory Settings', exact: true })).toHaveAttribute('aria-selected', 'true'); // Territory selected
    await expect(territoryPanel(page).getByRole('heading', { name: 'Territory settings', exact: true })).toBeVisible(); // Territory heading visible

    await page.getByRole('tab', { name: 'Business Details', exact: true }).click(); // Return to Business Details
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true'); // Business Details selected
    await expect(businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toBeVisible(); // Name field visible again
  });

  test('shows the business appearance branding controls', async ({ page }) => { // Test: branding controls
    await page.getByRole('tab', { name: 'Business Appearance', exact: true }).click(); // Open Business Appearance
    const panel = appearancePanel(page); // The Appearance panel
    await expect(panel.getByRole('heading', { name: 'Business Appearance', exact: true })).toBeVisible(); // Heading visible
    await expect(panel.getByText('Brand system', { exact: true })).toBeVisible(); // Brand system text visible
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled(); // Save disabled until change

    await expect(panel.getByRole('heading', { name: 'Light Theme Logo', exact: true })).toBeVisible(); // Light logo heading
    await expect(panel.getByRole('heading', { name: 'Dark Theme Logo', exact: true })).toBeVisible(); // Dark logo heading
    for (const name of ['Upload light theme logo', 'Remove light theme logo', 'Upload dark theme logo', 'Remove dark theme logo', 'Upload favicon', 'Remove favicon']) { // Logo/favicon buttons
      await expect(panel.getByRole('button', { name, exact: true })).toBeVisible(); // Each button visible
    }

    await expect(panel.getByPlaceholder('Enter your page title (e.g., PAS Digital Technology)')).toBeEditable(); // Page title field editable
    await expect(panel.getByText('Favicon', { exact: true })).toBeVisible(); // Favicon label visible
    await expect(panel.getByText('Page title', { exact: true })).toBeVisible(); // Page title label visible
    await expect(panel.getByText(/Selected color/i)).toBeVisible(); // Selected color text visible
    await expect(panel.getByRole('radio')).toHaveCount(6); // Six color radios exist
    await expect(panel.getByRole('radio', { checked: true })).toHaveCount(1); // Exactly one color is selected
  });

  test('shows the navigation setup and ordering controls', async ({ page }) => { // Test: navigation settings
    await page.getByRole('tab', { name: 'Navigation Settings', exact: true }).click(); // Open Navigation Settings
    const panel = navigationPanel(page); // The Navigation panel
    await expect(panel.getByRole('heading', { name: 'Navigation Settings', exact: true })).toBeVisible(); // Heading visible
    await expect(panel.getByRole('link', { name: /Customize Navigation guide/i })).toHaveAttribute('href', 'https://docs.franmantra.com/docs/how-to/customize-navigation'); // Docs link points to the guide
    await expect(panel.getByRole('button', { name: 'Reset', exact: true })).toBeEnabled(); // Reset enabled
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled(); // Save disabled until change

    await expect(panel.getByRole('tab', { name: 'Setup & Order', exact: true })).toHaveAttribute('aria-selected', 'true'); // Setup & Order selected
    await expect(panel.getByRole('tab', { name: /Sidebar Design/i })).toBeVisible(); // Sidebar Design tab visible
    await expect(panel.getByRole('heading', { name: 'Navigation Setup', exact: true })).toBeVisible(); // Navigation Setup heading
    await expect(panel.getByRole('heading', { name: 'Top Navbar', exact: true })).toBeVisible(); // Top Navbar heading
    await expect(panel.getByRole('heading', { name: 'More Menu', exact: true })).toBeVisible(); // More Menu heading

    for (const name of ['Top Navbar Navigation stays at the top.', 'Left Sidebar Navigation appears in the left sidebar.']) { // Layout options
      await expect(panel.getByRole('button', { name, exact: true })).toBeVisible(); // Each layout option visible
    }
    for (const module of ['Accounts', 'Contacts', 'Workflow', 'Pipeline', 'Tasks', 'Calendar', 'Reports', 'Social']) { // Modules
      await expect(panel.getByRole('button', { name: `Drag ${module}`, exact: true })).toBeVisible(); // Each drag handle visible
      await expect(panel.getByText(module, { exact: true }).first()).toBeVisible(); // Each module label visible
    }
    await expect(panel.getByRole('button', { name: 'Move Accounts up', exact: true })).toBeDisabled(); // First item cannot move up
    await expect(panel.getByRole('button', { name: 'Move Accounts down', exact: true })).toBeEnabled(); // First item can move down
    await expect(panel.getByRole('button', { name: 'Move Social down', exact: true })).toBeDisabled(); // Last item cannot move down
  });

  test('shows the phone numbers list and empty state', async ({ page }) => { // Test: Phone Numbers tab
    await page.getByRole('tab', { name: 'Phone Numbers', exact: true }).click(); // Open Phone Numbers
    const panel = phonePanel(page); // The Phone Numbers panel
    await expect(panel.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible

    const table = panel.getByRole('table'); // The phone numbers table
    await expect(table).toBeVisible(); // Table visible
    for (const name of ['Numbers', 'Friendly Name', 'Created At', 'Updated At', 'Actions']) { // Expected columns
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible(); // Empty state heading
    await expect(panel.getByText('There is nothing to display here yet.', { exact: true })).toBeVisible(); // Empty state message
    await expect(panel.getByText(/0 of 0 rows? selected/i)).toBeVisible(); // Zero rows selected
    await expect(panel.getByText('Page 1 of 1', { exact: true })).toBeVisible(); // Only one page
    await expect(panel.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20'); // Default is 20 rows
    await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // Next page disabled
  });

  test('shows territory routing disabled by default', async ({ page }) => { // Test: Territory routing
    await page.getByRole('tab', { name: 'Territory Settings', exact: true }).click(); // Open Territory Settings
    const panel = territoryPanel(page); // The Territory panel
    await expect(panel.getByRole('heading', { name: 'Territory settings', exact: true })).toBeVisible(); // Heading visible
    await expect(panel.getByText('Territory routing', { exact: true })).toBeVisible(); // Territory routing label visible
    const routing = panel.getByRole('switch', { name: 'Enable territory routing', exact: true }); // The routing switch
    await expect(routing).not.toBeChecked(); // Switch is off
    await expect(panel.getByText('Off', { exact: true })).toBeVisible(); // "Off" text visible
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeDisabled(); // Save disabled until change
    await expect(panel.getByText('Territory routing is turned off', { exact: true })).toBeVisible(); // Off message visible
  });

  test('opens the brand domain dialog and closes it without changes', async ({ page }) => { // Test: brand domain dialog
    await businessPanel(page).getByRole('button', { name: 'Connect Brand Domain', exact: true }).click(); // Click Connect Brand Domain
    const dialog = brandDomainDialog(page); // The Custom Domain dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByText('Connect an exact host as the CRM brand domain for this business.', { exact: true })).toBeVisible(); // Helper text visible
    await expect(dialog.getByRole('heading', { name: 'Connect Brand Domain', exact: true })).toBeVisible(); // Heading visible
    await expect(dialog.getByRole('button', { name: /Brand Domain/i })).toBeVisible(); // Brand Domain option visible
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeVisible(); // Continue button visible
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without changes
    await expect(dialog).toBeHidden(); // Dialog hidden
    await expect(businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true })).toBeVisible(); // Back on the profile form
  });

  test('keeps the business settings after refresh', async ({ page }) => { // Test: refresh persistence
    const nameInput = businessPanel(page).getByPlaceholder('eg. Sunshine Bakery', { exact: true }); // The business name field
    await expect(nameInput).toHaveValue(/.+/, { timeout: 20_000 }); // It has a saved value
    const businessName = await nameInput.inputValue(); // Read the business name
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(businessUrl); // Still on the business settings URL
    await expect(page.getByRole('tab', { name: 'Business Details', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // Business Details still selected
    await expect(nameInput).toHaveValue(businessName, { timeout: 20_000 }); // Business name is unchanged
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
