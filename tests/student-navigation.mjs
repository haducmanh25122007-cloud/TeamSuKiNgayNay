import assert from 'node:assert/strict';
import { base, start } from './harness.mjs';

const { context, close } = await start();

async function checkVisitorNavigation(width, theme) {
  const ctx = await context({ viewport: { width, height: 840 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(value => {
    localStorage.setItem('skn.theme', value);
    if (location.pathname === '/') localStorage.setItem('skn.sim', 'loading');
    else localStorage.removeItem('skn.sim');
  }, theme);
  const selected = page.locator('#site-nav a[aria-current="page"]');
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.loading').waitFor();
    assert.equal(await page.locator('.site-footer').isVisible(), false);
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.locator('main h1').first().waitFor();
    assert.equal(await selected.getAttribute('aria-label'), 'Trang chủ');
    assert.ok(await page.locator('.site-footer').isVisible());
    assert.equal(await page.locator('main').evaluate(el => getComputedStyle(el).backgroundColor), background);
    const curves = await selected.evaluate(el => ['::before', '::after'].map(pseudo => {
      const css = getComputedStyle(el, pseudo);
      return css.display !== 'none' && css.backgroundImage.includes('radial-gradient') && css.pointerEvents === 'none';
    }));
    assert.deepEqual(curves, [width > 760, width > 760]);
    for (const label of ['Trục thời gian', 'Kho tư liệu', 'Ôn thi THPT']) {
      await page.locator('#site-nav').getByRole('link', { name: label, exact: true }).click();
      await page.locator('#site-nav [aria-current="page"][aria-label="' + label + '"]').waitFor();
      assert.equal(await selected.count(), 1);
    }
    await page.goBack();
    await page.locator('#site-nav [aria-current="page"][aria-label="Kho tư liệu"]').waitFor();
    console.log('✓ Tải trang và chuyển mục khách', width, theme);
  } finally {
    await ctx.close();
  }
}

async function checkNavigation(role, width, height) {
  const dashboard = role + '-dashboard';
  const dashboardReady = role === 'student' ? '.student-home' : '.kpi';
  const mobile = width <= 760;
  const ctx = await context({ viewport: { width, height }, reducedMotion: 'no-preference', hasTouch: mobile });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const motion = page.locator('#tet-motion');
  const home = page.locator(mobile ? '.student-topbar-brand' : '.student-rail-tools [aria-label="Trang chủ"]');
  const course = page.locator('#site-nav [aria-label="Giáo trình"]');
  const accountLink = async name => {
    await page.click('#account-menu');
    await page.locator('#account-list').getByRole('link', { name }).click();
  };
  async function checkPage(route, ready, running = false) {
    await page.waitForURL(url => url.pathname.endsWith('/pages/' + route + '.html'));
    await page.locator(ready).first().waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    assert.ok(await page.locator('body.student-workspace #site-nav').isVisible(), route);
    assert.equal(await motion.getAttribute('aria-pressed'), String(running), route);
    assert.equal(await page.getAttribute('body', 'data-festival-motion'), running ? 'running' : 'paused');
    assert.ok(await page.locator('.tet-falling-scene').count(), route);
    if (role === 'student') assert.ok(await course.isVisible(), route);
    assert.ok(await page.locator('#site-nav a[href$="' + dashboard + '.html"]').isVisible(), route);
    assert.ok(await home.isVisible(), route);
    const { width, height } = page.viewportSize();
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      clipped: [...document.querySelectorAll('#site-nav a, .student-rail-tools a, .appearance-button')].filter(a => {
        const box = a.getBoundingClientRect();
        return box.width && (box.top < -1 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1);
      }).map(a => a.title)
    }));
    assert.ok(layout.overflow <= 1, route + ' · tràn ngang ' + layout.overflow + 'px');
    assert.deepEqual(layout.clipped, [], route + ' · nút nằm ngoài màn hình ' + width + '×' + height);
    assert.deepEqual(errors, []);
  }
  try {
    await page.goto(base + 'pages/login.html');
    await page.click('[data-role="' + role + '"]');
    await checkPage(dashboard, dashboardReady, true);
    // Các mục điều hướng và đèn lồng vẫn phải chừa đủ chỗ cho hai nút cuối.
    await page.setViewportSize(mobile ? { width: 320, height: 640 } : { width: 1280, height: 660 });
    await checkPage(dashboard, dashboardReady, true);
    await page.setViewportSize({ width, height });
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'false');
    if (mobile) await accountLink('Cài đặt');
    else await page.click('.student-rail-tools [aria-label="Cài đặt"]');
    await checkPage('settings', '#theme-mode');
    await page.selectOption('#theme-mode', 'dark');
    await page.selectOption('#book-choice', 'CTST');
    await page.click('main form button[type=submit]');
    await page.locator('html[data-theme=dark]').waitFor();
    await page.reload();
    await checkPage('settings', '#theme-mode');
    assert.equal(await page.inputValue('#book-choice'), 'CTST');
    assert.equal(await page.inputValue('#theme-mode'), 'dark');
    await home.click();
    await checkPage(dashboard, dashboardReady);
    await accountLink('Hồ sơ cá nhân');
    await checkPage('profile', '#name');
    await page.click('.tools a[aria-label="Thông báo"]');
    await checkPage('notifications', '#read-all');
    {
      await course.click();
      await checkPage(role === 'student' ? 'student-timeline' : 'visitor-preview', '#lesson-title');
      assert.equal(await course.getAttribute('aria-current'), 'page');
      assert.equal(await page.inputValue('#lesson-book'), 'CTST');
      assert.equal(await page.locator('main a[href*="vietjack" i]').count(), 0);
    }
    await motion.click();
    await page.locator(mobile ? '#site-nav a[aria-label="Tổng quan"]' : '.student-rail-brand').click();
    await checkPage(dashboard, dashboardReady, true);
    console.log('✓ Điều hướng', role, width + '×' + height);
  } finally {
    await ctx.close();
  }
}

try {
  await checkVisitorNavigation(1366, 'light');
  await checkVisitorNavigation(390, 'dark');
  for (const role of ['student', 'teacher', 'admin']) {
    await checkNavigation(role, 1366, 768);
    await checkNavigation(role, 390, 844);
  }
} finally {
  await close();
}
