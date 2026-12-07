/** Uses the running frontend and fixture API responses only. No backend writes. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.resolve(process.env.DESIGN_TOOLKIT_ROOT ?? '../design-engineering', 'package.json'));
const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
const base = process.env.DESIGN_BASE_URL ?? 'http://localhost:3100';
const browser = await chromium.launch();
let cases = 0;
try {
  for (const role of ['citizen', 'agent', 'supervisor', 'consular_admin']) {
    const context = await browser.newContext();
    let user = { name: 'Awa Koné', first_name: 'Awa', last_name: 'Koné', email: 'fixture@example.test', role, email_verified: role === 'citizen' };
    let profileFails = false;
    let passwordFails = true;
    let passwordBody;
    const unexpected = [];
    await context.route('**/api/v1/**', async route => {
      const endpoint = new URL(route.request().url()).pathname.split('/api/v1')[1];
      let data = []; let status = 200; let message; let errors;
      if (endpoint === '/auth/refresh-token') data = { access_token: 'fixture-token', user, expires_in: '3600', refresh_expires_in: '86400', remember_me: false };
      else if (endpoint === '/auth/profile') {
        assert.equal(route.request().method(), 'PUT');
        if (profileFails) { status = 422; message = 'Fixture profile error'; errors = { first_name: ['Fixture invalid name'] }; }
        else { user = { ...user, ...route.request().postDataJSON() }; user.name = `${user.first_name} ${user.last_name}`; data = user; }
      } else if (endpoint === '/auth/change-password') {
        assert.equal(route.request().method(), 'PUT');
        passwordBody = route.request().postDataJSON();
        if (passwordFails) { status = 422; message = 'Fixture password error'; errors = { current_password: ['Fixture incorrect password'] }; }
      } else if (endpoint === '/notifications/unread-count') data = { unread_count: 0 };
      else if (endpoint === '/applications') data = ['draft', 'awaiting_payment', 'submitted', 'in_review', 'returned', 'approved', 'rejected', 'accepted', 'validated'].map((status, index) => ({ key: `fixture-${index}`, status, service_configuration_key: 'fixture-config', submitted_at: null }));
      else if (!['/notifications', '/services'].includes(endpoint)) unexpected.push(endpoint);
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ data, message, errors }) });
    });
    const page = await context.newPage();
    await page.goto(`${base}/profile`);
    await page.getByRole('heading', { name: 'Informations personnelles', exact: true }).waitFor();
    for (const locale of ['fr', 'en']) {
      await page.selectOption('#profile-language', locale);
      await page.getByRole('heading', { name: locale === 'fr' ? 'Sécurité' : 'Security', exact: true }).waitFor();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${role}/${locale}/${width}: overflow`);
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        assert.deepEqual(axe.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), [], `${role}/${locale}/${width}: accessibility`);
        if (role === 'citizen' && locale === 'fr' && [390, 1440].includes(width)) await page.screenshot({ path: `/tmp/econsulat-profile-${width}.png`, fullPage: true });
        const geometry = await page.locator('[data-slot=status-pill]').evaluate(element => {
          const style = getComputedStyle(element);
          return [style.height, style.paddingTop, style.paddingBottom, style.paddingLeft, style.paddingRight, style.marginTop, style.marginBottom, style.alignItems, style.verticalAlign];
        });
        assert.deepEqual(geometry, ['28px', '0px', '0px', '10px', '10px', '0px', '0px', 'center', 'middle']);
        cases++;
      }
    }
    if (role === 'citizen') {
      await page.goto(`${base}/dashboard`);
      await page.waitForFunction(() => document.querySelectorAll('td [data-slot=status-pill]').length === 9);
      for (const locale of ['fr', 'en']) {
        // Use the real shell language control so the dictionary updates with its usual event.
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.locator('.workspace-account select:visible').selectOption(locale);
        for (const width of [390, 1440]) {
          await page.setViewportSize({ width, height: 1000 });
          const geometries = await page.locator('td [data-slot=status-pill]').evaluateAll(elements => elements.map(element => {
            const style = getComputedStyle(element);
            return [style.height, style.padding, style.margin, style.alignItems, style.verticalAlign];
          }));
          assert.equal(geometries.length, 9);
          for (const geometry of geometries) assert.deepEqual(geometry, ['28px', '0px 10px', '0px', 'center', 'middle']);
        }
      }
      await page.goto(`${base}/profile`);
    }
    await page.reload();
    await page.getByRole('heading', { name: 'Personal information', exact: true }).waitFor();
    await page.locator('input[name=first_name]').fill('Aya');
    profileFails = true;
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.getByText('Fixture invalid name', { exact: true }).first().waitFor();
    assert.equal(await page.locator('input[name=first_name]').getAttribute('aria-invalid'), 'true');
    profileFails = false;
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.getByText('Your name has been updated.', { exact: true }).waitFor();
    await page.getByText('Aya Koné', { exact: true }).first().waitFor();
    await page.locator('input[name=current_password]').fill('Old-Password-123');
    await page.locator('input[name=new_password]').fill('New-Password-123');
    await page.locator('input[name=new_password_confirmation]').fill('New-Password-123');
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await page.getByText('Fixture incorrect password', { exact: true }).first().waitFor();
    assert.deepEqual(passwordBody, { current_password: 'Old-Password-123', new_password: 'New-Password-123', new_password_confirmation: 'New-Password-123' });
    passwordFails = false;
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await page.waitForURL('**/login');
    assert.deepEqual(unexpected, []);
    await context.close();
  }
  console.log(`Profile audit passed: ${cases} responsive/accessibility cases, four roles, FR/EN, profile errors/save, password errors/reconnection, persisted language, and nine dossier status geometries in FR/EN.`);
} finally { await browser.close(); }
