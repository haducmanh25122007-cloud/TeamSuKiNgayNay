// Lớp học dùng chung với trang giao và nộp bài.
import { db, active, byId, save, refreshSchool, isRemote, dbKey } from '../api.js';
import { current, role, findEmail } from '../auth.js';
import {
  $, main, params, esc, href, heading, link, btn, icon, field, submit, on, formAction,
  table, date, today, empty, tag, toast, modal, fold
} from '../ui.js';
import { editor } from './manage.js';
import { teacherClasses, members, studentClasses, normalizeCode } from './classroom.js';

const teacherUrl = () => href('teacher-assignment');
const studentUrl = () => href('student-submission');
const person = id => byId('users', id);
const myRooms = () => teacherClasses(db, current().id);
const roster = id => members(db, id).map(e => person(e.studentId));
const requests = id => members(db, id, 'pending');
const enrollment = (room, id) => db.enrollments.find(e => e.classId === room.id && e.studentId === id);
const studentLabel = u => `<strong>${esc(u.name)}</strong><div class="sub small">${esc(u.email)}</div>`;
const roomTasks = room => active('assignments').filter(a => a.classId === room.id && a.teacherId === room.teacherId)
  .sort((a,b) => a.due.localeCompare(b.due));

function progress(room, studentId) {
  const tasks = roomTasks(room);
  const papers = db.submissions.filter(s => s.userId === studentId && s.status !== 'draft');
  const rows = tasks.map(task => ({ task, paper: papers.find(s => s.assignmentId === task.id) }));
  const count = rows.filter(r => r.paper).length;
  const graded = rows.filter(r => r.paper?.status === 'graded');
  const mean = graded.length ? +(graded.reduce((n, r) => n + r.paper.score, 0) / graded.length).toFixed(2) : null;
  return { rows, count, total: tasks.length, mean, graded: graded.length };
}

function meter(p) {
  return `<div class="class-meter"><span>${p.count}/${p.total} bài</span>
    <progress value="${p.count}" max="${p.total || 1}" aria-label="Tiến độ nộp bài"></progress></div>`;
}

function details(room, student) {
  const p = progress(room, student.id);
  const body = p.rows.length ? table(['Bài tập', 'Hạn nộp', 'Kết quả', 'Thao tác'], p.rows.map(({ task, paper }) => [
    `<strong>${esc(task.title)}</strong>` + (paper ? `<div class="small sub">Nộp ${date(paper.submittedAt)}${paper.late ? ' · muộn' : ''}</div>` : ''),
    date(task.due),
    paper?.status === 'graded' ? tag(paper.score + '/10', 'good') : paper ? tag('Chờ chấm', 'warn')
      : task.due < today() ? tag('Quá hạn', 'bad') : tag('Chưa nộp'),
    paper ? link(teacherUrl() + '?grade=' + encodeURIComponent(paper.id), paper.status === 'graded' ? 'Xem điểm' : 'Chấm bài', 'right', 'text-link') : '—'
  ])) : empty('Chưa giao bài', 'Các bài tập của lớp sẽ xuất hiện tại đây.');
  modal('Tiến độ · ' + student.name, `<p>${esc(room.name)} · Đã nộp ${p.count}/${p.total} bài · ${p.graded
    ? 'Điểm trung bình ' + p.mean + '/10 (' + p.graded + ' bài đã chấm)' : 'Chưa có điểm'}</p>${body}`, true);
}

function createClass(after) {
  const initial = !myRooms().length ? current().className : '';
  const d = editor('Tạo lớp học',
    field('room-name', 'Tên lớp', initial, 'text', 'required maxlength="50" placeholder="Ví dụ 11A1"') +
    '<p class="sub small">Bạn sẽ nhận được mã gồm 6 ký tự để gửi cho học sinh. Mỗi lớp có danh sách riêng.</p>',
    async v => {
      const room = await save('classes', { teacherId: current().id, name: v['room-name'] });
      after(room.id);
    }, { label: 'Tạo lớp', message: 'Đã tạo lớp học.' });
  $('#room-name', d).select();
}

function addStudent(room, after) {
  const d = editor('Thêm học sinh · ' + room.name,
    field('student-email', 'Email tài khoản học sinh', '', 'email', 'required maxlength="130" autocomplete="off" placeholder="hocsinh@example.com"') +
    '<p class="small sub" id="matched-student" role="status">Học sinh cần đăng ký trước. Thêm bằng email sẽ cho phép học sinh nhận bài ngay.</p>',
    async v => {
      await refreshSchool();
      const u = findEmail(v['student-email']);
      if (u?.role !== 'student' || u.status !== 'active') throw Error('Không tìm thấy tài khoản học sinh đang hoạt động với email này.');
      const prev = enrollment(room, u.id);
      if (prev?.status === 'active') throw Error('Học sinh đã có trong lớp.');
      await changeMember(room, u.id, 'active', prev);
    }, { label: 'Thêm vào lớp', after, message: 'Đã thêm học sinh vào lớp.' });
  $('#student-email', d).addEventListener('input', e => {
    const u = findEmail(e.target.value);
    $('#matched-student', d).textContent = u?.role === 'student' && u.status === 'active'
      ? u.name + ' · ' + u.email : 'Nhập đầy đủ email của học sinh đã đăng ký.';
  });
}

function changeMember(room, studentId, status, prev) {
  return save('enrollments', {
    classId: room.id, studentId, status, reviewedBy: current().id, reviewedAt: new Date().toISOString()
  }, prev?.id, prev?.status);
}

function review(room, student, status, after) {
  const prev = enrollment(room, student.id);
  const label = { active: 'Duyệt', rejected: 'Từ chối', removed: 'Xóa khỏi lớp' }[status];
  const question = status === 'removed' ? 'Xóa học sinh khỏi lớp ' + room.name + '? Bài đã nộp và điểm sẽ được giữ lại. Tài khoản vẫn hoạt động.'
    : label + ' yêu cầu tham gia lớp ' + room.name + '?';
  editor(label + ' · ' + student.name,
    `<p>${esc(question)}</p><div class="inset breakable">${studentLabel(student)}</div>`,
    () => changeMember(room, student.id, status, prev),
    { label, after, message: status === 'active' ? 'Đã duyệt học sinh.' : status === 'removed' ? 'Đã xóa học sinh khỏi lớp.' : 'Đã từ chối yêu cầu.' });
}

function memberTable(room, term) {
  const students = roster(room.id).filter(u => fold(u.name + ' ' + u.email).includes(fold(term.trim())))
    .sort((a,b) => a.name.localeCompare(b.name, 'vi'));
  if (!students.length) return term ? empty('Không tìm thấy học sinh', 'Hãy thử tên hoặc email khác.', '', 'search') :
    empty('Lớp chưa có học sinh', 'Gửi mã lớp cho học sinh hoặc thêm trực tiếp bằng email đã đăng ký.', '', 'users');
  return table(['Học sinh', 'Đã nộp', 'Điểm TB', 'Thao tác'], students.map(u => {
    const p = progress(room, u.id);
    return [studentLabel(u), meter(p), p.mean == null ? 'Chưa có' : tag(p.mean + '/10', 'good'),
      `<div class="actions">${btn('Chi tiết', `data-student="${esc(u.id)}" data-action="details"`, 'chart', 'button mini')}
       ${btn('Xóa khỏi lớp', `data-student="${esc(u.id)}" data-action="removed"`, '', 'button mini')}</div>`];
  }));
}

function pendingList(room) {
  const list = requests(room.id);
  if (!list.length) return '';
  return `<section class="panel stack class-requests"><h2>Chờ duyệt (${list.length})</h2>
    <div>${list.map(e => `<div class="list-item rowline">
      <div class="grow">${studentLabel(person(e.studentId))}</div>
      <div class="actions">${btn('Duyệt', `data-student="${esc(e.studentId)}" data-action="active"`, 'check', 'button mini primary')}
      ${btn('Từ chối', `data-student="${esc(e.studentId)}" data-action="rejected"`, '', 'button mini')}</div></div>`).join('')}</div></section>`;
}

function teacherView(root) {
  let selected = params.get('classId');
  let term = '';
  function draw(id = selected) {
    const rooms = myRooms();
    const room = rooms.find(c => c.id === id) || rooms.find(c => requests(c.id).length) || rooms[0];
    if (selected !== room?.id) term = '';
    selected = room?.id;
    history.replaceState({}, '', '?tab=classes' + (room ? '&classId=' + encodeURIComponent(room.id) : ''));
    if (!room) {
      root.innerHTML = empty('Tạo lớp học đầu tiên', 'Đặt tên lớp, sau đó gửi mã cho học sinh hoặc thêm từng bạn bằng email.',
        btn('Tạo lớp', 'data-new-class', 'plus', 'button primary'), 'school');
      return;
    }
    const count = roster(room.id).length;
    root.innerHTML = `
      <div class="rowline class-toolbar">
        ${field('room-select', 'Lớp đang quản lý', selected, rooms.map(c => {
          const n = requests(c.id).length;
          return [c.id, c.name + (n ? ' · ' + n + ' chờ duyệt' : '')];
        }))}
        <div class="actions">${btn('Tạo lớp', 'data-new-class', 'plus')}
          ${btn('Thêm học sinh', 'id="add-student"', 'users', 'button primary')}</div>
      </div>
      <section class="panel class-overview">
        <div class="class-title"><span class="class-symbol">${icon('school')}</span>
          <div><h2>${esc(room.name)}</h2><p class="small sub">${count} học sinh · ${roomTasks(room).length} bài tập</p></div>
        </div>
        <div class="class-invite"><div><small>Mã lớp</small><strong id="class-code">${esc(room.code)}</strong></div>
          ${btn('Sao chép mã', 'id="copy-code"', '', 'button mini')}</div>
        ${link(teacherUrl() + '?new=1&classId=' + encodeURIComponent(room.id), 'Giao bài cho lớp', 'arrow', 'button primary')}
      </section>
      ${pendingList(room)}
      <section class="panel stack class-roster">
        <div class="rowline"><h2>Danh sách học sinh (${count})</h2>
          ${count ? field('member-search', 'Tìm học sinh', term, 'search', 'placeholder="Họ tên hoặc email"') : ''}
        </div>
        <div id="member-list">${memberTable(room, term)}</div>
        ${count ? '<p class="small sub">Tiến độ tính trên các bài đang giao. Điểm trung bình chỉ tính những bài đã chấm.</p>' : ''}
      </section>`;
  }
  const selectedRoom = () => myRooms().find(c => c.id === selected);
  const reset = () => { term = ''; draw(); };
  const create = () => createClass(draw);
  on(root, 'click', '[data-new-class]', create);
  on(root, 'change', '#room-select', el => draw(el.value));
  on(root, 'input', '#member-search', el => {
    term = el.value;
    $('#member-list').innerHTML = memberTable(selectedRoom(), term);
  });
  on(root, 'click', '#add-student', () => addStudent(selectedRoom(), reset));
  on(root, 'click', '#copy-code', async () => {
    try {
      await navigator.clipboard.writeText(selectedRoom().code);
      toast('Đã sao chép mã lớp.');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('#class-code'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      toast('Đã chọn mã. Dùng lệnh Sao chép trên thiết bị của bạn.');
    }
  });
  on(root, 'click', '[data-student]', el => {
    const room = selectedRoom(), u = person(el.dataset.student);
    const action = el.dataset.action;
    if (!room || !u || !enrollment(room, u.id)) return;
    if (action === 'details') details(room, u);
    else review(room, u, action, reset);
  });
  draw();
  if (params.has('new')) create();
  return draw;
}

function studentView(root) {
  root.innerHTML = `
    <form id="join-class" class="panel class-join">
      <div class="grow"><h2>Tham gia lớp</h2>
        <p class="small sub">Nhập mã gồm 6 ký tự do giáo viên gửi. Bạn sẽ nhận bài sau khi được duyệt.</p></div>
      ${field('join-code', 'Mã lớp', '', 'text', 'required maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ví dụ ABC234"')}
      ${submit('Gửi yêu cầu', 'send')}
      <p class="error-text full" role="alert"></p>
    </form>
    <div class="stack" id="student-rooms" aria-live="polite"></div>`;
  function draw() {
    const id = current().id;
    const mine = studentClasses(db, id);
    const states = [['pending', 'Chờ duyệt', 'warn'], ['rejected', 'Đã từ chối', 'bad'], ['removed', 'Đã ra khỏi lớp', '']];
    const requests = states.flatMap(([status, text, color]) => studentClasses(db, id, status).map(c =>
      `<div class="list-item rowline"><div class="grow"><strong>${esc(c.name)}</strong>
        <div class="small sub">Giáo viên ${esc(person(c.teacherId).name)}</div></div>${tag(text, color)}</div>`));
    $('#student-rooms').innerHTML = (requests.length ? `<section class="panel stack"><h2>Yêu cầu tham gia</h2><div>${requests.join('')}</div></section>` : '') +
      (mine.length ? `<h2>Lớp đã tham gia (${mine.length})</h2><div class="class-grid">${mine.map(room => {
        const p = progress(room, id);
        return `<article class="panel stack">
          <div class="class-title"><span class="class-symbol">${icon('school')}</span>
            <div><h3>${esc(room.name)}</h3><p class="small sub">Giáo viên ${esc(person(room.teacherId).name)}</p></div></div>
          <div class="rowline"><div>Đã nộp ${meter(p)}</div>
            ${p.mean === null ? tag('Chưa có điểm') : tag('Trung bình ' + p.mean + '/10', 'good')}</div>
          ${link(studentUrl() + '?classId=' + encodeURIComponent(room.id), 'Xem bài tập', 'arrow')}
        </article>`;
      }).join('')}</div>` : !requests.length ? empty('Bạn chưa tham gia lớp nào', 'Hãy xin mã lớp hoặc gửi email tài khoản của bạn cho giáo viên.', '', 'school') : '');
  }
  formAction($('#join-class'), async v => {
    const code = normalizeCode(v['join-code']);
    if (!/^[A-Z0-9]{6}$/.test(code)) throw Error('Mã lớp cần có 6 chữ cái hoặc chữ số.');
    await refreshSchool();
    const room = active('classes').find(c => c.code === code);
    if (!room) throw Error('Không tìm thấy lớp. Hãy kiểm tra lại mã với giáo viên.');
    const studentId = current().id;
    const prev = enrollment(room, studentId);
    await save('enrollments', { classId: room.id, studentId, status: 'pending', joinCode: code,
      requestedAt: new Date().toISOString(), reviewedAt: null, reviewedBy: null }, prev?.id, prev?.status);
    $('#join-class').reset();
    draw();
    toast('Đã gửi yêu cầu vào lớp ' + room.name + '. Hãy chờ giáo viên duyệt.');
  });
  draw();
  return draw;
}

export function showClasses() {
  const teacher = role() === 'teacher';
  const title = teacher ? 'Quản lý lớp học' : 'Lớp học của tôi';
  document.title = title + ' · Sử Ký Số';
  main.innerHTML = `<div class="wrap within classroom">
    ${heading(teacher ? 'Giáo viên' : 'Học sinh', title,
      teacher ? 'Gửi mã cho học sinh, duyệt yêu cầu và theo dõi kết quả từng lớp.' : 'Theo dõi yêu cầu và mở bài tập theo từng giáo viên.',
      link(teacher ? teacherUrl() : studentUrl(), teacher ? 'Giao và chấm bài' : 'Tất cả bài tập', 'file'))}
    <div id="class-content" class="stack"></div>
  </div>`;
  const root = $('#class-content');
  const draw = teacher ? teacherView(root) : studentView(root);
  // Đồng bộ khi học sinh và giáo viên thao tác trên hai thẻ, giữ nguyên nội dung đang nhập.
  async function sync() {
    try {
      await refreshSchool();
      if (role() !== (teacher ? 'teacher' : 'student')) return location.reload();
      const search = document.activeElement?.id === 'member-search' ? $('#member-search') : null;
      const caret = search?.selectionStart;
      draw();
      if (search && $('#member-search')) {
        $('#member-search').focus({ preventScroll: true });
        $('#member-search').setSelectionRange(caret, caret);
      }
    } catch (err) { toast(err.message); }
  }
  if (isRemote()) window.addEventListener('focus', sync);
  else window.addEventListener('storage', e => {
    if (e.key === dbKey && e.newValue) sync();
  });
}
