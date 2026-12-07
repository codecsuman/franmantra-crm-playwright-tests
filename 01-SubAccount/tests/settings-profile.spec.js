// @ts-check
import { test, expect } from '@playwright/test';

const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';
const profileUrl = 'https://uat.franmantra.com/setting?tab=profile';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('FranMantra Profile Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto('https://uat.franmantra.com/login');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Profile', exact: true }).click();
    await expect(page).toHaveURL(profileUrl);
    // The form shell appears before the saved profile data arrives.
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
  });

  test('loads profile details in read-only mode', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Profile', exact: true })).toHaveAttribute('aria-selected', 'true');
    for (const name of ['profile.firstName', 'profile.lastName', 'email', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(`input[name="${name}"]`)).toBeDisabled();
    }
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Use on all outgoing messages', exact: true })).toBeDisabled();
  });

  test('enables profile edits while keeping the login email locked', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    for (const name of ['profile.firstName', 'profile.lastName', 'contact', 'profile.street', 'profile.street2', 'profile.zip']) {
      await expect(page.locator(`input[name="${name}"]`)).toBeEditable();
    }
    await expect(page.getByPlaceholder('eg. john@example.com')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Password', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Edit Profile', exact: true })).toBeVisible();
  });

  test('cancels an unsaved name edit and preserves it after refresh', async ({ page }) => {
    const firstName = page.getByPlaceholder('eg. John', { exact: true });
    const original = await firstName.inputValue();
    await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
    await firstName.fill(`${original} Playwright`);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    const displayedAfterCancel = await firstName.inputValue();
    await expect(firstName).toBeDisabled();
    await page.reload();
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email, { timeout: 20_000 });
    await expect(firstName).toHaveValue(original);
    await expect(page).toHaveURL(profileUrl);
    expect(displayedAfterCancel, 'Cancel should immediately restore the saved first name').toBe(original);
  });

  test('opens security settings and the official setup guides', async ({ page }) => {
    await page.getByRole('tab', { name: 'Account Security', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Account Security', exact: true });
    await expect(panel.getByRole('heading', { name: 'Sign-in accounts', exact: true })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Two-factor authentication', exact: true })).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Sign-in account guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/connect-sign-in-account',
    );
    await expect(panel.getByRole('link', { name: 'Two-factor setup guide (opens in a new tab)', exact: true })).toHaveAttribute(
      'href', 'https://docs.franmantra.com/docs/how-to/set-up-two-factor-authentication',
    );
    await page.getByRole('tab', { name: 'Profile', exact: true }).click();
    await expect(page.getByPlaceholder('eg. john@example.com')).toHaveValue(email);
  });

  test('shows weekly availability and task notification settings', async ({ page }) => {
    await page.getByRole('tab', { name: 'Availability', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Availability', exact: true });
    await expect(panel.getByRole('heading', { name: 'Weekly Available Hours', exact: true })).toBeVisible();
    await expect(panel.getByRole('checkbox')).toHaveCount(7);
    for (const day of ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']) {
      await expect(panel.getByText(day, { exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('heading', { name: 'Task Notification Settings', exact: true })).toBeVisible();
    await expect(panel.getByRole('switch')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Save changes', exact: true })).toBeVisible();
  });

  test('switches between calendar and video connection panels', async ({ page }) => {
    await page.getByRole('tab', { name: 'Connections', exact: true }).click();
    const panel = page.getByRole('tabpanel', { name: 'Connections', exact: true });
    await expect(panel.getByRole('tab', { name: 'Calendars', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('tabpanel', { name: 'Calendars', exact: true })).toBeVisible();
    await panel.getByRole('tab', { name: 'Video Conferencing', exact: true }).click();
    await expect(panel.getByRole('tab', { name: 'Video Conferencing', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('tabpanel', { name: 'Video Conferencing', exact: true })).toBeVisible();
    await panel.getByRole('tab', { name: 'Calendars', exact: true }).click();
    await expect(panel.getByRole('tabpanel', { name: 'Calendars', exact: true })).toBeVisible();
  });
});
