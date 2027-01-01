// Học sinh học ngay. Giáo viên chỉ có quyền sau khi được duyệt.
import { save, active } from '../api.js';
import { passwordFields, findEmail } from '../auth.js';
import { $, field, submit, formAction } from '../ui.js';
import { access, email, password, loginLink, redirect } from './access.js';

export function render() {
  const classes = new Set(['10A1', '10A2', '11A1', '11A2', '12A1', '12A2',
    ...active('users').map(u => u.className).filter(Boolean)]);
  access(
    'Tạo tài khoản',
    'Chỉ dùng thông tin và mật khẩu mẫu cho bài thực hành này.',
    `
      <form class="stack">
        ${field('name', 'Họ và tên', '', 'text', 'required minlength="2" maxlength="65" autocomplete="name"')}
        ${email()}
        <div class="grid2">
          ${field('role', 'Vai trò', 'student', [['student', 'Học sinh'], ['teacher', 'Giáo viên']], 'required aria-describedby="role-hint"')}
          ${field('className', 'Lớp', '12A1', [...classes].map(c => [c, c]))}
        </div>
        <p class="sub small" id="role-hint" aria-live="polite"></p>
        ${password('Mật khẩu', 'password', 'new-password')}
        ${password('Nhập lại mật khẩu', 'confirm', 'new-password')}
        ${submit('Tạo tài khoản', 'arrow')}
      </form>
      <p class="centered text-center small">Đã có tài khoản? ${loginLink}</p>
    `
  );
  function explain() {
    const teacher = $('#role').value === 'teacher';
    $('#role-hint').textContent = teacher
      ? 'Sau khi quản trị viên duyệt, vào Lớp học để tạo lớp và lấy mã mời học sinh.'
      : 'Lớp trong hồ sơ dùng để gợi ý bài học. Sau khi đăng ký, vào Lớp học để nhập mã giáo viên gửi.';
    $('form button[type=submit]').outerHTML = submit(teacher ? 'Gửi yêu cầu đăng ký' : 'Tạo tài khoản', 'arrow');
  }
  $('#role').addEventListener('change', explain);
  explain();
  formAction($('form'), async v => {
    if (!['teacher', 'student'].includes(v.role) || !classes.has(v.className))
      throw Error('Hãy chọn vai trò và lớp hợp lệ.');
    if (v.name.length < 2) throw Error('Vui lòng nhập họ và tên.');
    if (v.password.length < 8 || v.password !== v.confirm)
      throw Error('Hai mật khẩu cần trùng nhau và có ít nhất 8 ký tự.');
    if (findEmail(v.email)) throw Error('Địa chỉ email đã được đăng ký.');
    const u = await save('users', {
      name: v.name,
      email: v.email.toLowerCase(),
      className: v.className,
      role: v.role,
      status: v.role === 'teacher' ? 'pending' : 'active',
      learned: [],
      readIds: [],
      ...(await passwordFields(v.password))
    });
    if (u.status === 'pending') {
      access('Đang chờ duyệt', 'Đã lưu yêu cầu đăng ký giáo viên. Bạn có thể đăng nhập sau khi quản trị viên duyệt.', loginLink);
      $('#access-title').tabIndex = -1;
      $('#access-title').focus();
    } else redirect(u);
  });
}
