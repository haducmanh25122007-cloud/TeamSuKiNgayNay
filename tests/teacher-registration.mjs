import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, base, preparePage } from './harness.mjs';
const seed = JSON.parse(readFileSync('db.json','utf8'));
const {context,close} = await start();
const errors = [];
try {
  const ctx = await context();
  ctx.on('page', p => {
    p.setDefaultTimeout(10000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  });
  const open = (p, route) => p.goto(base + 'pages/' + route + '.html');
  const p = await ctx.newPage();
  await p.setViewportSize({width:390,height:844});
  const email = 'teacher-registration@example.test';
  const password = 'LichSu-QA-26';
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('skn.data.v1')));
  const user = async () => (await read()).users.find(u => u.email === email);
  await open(p,'register');
  await p.selectOption('#role','teacher');
  await p.fill('#name','Giáo viên thực hành');
  await p.fill('#email',email);
  await p.selectOption('#className','11A1');
  await p.fill('#password',password);
  await p.fill('#confirm',password);
  await p.click('main button[type=submit]');
  await p.getByRole('heading',{name:'Đang chờ duyệt'}).waitFor();
  const initial = await user();
  assert.equal(initial.role,'teacher');
  assert.equal(initial.status,'pending');
  assert.equal(initial.className,'11A1');
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('skn.session')),null);
  async function login(expected) {
    await open(p,'login');
    await p.fill('#email',email);
    await p.fill('#password',password);
    await p.click('main button[type=submit]');
    if (expected) await p.locator('.error-text').filter({hasText:expected}).waitFor();
    else await p.waitForURL('**/teacher-dashboard.html');
  }
  await login('đang chờ');
  const admin = await preparePage(ctx,{width:1440,height:960,theme:'light',uid:'u3'});
  await open(admin,'admin-dashboard');
  await admin.click('a[href*="status=pending"]');
  async function review(decision) {
    await admin.click('[data-review="'+initial.id+'"][data-decision="'+decision+'"]');
    await admin.click('dialog button[type=submit]');
    await admin.waitForSelector('dialog[open]',{state:'detached'});
    const u = await user();
    assert.equal(u.status,decision);
    assert.equal(u.reviewedBy,'u3');
    assert.equal(u.createdAt,initial.createdAt);
    assert.ok(Date.parse(u.updatedAt)>Date.parse(initial.createdAt));
  }
  await review('rejected');
  await login('từ chối');
  await admin.selectOption('#status','rejected');
  await review('active');
  await login();
  await p.waitForSelector('.kpi');
  await p.getByRole('link', { name: 'Tạo lớp', exact: true }).click();
  assert.equal(await p.inputValue('#room-name'), '11A1');
  await p.click('dialog button[type=submit]');
  await p.waitForSelector('#class-code');
  const room = (await read()).classes.find(c => c.teacherId === initial.id);
  assert.equal(room.name, '11A1');
  assert.match(room.code, /^[A-Z2-9]{6}$/);
  assert.equal(await p.locator('#member-list tbody tr').count(), 0);
  await p.click('#add-student');
  await p.fill('#student-email', seed.users.find(u => u.id === 'u1').email);
  await p.click('dialog button[type=submit]');
  await p.waitForSelector('[data-student=u1][data-action=details]');
  console.log('✓ Giáo viên vừa được duyệt tạo lớp đầu tiên và thêm học sinh bằng email ở 390 px.');
  await open(p,'teacher-causality-build');
  for (const grade of ['10','11']) {
    await p.selectOption('#link-grade',grade);
    assert.ok(await p.locator('#saved-links tbody tr').count() > 0);
  }
  console.log('✓ Đăng ký giáo viên trên điện thoại, chờ duyệt, từ chối, xét lại, đăng nhập và lọc lớp.');
  const s = await preparePage(ctx,{width:390,height:844,theme:'light',uid:'u1'});
  await open(s,'student-causality');
  for (const g of [10,11]) {
    await s.selectOption('#graph-grade',String(g));
    const topics = seed.periods.filter(row=>row.grade===g);
    for (const t of topics) {
      await s.selectOption('#graph-topic',t.id);
      for(const l of seed.lessons.filter(l=>l.periodId===t.id)) {
        const id = l.relatedEventIds[0];
        await s.selectOption('#focus',id);
        assert.ok(await s.locator('[data-node="'+id+'"]').count());
        assert.ok(await s.locator('[data-edge]').count());
        await s.click('#step');
        await s.click('[data-stop]');
      }
    }
  }
  await s.reload();
  await s.waitForSelector('[data-edge]');
  assert.equal(await s.inputValue('#graph-topic'),'p11-6');
  assert.equal(await s.inputValue('#graph-grade'),'11');
  assert.equal(await s.inputValue('#focus'),'ev11-13');
  await s.goto(base+'pages/student-timeline.html?view=lessons&lessonId=l10-01');
  await s.click('.course-actions a[href*="student-causality"]');
  await s.waitForSelector('[data-edge]');
  assert.equal(await s.inputValue('#focus'),'ev10-01');
  assert.deepEqual(errors,[]);
  console.log('✓ Truy vết 34 bài thuộc 13 chủ đề lớp 10–11, tải lại và mở từ giáo trình.');
  await ctx.close();
} finally {await close();}
