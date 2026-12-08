const { chromium } = require('@playwright/test');
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const envFile = resolve(__dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

(async () => {
  const base = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(new URL('/login', base).href, { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="email"]').fill(process.env.FRANMANTRA_SUPERADMIN_EMAIL);
  await page.getByRole('button', { name: 'Proceed', exact: true }).click();
  await page.locator('input[name="password"]').fill(process.env.FRANMANTRA_SUPERADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Account menu', exact: true }).waitFor({ timeout: 30000 });

  await page.goto(new URL('/setting?tab=stripeWebhooks', base).href, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  console.log('=== OPEN SETTINGS MENU ===');
  await page.getByRole('button', { name: 'Open settings menu', exact: true }).click().catch(e => console.log('menu btn err', e.message));
  await page.waitForTimeout(1200);
  console.log('BODY after menu:\n' + (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n').slice(0, 1500));
  console.log('links:', (await page.locator('a[href]').evaluateAll(els => els.map(e => `${(e.textContent||'').trim().replace(/\s+/g,' ')} -> ${e.getAttribute('href')}`))).join('\n'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  console.log('\n=== CLICK PREVIEW SETUP ===');
  await page.getByRole('button', { name: 'Preview setup', exact: true }).click();
  await page.waitForTimeout(1500);
  const dialogs = page.getByRole('dialog');
  console.log('dialog count', await dialogs.count());
  for (let i = 0; i < await dialogs.count(); i++) {
    console.log(`DIALOG[${i}] nameattr:`, await dialogs.nth(i).getAttribute('aria-label'), '| labelledby:', await dialogs.nth(i).getAttribute('aria-labelledby'));
    console.log((await dialogs.nth(i).innerText()).replace(/\n{2,}/g, '\n').slice(0, 3000));
    const inter = await dialogs.nth(i).locator('button, a, input, code, pre, [role="tab"], [role="switch"], [role="checkbox"]').evaluateAll(els =>
      els.map(e => `${e.tagName}[${e.getAttribute('role')||''}] "${(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,80)}"`)
    );
    console.log('INTERACTIVE:\n' + inter.join('\n'));
  }

  await browser.close();
})();
