// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/social.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Social
// File: social.spec.js   |   Page: /social
// Run:  npm.cmd run test:social -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Tabs All Platforms / Linkedin / Facebook / Instagram / Shared Posts /
//      Mapping / Dashboard; post columns and toolbar.
//   2. View List/Card; Filter dialog (platform checkboxes) closes without
//      applying.
//   3. Row actions View/Edit/Publish/Delete.
//   4. Create Post dialog fields; draft discarded on Cancel; platform selector.
//   5. Platform tabs, Shared Posts, Mapping and Dashboard overview.
//   6. Refresh keeps Social open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const loginUrl = 'https://uat.franmantra.com/login'; // Login page URL
const homeUrl = 'https://uat.franmantra.com/'; // Home page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Social traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

function socialTable(page) { // Helper: the posts table
  return page.getByRole('table'); // First table on the page
}

function postRows(page) { // Helper: the post data rows
  return socialTable(page).locator('tbody tr'); // Body rows of the posts table
}

function tableHeader(page, name) { // Helper: a table header cell by its text
  return socialTable(page).locator('thead').getByText(name, { exact: true }); // Header text inside thead
}

function createPostButton(page) { // Helper: the Create Post button
  return page.getByRole('button', { name: 'Create Post', exact: true }).first(); // First Create Post button
}

function rowActionButton(page) { // Helper: the actions button in the first row's last cell
  return postRows(page).first().locator('td').last().locator('button').last(); // Last button in the last cell of row 1
}

test.describe('FranMantra Social', () => { // Group all Social checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Social
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await expect(page).toHaveURL(homeUrl, { timeout: 20_000 }); // 6) Land on home
    await page.getByRole('navigation').getByRole('link', { name: 'Social', exact: true }).click(); // 7) Open Social from the nav
    await expect(page).toHaveURL(/\/social/, { timeout: 20_000 }); // 8) Confirm the URL contains /social
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 }); // 9) All Platforms selected
    await expect(createPostButton(page)).toBeVisible({ timeout: 20_000 }); // 10) Create Post visible
    await expect(socialTable(page)).toBeVisible({ timeout: 20_000 }); // 11) Table visible
  });

  test('shows the Social Hub tabs, toolbar and post columns', async ({ page }) => { // Test: tabs + toolbar + columns
    for (const name of ['All Platforms', 'Linkedin', 'Facebook', 'Instagram', 'Shared Posts', 'Mapping', 'Dashboard']) { // Expected tabs
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible(); // Each tab visible
    }
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Platforms selected
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible(); // Filter button visible
    await expect(createPostButton(page)).toBeEnabled(); // Create Post enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    for (const name of ['Post Content', 'Platform', 'Account / Page', 'Status', 'Scheduled At', 'Timezone', 'Local Scheduled Time', 'Posted At', 'Deleted At', 'Actions']) { // Expected columns
      await expect(tableHeader(page, name)).toBeVisible(); // Each header visible
    }
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
    await expect(page.getByRole('main')).toContainText(/rows? selected/i); // Selection counter visible
    await expect(page.getByRole('button', { name: 'Go to first page', exact: true })).toBeVisible(); // First page button visible
    await expect(page.getByRole('button', { name: 'Go to last page', exact: true })).toBeVisible(); // Last page button visible
  });

  test('switches the post list between list and card layouts', async ({ page }) => { // Test: list/card view
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
    await expect(page.getByRole('menu')).toContainText(/Show and reorder columns/i); // Column options text visible
    await page.getByRole('menuitemradio', { name: 'Card', exact: true }).click(); // Switch to Card
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true'); // Card is checked
    // Restore the list layout so later runs start from the default view.
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click(); // Switch back to List
    await page.getByRole('button', { name: 'View', exact: true }).click(); // Open View menu again
    await expect(page.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true'); // List is checked
    await page.keyboard.press('Escape'); // Close the menu
  });

  test('opens the Filter dialog and closes it without applying', async ({ page }) => { // Test: Filter dialog
    await page.getByRole('button', { name: 'Filter', exact: true }).click(); // Click Filter
    const dialog = page.getByRole('dialog'); // The Filter dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await expect(dialog.getByText(/platform/i).first()).toBeVisible(); // Platform section visible
    for (const name of ['Instagram', 'Facebook', 'LinkedIn']) { // Platform checkboxes
      await expect(dialog.getByRole('checkbox', { name, exact: true })).toBeVisible(); // Each checkbox visible
    }
    await expect(dialog.getByText(/account \/ page/i).first()).toBeVisible(); // Account / Page section visible
    await expect(dialog.getByRole('button', { name: 'All accounts', exact: true })).toBeVisible(); // All accounts button visible
    await expect(dialog.getByRole('button', { name: 'Clear all', exact: true })).toBeVisible(); // Clear all button visible
    await expect(dialog.getByRole('button', { name: 'Apply', exact: true })).toBeVisible(); // Apply button visible
    await page.keyboard.press('Escape'); // Close without applying
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens a post actions menu', async ({ page }) => { // Test: row actions menu
    test.skip((await postRows(page).count()) === 0, 'No social posts are available to inspect.'); // Skip if there are no posts
    await rowActionButton(page).click(); // Open the first row's actions menu
    await expect(page.getByRole('menu')).toBeVisible(); // Menu is visible
    for (const name of ['View', 'Edit', 'Publish', 'Delete']) { // Expected menu items
      await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible(); // Each item visible
    }
    await page.keyboard.press('Escape'); // Close the menu
    await expect(page.getByRole('menu')).toBeHidden(); // Menu hidden
  });

  test('opens the Create Post dialog with its fields and discards the draft', async ({ page }) => { // Test: create draft discard
    await createPostButton(page).click(); // Open the Create Post dialog
    const dialog = page.getByRole('dialog'); // The dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    const content = dialog.getByPlaceholder("What's on your mind?"); // Post content box
    await expect(content).toBeEditable(); // Content editable
    await expect(dialog.getByText('Timezone *', { exact: true })).toBeVisible(); // Timezone label visible
    await expect(dialog.getByRole('combobox').first()).toBeVisible(); // Timezone/account dropdown visible
    await expect(dialog.getByText(/^Media$/i)).toBeVisible(); // Media section visible
    await expect(dialog.getByText(/^Platforms$/i)).toBeVisible(); // Platforms section visible
    await expect(dialog.getByRole('button', { name: 'Add Photos or Videos', exact: true })).toBeVisible(); // Add media button
    await expect(dialog.getByRole('button', { name: 'Select Platforms', exact: true })).toBeVisible(); // Select Platforms button
    await expect(dialog.getByRole('heading', { name: 'Post Preview', exact: true })).toBeVisible(); // Post Preview heading
    await expect(dialog.getByRole('heading', { name: 'Selected Accounts (0)', exact: true })).toBeVisible(); // Selected Accounts (0) heading
    await expect(dialog.getByText('No accounts selected', { exact: true })).toBeVisible(); // Empty accounts message
    await expect(dialog.getByRole('button', { name: 'Save Draft', exact: true })).toBeVisible(); // Save Draft button
    await expect(dialog.getByRole('button', { name: 'Post Now (0)', exact: true })).toBeVisible(); // Post Now (0) button

    await content.fill('PW social draft only'); // Type draft content
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await createPostButton(page).click(); // Reopen the dialog
    await expect(content).toHaveValue(''); // Draft content was discarded
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the platform selector in Create Post', async ({ page }) => { // Test: platform selector
    await createPostButton(page).click(); // Open the Create Post dialog
    const dialog = page.getByRole('dialog'); // The dialog
    await dialog.getByRole('button', { name: 'Select Platforms', exact: true }).click(); // Open the platform selector
    await expect(page.getByRole('menu')).toBeVisible(); // The menu opens
    for (const name of ['Facebook', 'Instagram', 'Instagram Business', 'LinkedIn']) { // Platform options
      await expect(page.getByRole('menuitemcheckbox', { name, exact: true })).toBeVisible(); // Each option visible
    }
    await page.keyboard.press('Escape'); // Close the selector
    await expect(dialog).toBeVisible(); // Back on the dialog
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('switches to the platform-specific tabs', async ({ page }) => { // Test: platform tabs
    const linkedinPanel = page.getByRole('tabpanel', { name: 'Linkedin', exact: true }); // LinkedIn panel
    await page.getByRole('tab', { name: 'Linkedin', exact: true }).click(); // Open LinkedIn tab
    await expect(page.getByRole('tab', { name: 'Linkedin', exact: true })).toHaveAttribute('aria-selected', 'true'); // LinkedIn selected
    await expect(linkedinPanel).toBeVisible(); // LinkedIn panel visible
    await expect(linkedinPanel.getByText('Page :', { exact: true })).toBeVisible(); // Page label visible
    await expect(linkedinPanel.getByRole('combobox').first()).toBeVisible({ timeout: 20_000 }); // Page dropdown visible
    await expect(linkedinPanel.getByRole('button', { name: 'Create Post', exact: true })).toBeVisible({ timeout: 20_000 }); // Create Post visible
    await expect(tableHeader(page, 'Stats')).toBeVisible(); // Stats column visible

    const facebookPanel = page.getByRole('tabpanel', { name: 'Facebook', exact: true }); // Facebook panel
    await page.getByRole('tab', { name: 'Facebook', exact: true }).click(); // Open Facebook tab
    await expect(page.getByRole('tab', { name: 'Facebook', exact: true })).toHaveAttribute('aria-selected', 'true'); // Facebook selected
    await expect(facebookPanel).toBeVisible(); // Facebook panel visible
    await expect(facebookPanel.getByText('Page :', { exact: true })).toBeVisible(); // Page label visible
    await expect(facebookPanel.getByRole('button', { name: 'Create Post', exact: true })).toBeVisible({ timeout: 20_000 }); // Create Post visible
    await expect(tableHeader(page, 'Deleted At')).toBeVisible(); // Deleted At column visible

    const instagramPanel = page.getByRole('tabpanel', { name: 'Instagram', exact: true }); // Instagram panel
    await page.getByRole('tab', { name: 'Instagram', exact: true }).click(); // Open Instagram tab
    await expect(page.getByRole('tab', { name: 'Instagram', exact: true })).toHaveAttribute('aria-selected', 'true'); // Instagram selected
    await expect(instagramPanel).toBeVisible(); // Instagram panel visible
    await expect(instagramPanel.getByText('Account :', { exact: true })).toBeVisible(); // Account label visible
    await expect(instagramPanel.getByRole('button', { name: 'Create Post', exact: true })).toBeVisible({ timeout: 20_000 }); // Create Post visible
    await expect(tableHeader(page, 'Stats')).toBeVisible(); // Stats column visible

    await page.getByRole('tab', { name: 'All Platforms', exact: true }).click(); // Return to All Platforms
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true'); // All Platforms selected
    await expect(tableHeader(page, 'Account / Page')).toBeVisible(); // Account / Page column visible
  });

  test('shows the Shared Posts tab columns', async ({ page }) => { // Test: Shared Posts tab
    await page.getByRole('tab', { name: 'Shared Posts', exact: true }).click(); // Open Shared Posts
    await expect(page.getByRole('tab', { name: 'Shared Posts', exact: true })).toHaveAttribute('aria-selected', 'true'); // Shared Posts selected
    for (const name of ['Content', 'Media Count', 'Shared By', 'Shared Status', 'Shared On', 'Actions']) { // Expected columns
      await expect(tableHeader(page, name)).toBeVisible(); // Each header visible
    }
    await expect(page.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View button visible
  });

  test('opens the Mapping tab with page and form selectors', async ({ page }) => { // Test: Mapping tab
    await page.getByRole('tab', { name: 'Mapping', exact: true }).click(); // Open Mapping
    await expect(page.getByRole('tab', { name: 'Mapping', exact: true })).toHaveAttribute('aria-selected', 'true'); // Mapping selected
    await expect(page.getByText('Page :', { exact: true })).toBeVisible(); // Page label visible
    await expect(page.getByText('Form :', { exact: true })).toBeVisible(); // Form label visible
    await expect(page.getByRole('button', { name: 'Create Mapping', exact: true })).toBeVisible({ timeout: 20_000 }); // Create Mapping button
    await expect.poll(async () => page.getByRole('combobox').count()).toBeGreaterThanOrEqual(2); // At least two dropdowns exist
  });

  test('shows the social Dashboard overview', async ({ page }) => { // Test: Dashboard tab
    await page.getByRole('tab', { name: 'Dashboard', exact: true }).click(); // Open Dashboard
    await expect(page.getByRole('tab', { name: 'Dashboard', exact: true })).toHaveAttribute('aria-selected', 'true'); // Dashboard selected
    await expect(page.getByRole('heading', { name: 'Social Overview', exact: true })).toBeVisible({ timeout: 20_000 }); // Social Overview heading
    for (const name of ['Followers by platform', 'Top accounts', 'Account comparison']) { // Expected sections
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible(); // Each section heading visible
    }
    await expect(page.getByText(/total platforms/i)).toBeVisible(); // Total platforms text visible
    await expect(page.getByText(/total followers/i)).toBeVisible(); // Total followers text visible
  });

  test('keeps Social accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(/\/social/); // Still on /social
    await expect(page.getByRole('tab', { name: 'All Platforms', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // All Platforms selected
    await expect(createPostButton(page)).toBeVisible({ timeout: 20_000 }); // Create Post visible
    await expect(socialTable(page)).toBeVisible({ timeout: 20_000 }); // Table visible
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
