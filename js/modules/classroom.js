// Tên lớp trong hồ sơ chỉ gợi ý khối học. Quyền nhận bài phụ thuộc vào thành viên của từng lớp.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const normalizeCode = value => String(value || '').replace(/[\s-]+/g, '').toUpperCase();
export const normalizeName = value => String(value || '').trim().replace(/\s+/g, ' ').normalize('NFC');

export function newClassCode(classes) {
  let code;
  do {
    code = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % alphabet.length]).join('');
  } while (classes.some(c => c.code === code));
  return code;
}

// Chỉ chuyển đổi dữ liệu cũ một lần. Không tự ghi danh người mới theo tên lớp.
export function migrateClasses(data) {
  if (data.classes != null || data.enrollments != null) return;
  data.classes = [];
  data.enrollments = [];
  function ensureClass(teacherId, name) {
    const existing = data.classes.find(c => c.teacherId === teacherId && c.name === name);
    if (existing) return existing;
    const room = { id: 'class-' + (data.classes.length + 1), teacherId, name,
      code: newClassCode(data.classes), status: 'active' };
    data.classes.push(room);
    return room;
  }
  for (const a of data.assignments) a.classId = ensureClass(a.teacherId, a.className).id;
  // Hai lớp thực hành ban đầu, bao gồm lớp 12A2 chưa có bài tập.
  for (const teacher of data.users.filter(u => ['u2', 'u8'].includes(u.id) && u.role === 'teacher' && u.className))
    ensureClass(teacher.id, teacher.className);
  for (const c of data.classes) {
    const tasks = new Set(data.assignments.filter(a => a.classId === c.id).map(a => a.id));
    const authors = new Set(data.submissions.filter(s => tasks.has(s.assignmentId)).map(s => s.userId));
    const unique = data.classes.filter(other => other.name === c.name).length === 1;
    for (const u of data.users.filter(u => u.role === 'student')) {
      if (!authors.has(u.id) && !(unique && u.className === c.name)) continue;
      data.enrollments.push({ id: 'member-' + (data.enrollments.length + 1), classId: c.id,
        studentId: u.id, status: 'active' });
    }
  }
}

const isUser = (db, id, role) => db.users.some(u => u.id === id && u.role === role && u.status === 'active');
export const teacherClasses = (db, id) => db.classes.filter(c => c.teacherId === id && c.status === 'active');
export const members = (db, classId, status = 'active') => db.enrollments.filter(e =>
  e.classId === classId && e.status === status && isUser(db, e.studentId, 'student'));

export function studentClasses(db, id, status = 'active') {
  if (!isUser(db, id, 'student')) return [];
  const ids = new Set(db.enrollments.filter(e => e.studentId === id && e.status === status).map(e => e.classId));
  return db.classes.filter(c => ids.has(c.id) && c.status === 'active' && isUser(db, c.teacherId, 'teacher'));
}

export function studentTasks(db, id) {
  const rooms = studentClasses(db, id);
  return db.assignments.filter(a => a.status === 'active' &&
    rooms.some(c => c.id === a.classId && c.teacherId === a.teacherId))
    .sort((a, b) => a.due.localeCompare(b.due));
}

// Kiểm tra lại sau khi nạp bản mới nhất, kể cả khi biểu mẫu được mở từ thẻ cũ.
export function checkClassWrite(db, actor, name, item, prev, code) {
  const teacher = actor?.role === 'teacher' && actor.status === 'active';
  const student = actor?.role === 'student' && actor.status === 'active';
  if (name === 'classes') {
    if (!teacher || item.teacherId !== actor.id || prev) throw Error('Bạn không thể tạo lớp này.');
    item.name = normalizeName(item.name);
    if (!item.name || item.name.length > 50) throw Error('Tên lớp cần từ 1 đến 50 ký tự.');
    if (teacherClasses(db, actor.id).some(c => c.name.toLowerCase() === item.name.toLowerCase()))
      throw Error('Bạn đã có lớp này. Hãy chọn tên khác.');
    item.code = newClassCode(db.classes);
    return;
  }
  if (name === 'submissions') {
    const task = db.assignments.find(a => a.id === item.assignmentId);
    if (prev) {
      if (!teacher || task?.teacherId !== actor.id || prev.assignmentId !== item.assignmentId ||
          item.userId !== prev.userId || prev.status === 'draft' || item.status !== 'graded')
        throw Error('Bạn không thể chấm bài này.');
    } else if (!student || actor.id !== item.userId || item.status !== 'submitted' ||
        !studentTasks(db, actor.id).includes(task)) {
      throw Error('Bạn không còn quyền nộp bài này. Hãy kiểm tra lại lớp học.');
    }
    return;
  }
  const room = db.classes.find(c => c.id === item.classId && c.status === 'active');
  if (!room || !isUser(db, room.teacherId, 'teacher')) throw Error('Lớp học không còn hoạt động.');
  const owner = teacher && room.teacherId === actor.id;
  if (name === 'assignments') {
    if (!owner || item.teacherId !== actor.id || (prev && prev.teacherId !== actor.id))
      throw Error('Chỉ được giao bài cho lớp của bạn.');
    if (prev && prev.classId !== room.id && db.submissions.some(s => s.assignmentId === prev.id && s.status !== 'draft'))
      throw Error('Đã có học sinh nộp bài. Không thể đổi lớp nhận bài.');
    item.className = room.name;
    return;
  }
  if (name !== 'enrollments') return;
  if (!isUser(db, item.studentId, 'student')) throw Error('Cần tài khoản học sinh đang hoạt động.');
  if (prev && (prev.classId !== room.id || prev.studentId !== item.studentId))
    throw Error('Không thể đổi lớp hoặc học sinh của yêu cầu này.');
  const other = db.enrollments.find(e => e.studentId === item.studentId && e.classId === room.id && e.id !== item.id);
  if (other) throw Error('Học sinh đã có trong danh sách. Hãy tải lại trang.');
  if (student && item.studentId === actor.id && item.status === 'pending' && normalizeCode(code) === room.code) {
    if (prev?.status === 'pending') throw Error('Bạn đã gửi yêu cầu. Hãy chờ giáo viên duyệt.');
    if (prev?.status === 'active') throw Error('Bạn đã tham gia lớp này.');
    return;
  }
  if (!owner) throw Error('Bạn không có quyền quản lý lớp này.');
  if (item.status === 'active' && prev?.status !== 'active') return;
  if (item.status === 'rejected' && prev?.status === 'pending') return;
  if (item.status === 'removed' && prev?.status === 'active') return;
  throw Error('Trạng thái học sinh đã thay đổi. Hãy tải lại trang.');
}
