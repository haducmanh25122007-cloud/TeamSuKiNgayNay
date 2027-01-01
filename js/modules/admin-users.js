// Lọc tài khoản, đổi vai trò và kiểm soát trạng thái truy cập.
import { $, main, esc, heading, btn, field, on, tag, table, params } from '../ui.js';
import { current, roles, passwordFields } from '../auth.js';
import { db, byId, save } from '../api.js';
import { editor, editButton, manageList } from './manage.js';
import { roleOptions } from './admin.js';

const reviewStates = [['pending', 'Chờ duyệt'], ['rejected', 'Đã từ chối']];
function accountState(u) {
  if (u.status === 'pending') return tag('Chờ duyệt');
  if (u.status === 'rejected') return tag('Đã từ chối', 'bad');
  return u.status === 'active' ? tag('Hoạt động', 'good') : tag('Vô hiệu hóa', 'bad');
}

function actions(u) {
  if (u.status === 'pending' || u.status === 'rejected') {
    const approve = btn('Duyệt', `data-review="${esc(u.id)}" data-decision="active"`, 'check', 'button primary mini');
    const reject = btn('Từ chối', `data-review="${esc(u.id)}" data-decision="rejected"`, '', 'button mini');
    return approve + (u.status === 'pending' ? reject : '');
  }
  const enabled = u.status === 'active';
  return editButton(u.id) + btn(enabled ? 'Vô hiệu hóa' : 'Kích hoạt',
    `data-toggle-user="${esc(u.id)}" ${u.id === current().id ? 'disabled' : ''}`,
    enabled ? 'archive' : 'reset', 'button mini');
}

// Kiểm tra lớp và vai trò trước khi lưu tài khoản.
function userEditor(row, after) {
  const u = row || {};
  const self = u.id === current().id;
  const d = editor(
    u.id ? 'Sửa tài khoản' : 'Tạo tài khoản',
    `
      <div class="grid2">
        ${field('name', 'Họ và tên', u.name, 'text', 'required minlength="2" maxlength="65" autocomplete="off"')}
        ${field('email', 'Email', u.email, 'email', 'required maxlength="130" autocomplete="off"')}
        ${field('role', 'Vai trò', u.role || 'student', roleOptions, self ? 'disabled' : 'required')}
        ${field('className', 'Lớp', u.className, 'text', 'maxlength="24" placeholder="12A1"')}
        ${field('newPassword', u.id ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu thực hành', '', 'password', (u.id ? '' : 'required ') + 'minlength="8" maxlength="96" autocomplete="new-password"', 'full')}
        <p class="notice full">${self ? 'Bạn đang chỉnh sửa chính mình. Vai trò của phiên hiện tại được giữ nguyên.' : 'Dùng tài khoản minh họa và địa chỉ email mẫu trong môi trường thực hành.'}</p>
      </div>
    `,
    async v => {
      const role = self ? u.role : v.role;
      if (v.name.length < 2) throw Error('Họ tên cần ít nhất hai ký tự.');
      if (role !== 'admin' && !v.className) throw Error('Học sinh và giáo viên cần có lớp.');
      if ((!u.id && !v.newPassword) || (v.newPassword && v.newPassword.length < 8))
        throw Error('Mật khẩu cần ít nhất tám ký tự.');
      await save(
        'users',
        {
          name: v.name,
          email: v.email.toLowerCase(),
          role,
          className: role === 'admin' ? '' : v.className.toUpperCase(),
          ...(!u.id ? { learned: [], readIds: [] } : {}),
          ...(v.newPassword ? await passwordFields(v.newPassword) : {})
        },
        u.id
      );
    },
    { after }
  );
  function toggle() {
    const control = $('#className', d);
    control.disabled = $('#role', d).value === 'admin';
    control.required = !control.disabled;
  }
  $('#role', d).addEventListener('change', toggle);
  toggle();
}

export function render() {
  main.innerHTML = `
    <div class="wrap within">
      ${heading('Quản trị hệ thống', 'Quản lý tài khoản', 'Lớp trong hồ sơ dùng để gợi ý học liệu. Giáo viên quản lý danh sách học sinh riêng trong mục Lớp học.')}
      <div id="pending-notice" aria-live="polite"></div>
      <div id="tool" class="stack"></div>
    </div>
  `;
  const root = $('#tool');
  const refresh = manageList(root, {
    initialStatus: params.get('status') === 'pending' ? 'pending' : 'active',
    statusOptions: reviewStates,
    extra: field('role-filter', 'Vai trò', '', [['', 'Mọi vai trò'], ...roleOptions], ''),
    get: () => db.users.filter(u => !$('#role-filter').value || u.role === $('#role-filter').value),
    search: u => [u.name, u.email, u.className].join(' '),
    edit: userEditor,
    add: 'Thêm tài khoản',
    render: rows =>
      table(
        ['Tài khoản', 'Vai trò', 'Lớp', 'Trạng thái', 'Thao tác'],
        rows.map(u => [
          `
            <div class="stack-sm">
              <strong>${esc(u.name)} ${u.id === current().id ? '· Bạn' : ''}</strong>
              <small class="sub">${esc(u.email)}</small>
            </div>
          `,
          esc(roles[u.role]),
          esc(u.className || '—'),
          accountState(u),
          `<div class="actions">${actions(u)}</div>`
        ])
      )
  });
  $('#status option[value=archived]').textContent = 'Vô hiệu hóa';
  function notice() {
    const n = db.users.filter(u => u.status === 'pending').length;
    $('#pending-notice').innerHTML = n ? btn('Xem ' + n + ' giáo viên chờ duyệt', 'data-pending', 'users') : '';
  }
  notice();
  on(main, 'click', '[data-pending]', () => {
    $('#search').value = $('#role-filter').value = '';
    $('#status').value = 'pending';
    refresh();
  });
  on(root, 'click', '[data-review]', b => {
    const u = byId('users', b.dataset.review);
    const approve = b.dataset.decision === 'active';
    if (!u || u.role !== 'teacher' || !(u.status === 'pending' || (approve && u.status === 'rejected'))) return;
    const label = approve ? 'Duyệt' : 'Từ chối';
    editor(label + ' đăng ký giáo viên',
      `<p>${label} yêu cầu của <strong>${esc(u.name)}</strong> (${esc(u.email)}), lớp ${esc(u.className)}?</p>`,
      () => save('users', { status: approve ? 'active' : 'rejected', reviewedBy: current().id,
        reviewedAt: new Date().toISOString() }, u.id, u.status),
      { label, after: () => { refresh(); notice(); }, message: approve ? 'Đã duyệt giáo viên.' : 'Đã từ chối yêu cầu.' });
  });
  on(root, 'click', '[data-toggle-user]', b => {
    const u = byId('users', b.dataset.toggleUser);
    if (!u || u.id === current().id) return;
    const enabled = u.status === 'active',
      action = enabled ? 'Vô hiệu hóa' : 'Kích hoạt';
    editor(
      action + ' tài khoản',
      `<p>${action} tài khoản của <strong>${esc(u.name)}</strong>? Các bài đã nộp và kết quả cũ được giữ nguyên.</p>`,
      () => save('users', { status: enabled ? 'archived' : 'active' }, u.id),
      { after: refresh, label: action }
    );
  });
}
