// Lưu nháp, nộp bài và đọc phản hồi từ giáo viên.
import {
  main,
  $,
  esc,
  params,
  href,
  date,
  link,
  btn,
  heading,
  field,
  on,
  empty,
  tag,
  toast,
  modal,
  today
} from '../ui.js';
import { current } from '../auth.js';
import { db, save, byId } from '../api.js';
import { studentClasses, studentTasks } from './classroom.js';
import { showClasses } from './classes.js';
const sent = id =>
  db.submissions.find(s => s.assignmentId === id && s.userId === current().id && s.status !== 'draft');
const key = id => 'skn.draft.' + current().id + '.' + id;
const words = s => s.trim().split(/\s+/).filter(Boolean).length;

function state(a) {
  const s = sent(a.id);
  if (s) return s.status === 'graded' ? tag(s.score + '/10', 'good') : tag('Đã nộp', 'info');
  return a.due < today()
    ? tag('Quá hạn', 'bad')
    : localStorage.getItem(key(a.id))
      ? tag('Bản nháp', 'warn')
      : tag('Chưa nộp');
}

export function render() {
  if (params.get('tab') === 'classes') return showClasses();
  const rooms = studentClasses(db, current().id);
  const classId = rooms.find(c => c.id === params.get('classId'))?.id;
  const list = studentTasks(db, current().id).filter(a => !classId || a.classId === classId);
  const classesUrl = href('student-submission') + '?tab=classes';
  let selected =
    list.find(a => a.id === params.get('assignment')) || list.find(a => !sent(a.id)) || list[0];
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Bài tập tự luận', 'Bài tập của tôi', 'Bản nháp tự động lưu trên thiết bị này.',
        link(classesUrl, rooms.length ? 'Lớp học của tôi' : 'Tham gia lớp', 'users'))}
      ${rooms.length > 1 || classId ? `<div class="filters class-filter">${field('class-filter', 'Lọc theo lớp', classId || '',
        [['', 'Tất cả lớp'], ...rooms.map(c => [c.id, c.name + ' · ' + byId('users', c.teacherId).name])], '')}</div>` : ''}
      <div class="split" id="workspace">
        <aside id="task-list" class="panel stack-sm">
        </aside>
        <article id="task-body" class="panel stack"></article>
      </div>
    </div>
  `;
  $('#class-filter')?.addEventListener('change', e => {
    location.assign(href('student-submission') + (e.target.value ? '?classId=' + encodeURIComponent(e.target.value) : ''));
  });
  if (!selected) {
    $('#workspace').innerHTML = empty(
      'Chưa có bài tập',
      rooms.length ? 'Các bài giáo viên giao cho lớp sẽ xuất hiện ở đây.' : 'Nhập mã lớp và chờ giáo viên duyệt để nhận bài tập.',
      link(classesUrl, rooms.length ? 'Xem lớp học' : 'Nhập mã lớp', 'school', 'button primary')
    );
    return;
  }
  function draw() {
    const a = selected,
      s = sent(a.id),
      draft = localStorage.getItem(key(a.id)) || '';
    history.replaceState({}, '', '?assignment=' + encodeURIComponent(a.id) + (classId ? '&classId=' + encodeURIComponent(classId) : ''));
    $('#task-list').innerHTML = `<h2>Danh sách bài</h2>${list
      .map(
        t => `
          <button type="button" class="task-choice stack-sm" data-task="${esc(t.id)}" aria-pressed="${t.id === a.id}"><strong>${esc(t.title)}</strong>
          <div class="rowline">
            <small>${esc(t.className)} · ${date(t.due)}</small>
            ${state(t)}
          </div>
          </button>
        `
      )
      .join('')}`;
    $('#task-body').innerHTML =
      `<header class="stack-sm"><div class="rowline"><span class="eyebrow">Hạn nộp · ${date(a.due)}</span>${state(a)}</div><h2>${esc(a.title)}</h2><small class="sub">${esc(a.className)} · Giáo viên ${esc(byId('users', a.teacherId)?.name)}</small></header>
      <p class="preserve">${esc(a.instructions)}</p><div>${link(href('student-timeline') + '?event=' + a.relatedEventId, 'Đọc tư liệu liên quan', 'arrow', 'text-link')}</div>
      ${
        s
          ? `<section class="inset stack-sm"><div class="rowline"><h3>Bài đã nộp</h3><small>${date(s.submittedAt)} · ${words(s.text)} từ</small></div><p class="preserve">${esc(s.text)}</p></section>
      <div class="stack-sm"><h3>${s.status === 'graded' ? 'Nhận xét · ' + s.score + '/10' : 'Đang chờ giáo viên chấm'}</h3><p class="preserve">${esc(s.feedback)}</p></div>`
          : `
            <form class="stack" id="submission">
              ${field('essay', 'Bài làm của bạn', draft, 'textarea', 'required maxlength="25000" placeholder="Trình bày lập luận và dẫn chứng của bạn…"')}
              <div class="rowline small sub">
                <output id="word-count">${words(draft)} từ</output><span id="draft-state" role="status">${draft ? 'Đã khôi phục bản nháp' : ''}</span>
              </div>
              ${a.due < today() ? '<p class="notice">Bài nộp sẽ được ghi nhận là nộp muộn.</p>' : ''}
              <div class="actions">
                ${btn('Lưu nháp', 'id="draft"', 'file')}
                <button class="button primary" type="submit">Nộp bài</button>
              </div>
            </form>
          `
      }`;
    if (s) return;
    const input = $('#essay');
    let draftTimer;
    function store() {
      try {
        localStorage.setItem(key(a.id), input.value);
        $('#draft-state').textContent = 'Đã lưu lúc ' + new Date().toLocaleTimeString('vi-VN');
      } catch {
        $('#draft-state').textContent = 'Không đủ bộ nhớ. Hãy sao chép lại bài làm.';
      }
    }
    // Đếm từ ngay; chỉ ghi bộ nhớ sau khi ngừng gõ để bài dài không bị giật.
    input.addEventListener('input', () => {
      $('#word-count').textContent = words(input.value) + ' từ';
      clearTimeout(draftTimer);
      draftTimer = setTimeout(store, 500);
    });
    $('#draft').addEventListener('click', () => {
      store();
      toast('Đã lưu nháp.');
    });
    $('#submission').addEventListener('submit', ev => {
      ev.preventDefault();
      const text = input.value.trim();
      if (!text) return toast('Bài làm còn trống.');
      const d = modal(
        'Xác nhận nộp bài',
        `
          <p>Bài “${esc(a.title)}” có ${words(text)} từ. Sau khi nộp, bạn không thể sửa nội dung.</p>
          <div class="actions">
            ${btn('Đọc lại', 'data-close')}
            ${btn('Xác nhận nộp', 'id="confirm-submit"', 'send', 'button primary')}
          </div>
          <p role="alert" class="error-text">
          </p>
        `
      );
      const confirm = $('#confirm-submit', d);
      confirm.addEventListener('click', async () => {
        confirm.disabled = true;
        try {
          await save('submissions', {
            userId: current().id,
            assignmentId: a.id,
            text,
            score: null,
            feedback: '',
            submittedAt: new Date().toISOString(),
            late: today() > a.due,
            status: 'submitted'
          });
          clearTimeout(draftTimer);
          localStorage.removeItem(key(a.id));
          d.close();
          draw();
          toast('Đã nộp bài cho giáo viên.');
        } catch (err) {
          $('.error-text', d).textContent = err.message;
          confirm.disabled = false;
        }
      });
    });
  }
  on(main, 'click', '[data-task]', el => {
    selected = list.find(a => a.id === el.dataset.task);
    draw();
    if (innerWidth <= 1020) $('#task-body').scrollIntoView({ block: 'start' });
  });
  draw();
}
