// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/contacts.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SubAccount Contacts
// File: contacts.spec.js   |   Pages: /contacts and /contacts/import
// Run:  npm.cmd run test:contacts -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the All Contacts table, toolbar, and pagination.
//   2. Search for an unmatched contact and clear the search.
//   3. Open Filters, add and remove an incomplete filter, and close.
//   4. Open Sort, search its field list, and close without applying.
//   5. Check the bulk-action history and Trash tables.
//   6. Enter an unsaved contact draft, close, and confirm it resets.
//   7. Check the import history and the wizard's required contact type.
//   8. Preview a sample CSV, close without importing, and refresh to clear the draft.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl } from '../../test-support/authentication';
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const contactsUrl = new URL('/contacts', baseUrl).href;
const importUrl = new URL('/contacts/import', baseUrl).href;
const email = agencyEmail;
const password = agencyPassword;

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Contacts', () => {
  test.setTimeout(180_000);
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');

  test.beforeEach(async ({ page }) => {
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('navigation').getByRole('link', { name: 'Contacts', exact: true }).click();
    await expect(page).toHaveURL(contactsUrl);
    await expect(page.getByRole('tab', { name: 'All Contacts', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the All Contacts columns, toolbar, and pagination', async ({ page }) => {
    const contacts = page.getByRole('tabpanel', { name: 'All Contacts', exact: true });
    for (const name of [
      'Name', 'Lead Score', 'Email', 'Phone Number', 'Account', 'Tags', 'Assigned To',
      'Street', 'City', 'State', 'Zip', 'Country', 'Source', 'Created At', 'Updated At', 'Actions',
    ]) {
      await expect(contacts.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    for (const name of ['Filters', 'Sort', 'Add Contact', 'Export', 'View']) {
      await expect(contacts.getByRole('button', { name, exact: true })).toBeEnabled();
    }
    await expect(contacts.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    await expect(contacts.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched contact search', async ({ page }) => {
    const contacts = page.getByRole('tabpanel', { name: 'All Contacts', exact: true });
    const search = contacts.getByRole('textbox', { name: 'Search records...', exact: true });
    await search.fill(`pw-${randomUUID()}`);
    await expect(contacts.getByRole('heading', { name: 'No records found', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    await expect(contacts.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('blocks an incomplete filter and returns to the empty filter state', async ({ page }) => {
    const contacts = page.getByRole('tabpanel', { name: 'All Contacts', exact: true });
    await contacts.getByRole('button', { name: 'Filters', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const empty = dialog.getByRole('heading', { name: 'No filters applied', exact: true });
    const reset = dialog.getByRole('button', { name: 'Reset all', exact: true });
    await expect(empty).toBeVisible();
    await expect(reset).toBeDisabled();

    await dialog.getByRole('button', { name: 'Add your first filter', exact: true }).click();
    await expect(dialog.getByRole('combobox', { name: 'Match filters', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Select field', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Apply filters', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Remove filter', exact: true }).click();
    await expect(empty).toBeVisible();
    await expect(reset).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('searches the sort field list without applying a sort', async ({ page }) => {
    const contacts = page.getByRole('tabpanel', { name: 'All Contacts', exact: true });
    await contacts.getByRole('button', { name: 'Sort', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const first = dialog.getByRole('button', { name: 'First Name', exact: true });
    const last = dialog.getByRole('button', { name: 'Last Name', exact: true });
    await expect(first).toBeVisible();
    await expect(last).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Ascending', exact: true })).toBeVisible();

    const search = dialog.getByRole('textbox', { name: 'Search fields...', exact: true });
    await search.fill('Last Name');
    await expect(last).toBeVisible();
    await expect(first).toBeHidden();
    await search.clear();
    await expect(first).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('navigates between bulk-action history, Trash, and All Contacts', async ({ page }) => {
    await page.getByRole('tab', { name: 'View Bulk Action', exact: true }).click();
    const history = page.getByRole('tabpanel', { name: 'View Bulk Action', exact: true });
    for (const name of ['Action Label', 'Type', 'Status', 'Stats', 'Created At', 'Updated At', 'Actions']) {
      await expect(history.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }

    await page.getByRole('tab', { name: 'Trash', exact: true }).click();
    const trash = page.getByRole('tabpanel', { name: 'Trash', exact: true });
    for (const name of ['Name', 'Email', 'Phone Number', 'Actions']) {
      await expect(trash.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await page.getByRole('tab', { name: 'All Contacts', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'All Contacts', exact: true }).getByRole('table')).toBeVisible();
  });

  test('checks Create Contact fields and clears the draft when closed', async ({ page }) => {
    const add = page.getByRole('tabpanel', { name: 'All Contacts', exact: true })
      .getByRole('button', { name: 'Add Contact', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Create Contact', exact: true });
    const first = dialog.getByPlaceholder('e.g. John', { exact: true });
    const last = dialog.getByPlaceholder('e.g. Doe', { exact: true });
    const address = dialog.getByPlaceholder('e.g. someone@example.com', { exact: true });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });

    await add.click();
    await expect(dialog.getByText('Enter at least one of first name, last name, email, or phone.', { exact: true }))
      .toBeVisible();
    for (const name of ['Source', 'Account', 'Country', 'State', 'City', 'Timezone']) {
      await expect(dialog.getByRole('combobox', { name, exact: true })).toBeVisible();
    }
    for (const name of ['Emails', 'Text Messages', 'Calls']) {
      await expect(dialog.getByRole('switch', { name, exact: true })).toBeVisible();
    }
    await first.fill('PW Draft');
    await last.fill('Contact');
    await address.fill(`pw-${randomUUID()}@example.com`);
    await close.click();
    await expect(dialog).toBeHidden();

    await add.click();
    for (const field of [first, last, address]) {
      await expect(field).toHaveValue('');
    }
    await close.click();
  });

  test('opens import history and requires a supported import type', async ({ page }) => {
    const contacts = page.getByRole('tabpanel', { name: 'All Contacts', exact: true });
    await contacts.getByRole('button', { name: '', exact: true })
      .and(contacts.locator('button[aria-haspopup="menu"]')).click();
    await page.getByRole('menuitem', { name: 'Import Contacts', exact: true }).click();
    await expect(page).toHaveURL(importUrl);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Import Contacts', exact: true }))
      .toBeVisible({ timeout: 20_000 });
    for (const name of ['Import file', 'Size', 'User', 'Status', 'Created At']) {
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await main.getByRole('button', { name: 'Upload', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Step 1 of 4', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: 'CONTACT', exact: true })).not.toBeChecked();
    await expect(dialog.getByRole('checkbox', { name: /^OPPORTUNITY/ })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(dialog.getByText('At least one type is required', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Step 1 of 4', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('previews a sample CSV without importing and clears the draft on refresh', async ({ page }) => {
    await page.goto(importUrl, { waitUntil: 'domcontentloaded' });
    const upload = page.getByRole('main').getByRole('button', { name: 'Upload', exact: true });
    await upload.click();
    const dialog = page.getByRole('dialog');
    const contact = dialog.getByRole('checkbox', { name: 'CONTACT', exact: true });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });
    await contact.check();
    await next.click();
    await expect(dialog.getByText('Step 2 of 4', { exact: true })).toBeVisible();
    await expect(dialog.getByText('CSV files only, up to 50MB', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('combobox', { name: 'Import Options', exact: true })).toBeVisible();

    const fileName = `pw-contacts-${randomUUID()}.csv`;
    await dialog.locator('input[type="file"]').setInputFiles({
      name: fileName,
      mimeType: 'text/csv',
      buffer: Buffer.from('First Name,Last Name,Email\nPW,Draft,pw-draft@example.com\n'),
    });
    await expect(dialog.getByText(fileName, { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'File insights 1 rows · 1 unique · 0 duplicates', exact: true }))
      .toBeVisible();
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('cell', { name: fileName, exact: true })).toHaveCount(0);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await upload.click();
    await expect(dialog.getByText('Step 1 of 4', { exact: true })).toBeVisible();
    await expect(contact).not.toBeChecked();
    await contact.check();
    await next.click();
    await expect(dialog.getByRole('button', { name: 'Choose File', exact: true })).toBeVisible();
    await expect(dialog.getByText(fileName, { exact: true })).toBeHidden();
    await close.click();
  });
});
