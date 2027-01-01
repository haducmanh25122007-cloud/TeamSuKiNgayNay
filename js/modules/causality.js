// Chọn mốc, tô sáng chuỗi liên kết và truy vết từng bước.
import {
  $,
  main,
  params,
  href,
  esc,
  heading,
  link,
  btn,
  field,
  opts,
  on,
  empty,
  tag,
  pad,
  events
} from '../ui.js';
import { byId, active } from '../api.js';
import { graph, edges, chain, ordered, trace } from './graph.js';
import { note } from './assistant.js';
import { compareMilestones, milestoneDate } from './dates.js';

export function render() {
  const all = edges();
  const ids = new Set(all.flatMap(c => [c.fromEventId, c.toEventId]));
  const options = events()
    .filter(e => ids.has(e.id))
    .sort((a, b) => compareMilestones(a.date, b.date));
  const gradeOf = e => String(e.grade || byId('periods', e.periodId)?.grade || 12);
  const topicOf = e => {
    const l = e.lessonIds?.map(id => byId('lessons', id)).find(l => l && String(l.grade) === gradeOf(e));
    const match = l || active('lessons').find(row => row.textbookRefs?.KNTT &&
      row.textbookRefs.KNTT === e.textbookRefs?.KNTT && String(row.grade) === gradeOf(e));
    return byId('periods', match?.periodId)?.status === 'active' ? match.periodId : e.periodId;
  };
  const grades = [...new Set(options.map(gradeOf))].sort();
  const requested = grades.includes(params.get('grade')) ? params.get('grade') : '';
  let focus = ids.has(params.get('event'))
    ? params.get('event')
    : options.find(e => (!requested || gradeOf(e) === requested) && e.id === 'e16')?.id ||
      options.find(e => !requested || gradeOf(e) === requested)?.id;
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Phân tích lịch sử', 'Sơ đồ nhân quả', 'Lần theo tác động của từng sự kiện và xem những điều kiện dẫn đến kết quả.', link(href('student-timeline'), 'Trục thời gian', 'timeline'))}
      <div id="graph-work" class="stack">
        <section class="panel stack">
          <div class="filters">
            ${field('graph-grade', 'Khối lớp', requested, [['', 'Tất cả khối'], ...grades.map(g => [g, 'Lớp ' + g])], '')}
            ${field('graph-topic', 'Chủ đề', '', [['', 'Tất cả chủ đề']], '')}
          </div>
          <div class="filters">
            ${field(
              'focus',
              'Mốc trung tâm',
              focus,
              options.map(e => [e.id, milestoneDate(String(e.year)) + ' · ' + e.title])
            )}
            ${field('scope', 'Phạm vi', 'near', [
              ['near', 'Liên hệ gần nhất'],
              ['all', 'Toàn bộ chuỗi'],
              ['before', 'Nguyên nhân'],
              ['after', 'Kết quả']
            ])}
            ${btn('Truy vết từng bước', 'id="step"', 'play', 'button primary')}
            ${btn('Truy vết bằng AI', 'id="trace"', 'spark')}
          </div>
          <div id="diagram-root"></div>
        </section>
        <div id="insight" aria-live="polite"></div>
        <section class="panel stack">
          <div class="rowline">
            <h2>Giải thích quan hệ</h2>
            <span class="sub small" id="count"></span>
          </div>
          <div id="relations"></div>
        </section>
      </div>
    </div>
  `;
  if (!focus) {
    $('#graph-work').innerHTML = empty(
      'Chưa có liên kết',
      'Giáo viên có thể thêm quan hệ trong công cụ dựng sơ đồ.'
    );
    return;
  }
  let visible = [],
    activeId = focus,
    step = -1,
    diagram;

  // Giải thích các quan hệ đi vào và ra khỏi mốc được chọn.
  function info() {
    const e = byId('events', activeId),
      current = visible[step];
    const a = current && byId('events', current.fromEventId);
    $('#insight').innerHTML = `
      <article class="panel stack-sm">
        <header class="rowline">
          <div class="eyebrow">
            ${current ? 'Bước ' + (step + 1) + ' / ' + visible.length : 'Mốc đang chọn · ' + milestoneDate(String(e.year))}
          </div>
          ${link(href('student-timeline') + '?event=' + e.id, 'Xem trên trục thời gian', 'arrow', 'text-link')}
        </header>
        <h2>${current ? esc(a.title) + ' → ' : ''}${esc(e.title)}</h2>
        <p>${esc(current ? current.explanation : e.meaning)}</p>
        ${
          current
            ? `
              <div class="actions">
                ${btn('Bước trước', 'data-prev ' + (!step ? 'disabled' : ''), 'left', 'button mini')}
                ${btn(step === visible.length - 1 ? 'Hoàn tất' : 'Bước tiếp', 'data-next', 'arrow', 'button mini primary')}
                ${btn('Dừng', 'data-stop', '', 'button mini')}
              </div>
            `
            : ''
        }
        ${note(2, focus) ? `<div class="notice preserve">${esc(note(2, focus))}</div>` : ''}
      </article>
    `;
    $('#step').textContent = step < 0 ? 'Truy vết từng bước' : 'Đang xem bước ' + (step + 1);
    $('#step').disabled = step >= 0 || !visible.length;
    $('#count').textContent = visible.length + ' quan hệ';
    const linked = chain(activeId, visible);
    $('#relations').innerHTML =
      visible
        .map(
          (c, i) =>
            `
              <button type="button" data-relation="${i}" class="relation list-item" aria-pressed="${current ? c === current : linked.includes(c)}"><span class="serif red">${pad(i + 1)}</span>
              <div class="stack-sm">
                <strong>${esc(byId('events', c.fromEventId).title)} → ${esc(byId('events', c.toEventId).title)}</strong>
                <span class="sub small">${esc(c.explanation)}</span>
              </div>
              ${tag(c.label)}</button>
            `
        )
        .join('') || empty('Không có liên kết ở hướng này', 'Hãy chọn phạm vi khác.');
  }
  function draw() {
    step = -1;
    activeId = focus = $('#focus').value;
    const scope = $('#scope').value;
    visible = ordered(
      chain(focus, all).filter(
        c =>
          scope === 'all' ||
          (scope !== 'after' && c.toEventId === focus) ||
          (scope !== 'before' && c.fromEventId === focus)
      )
    );
    diagram = graph($('#diagram-root'), visible, focus, id => {
      activeId = id;
      step = -1;
      info();
    });
    $('#trace').disabled = !visible.length;
    const url = new URLSearchParams({ event: focus });
    if ($('#graph-grade').value) url.set('grade', $('#graph-grade').value);
    if ($('#graph-topic').value) url.set('topic', $('#graph-topic').value);
    if (scope !== 'near') url.set('scope', scope);
    history.replaceState({}, '', '?' + url);
    info();
  }

  // Đổi bước truy vết và cập nhật phần giải thích.
  function advance(n) {
    step = n >= 0 && n < visible.length ? n : -1;
    activeId = visible[step]?.toEventId || focus;
    diagram.highlight(activeId, visible[step]);
    info();
  }
  // Lọc mốc trung tâm nhưng vẫn hiển thị các nguyên nhân nằm ở chủ đề khác.
  function filter(topic = '') {
    const grade = $('#graph-grade').value;
    const rows = options.filter(e => !grade || gradeOf(e) === grade);
    const topics = new Set(rows.map(topicOf));
    const list = active('periods').filter(p => topics.has(p.id));
    $('#graph-topic').innerHTML = opts([['', 'Tất cả chủ đề'], ...list.map(p => [p.id, p.short || p.title])], topic);
    const chosen = $('#graph-topic').value;
    const matches = rows.filter(e => !chosen || topicOf(e) === chosen);
    $('#focus').innerHTML = opts(matches.map(e => [e.id, milestoneDate(String(e.year)) + ' · ' + e.title]), focus);
    draw();
  }
  $('#graph-grade').addEventListener('change', () => filter());
  $('#graph-topic').addEventListener('change', () => filter($('#graph-topic').value));
  $('#focus').addEventListener('change', draw);
  $('#scope').addEventListener('change', draw);
  $('#step').addEventListener('click', () => advance(0));
  $('#trace').addEventListener('click', () => trace(focus, visible).addEventListener('close', info));
  on(main, 'click', '[data-prev]', () => advance(step - 1));
  on(main, 'click', '[data-next]', () => advance(step + 1));
  on(main, 'click', '[data-stop]', () => advance(-1));
  on(main, 'click', '[data-relation]', el => {
    advance(Number(el.dataset.relation));
    $('#diagram-root').scrollIntoView({ block: 'center' });
  });
  if (['before', 'after', 'all'].includes(params.get('scope'))) $('#scope').value = params.get('scope');
  filter(params.get('topic') || '');
}
