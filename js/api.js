// Đọc học liệu, tiến độ và dữ liệu nghiệp vụ qua API hoặc bản lưu trên thiết bị.
// Để trống khi chạy Pages. Có thể đổi trong Cài đặt mà không cần sửa mã.
import { stampCollections } from './modules/records.js';
import { checkClassWrite, migrateClasses } from './modules/classroom.js';
import { compareMilestones } from './modules/dates.js';
export const API_BASE_URL = '';
export const collections = [
  'users',
  'classes',
  'enrollments',
  'periods',
  'events',
  'timelines',
  'causalityLinks',
  'quizQuestions',
  'quizResults',
  'assignments',
  'submissions',
  'grades',
  'chapters',
  'lessons'
];
export const dbKey = 'skn.data.v1';
const curriculumVersion = '2026-12-curriculum-5';
const baseKey = 'skn.api';
const seed = new URL('../assets/data/db.json', import.meta.url);
let base = '';
let offline = false;
export const db = {};
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const byId = (name, id) => db[name]?.find((row) => String(row.id) === String(id));
export const active = (name) => (db[name] || []).filter((row) => row.status === 'active');
export const getBase = () => localStorage.getItem(baseKey) ?? API_BASE_URL;
export const isRemote = () => Boolean(base);
export const usingFallback = () => offline;
export const simulation = () => localStorage.getItem('skn.sim') || 'normal';
export const setSimulation = (mode) => localStorage.setItem('skn.sim', mode);
export const clone = (obj) => JSON.parse(JSON.stringify(obj));

export function setBase(value) {
  value = value.trim().replace(/\/+$/, '');
  if (value && !/^https?:\/\//i.test(value))
    throw Error('Địa chỉ cần bắt đầu bằng http:// hoặc https://.');
  if (value) {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash)
      throw Error('Nhập URL gốc, không kèm tài khoản hoặc tham số.');
  }
  localStorage.setItem(baseKey, value);
}

// Gửi yêu cầu và kiểm tra phản hồi JSON.
async function request(url, method = 'GET', data) {
  const res = await fetch(url, {
    method,
    signal: AbortSignal.timeout(6000),
    cache: 'no-store',
    ...(data && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  });
  if (!res.ok)
    throw Error(
      `Máy chủ phản hồi ${res.status}. Kiểm tra nguồn dữ liệu.${method !== 'GET' ? ' Thay đổi chưa lưu.' : ''}`
    );
  return res.json();
}

// Kiểm tra cấu trúc dữ liệu trước khi gắn vào giao diện.
function assertData(data) {
  for (const key of collections) {
    if (!Array.isArray(data[key]) || data[key].some((row) => row.id == null))
      throw Error(`Thiếu dữ liệu ${key}.`);
  }
  return stampCollections(data);
}

// Chỉ thêm mốc và liên kết mới. Giữ nguyên cạnh đã sửa, đã ẩn và trục tự tạo.
export function mergeCausality(data, fresh) {
  const existing = new Map(data.events.map(e => [e.id, e]));
  const periods = new Map(data.periods.map(p => [p.id, p]));
  for (const event of fresh.events.filter(e => e.id.startsWith('cx-'))) {
    const p = periods.get(event.periodId);
    if (!p || existing.has(event.id)) continue;
    data.events.push(event);
    existing.set(event.id, event);
    p.start = Math.min(p.start, event.year);
    p.end = Math.max(p.end, event.year);
    const timeline = data.timelines.find(t => t.id === 'curriculum-' + event.grade);
    if (timeline && !timeline.eventIds.includes(event.id)) {
      const i = timeline.eventIds.findIndex(id => compareMilestones(existing.get(id)?.date, event.date) > 0);
      timeline.eventIds.splice(i < 0 ? timeline.eventIds.length : i, 0, event.id);
    }
    for (const lesson of data.lessons.filter(l => event.lessonIds.includes(l.id))) {
      if (!lesson.relatedEventIds.includes(event.id)) lesson.relatedEventIds.push(event.id);
    }
  }
  const links = data.causalityLinks;
  for (const c of fresh.causalityLinks.filter(c => c.id.startsWith('cx-'))) {
    const a = existing.get(c.fromEventId), b = existing.get(c.toEventId);
    if (!a || !b || compareMilestones(a.date, b.date) > 0) continue;
    if (links.some(l => l.id === c.id || (l.fromEventId === a.id && l.toEventId === b.id))) continue;
    const seen = new Set([b.id]);
    for (const id of seen) for (const link of links)
      if (link.status === 'active' && link.fromEventId === id) seen.add(link.toEventId);
    if (!seen.has(a.id)) links.push(c);
  }
}

// Ưu tiên máy chủ đã cấu hình, sau đó dùng bản lưu cục bộ.
export async function init() {
  base = getBase();
  offline = false;
  if (base) {
    try {
      const rows = await Promise.all(collections.map((name) => request(`${base}/${name}`)));
      Object.assign(
        db,
        assertData(Object.fromEntries(collections.map((key, i) => [key, rows[i]])))
      );
      return;
    } catch {
      offline = true;
      base = '';
    }
  }
  let stored = localStorage.getItem(dbKey);
  let data = stored ? null : await request(seed);
  if (stored) {
    try {
      data = JSON.parse(stored);
      if (!data || !Array.isArray(data.users)) throw Error();
    } catch {
      // Bản lưu hỏng hoặc thiếu danh mục: bỏ bản lưu để không kẹt màn hình lỗi, dùng lại dữ liệu mẫu.
      localStorage.removeItem(dbKey);
      stored = null;
      data = null;
    }
  }
  if (!data) data = await request(seed);
  if (stored && localStorage.getItem('skn.curriculum.version') !== curriculumVersion) {
    const fresh = await request(seed);
    // Giữ tài khoản, bài nộp, kết quả thi và dữ liệu do người dùng tạo.
    if (localStorage.getItem('skn.curriculum.version') !== '2026-12-curriculum-4') for (const name of [
      'grades',
      'chapters',
      'lessons',
      'periods',
      'events',
      'timelines',
      'quizQuestions'
    ]) {
      const old = data[name] || [];
      data[name] = [
        ...fresh[name].map((row) => {
          const previous = old.find((x) => x.id === row.id);
          if (!previous || ['grades', 'chapters', 'lessons'].includes(name)) return row;
          // Cập nhật nội dung biên soạn đã sửa, giữ trạng thái quản trị của bản ghi.
          if (name === 'quizQuestions' && row.origin === 'authored')
            return { ...row, status: previous.status ?? row.status };
          return {
            ...row,
            ...previous,
            lessonId: row.lessonId,
            lessonIds: row.lessonIds,
            chapterId: row.chapterId,
            grade: row.grade,
            difficulty: row.difficulty,
            origin: row.origin,
            ...(name === 'events' ? { image: row.image, photoNote: row.photoNote } : {})
          };
        }),
        ...old.filter((row) => !fresh[name].some((x) => x.id === row.id))
      ];
    }
    mergeCausality(data, fresh);
  }
  migrateClasses(data);
  data = assertData(data);
  // Mở một thẻ chỉ đọc không được ghi lại bản sao cũ lên thay đổi từ thẻ khác.
  const encoded = JSON.stringify(data);
  if (encoded !== stored) {
    if (localStorage.getItem(dbKey) !== stored) return init();
    localStorage.setItem(dbKey, encoded);
  }
  localStorage.setItem('skn.curriculum.version', curriculumVersion);
  Object.assign(db, data);
}

// Khôi phục dữ liệu mẫu trên trình duyệt.
export async function restore() {
  const data = assertData(await request(seed));
  localStorage.setItem(dbKey, JSON.stringify(data));
  localStorage.setItem('skn.curriculum.version', curriculumVersion);
  for (const key of Object.keys(localStorage)) {
    if (/^skn\.(draft|attempt|ai|notes|log|sim)\b/.test(key)) localStorage.removeItem(key);
  }
  setBase('');
  base = '';
  offline = false;
  Object.assign(db, data);
}

export function readLog(limit = 80) {
  try {
    const items = JSON.parse(localStorage.getItem('skn.log') || '[]');
    return Array.isArray(items) ? items.slice(0, limit) : [];
  } catch {
    return [];
  }
}

export function logAction(action, label) {
  const items = readLog(80);
  items.unshift({
    action,
    label,
    date: new Date().toISOString(),
    user: sessionStorage.getItem('skn.session')
  });
  localStorage.setItem('skn.log', JSON.stringify(items.slice(0, 80)));
}

const schoolData = ['users', 'classes', 'enrollments', 'assignments', 'submissions'];

export async function refreshSchool() {
  if (!base) {
    const data = JSON.parse(localStorage.getItem(dbKey));
    if (!data) throw Error('Dữ liệu đã thay đổi. Hãy tải lại trang.');
    Object.assign(db, data);
  } else {
    const rows = await Promise.all(schoolData.map(name => request(base + '/' + name)));
    schoolData.forEach((name, i) => { db[name] = rows[i]; });
  }
}

export function uid() {
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('');
}
// Truyền id để sửa, bỏ qua id để tạo mới. Không xóa dữ liệu đang được tham chiếu.

// Kiểm tra bản ghi và lưu theo nguồn dữ liệu hiện tại.
export async function save(name, values, id, expectedStatus) {
  if (!collections.includes(name)) throw Error('Danh mục không hợp lệ.');
  const schoolWrite = schoolData.includes(name) && name !== 'users';
  if (base && schoolWrite) await refreshSchool();
  else if (!base) Object.assign(db, JSON.parse(localStorage.getItem(dbKey)));
  const prev = id != null && (base && expectedStatus && !schoolWrite
    ? await request(`${base}/${name}/${encodeURIComponent(id)}`) : byId(name, id));
  if (expectedStatus && prev?.status !== expectedStatus)
    throw Error('Yêu cầu đã được xử lý. Hãy tải lại trang để xem kết quả.');
  if (
    !prev &&
    name === 'submissions' &&
    db.submissions.some(
      (s) =>
        s.assignmentId === values.assignmentId && s.userId === values.userId && s.status !== 'draft'
    )
  ) {
    throw Error('Bài này đã được nộp. Hãy tải lại trang để xem kết quả.');
  }
  if (name === 'quizResults' && values.token) {
    const existing = db.quizResults.find(
      (r) => r.token === values.token && r.userId === values.userId
    );
    if (existing) return existing;
  }
  if (id != null && !prev) throw Error('Không tìm thấy bản ghi. Hãy tải lại trang.');
  const now = new Date().toISOString();
  let item = {
    status: 'active',
    ...prev,
    ...values,
    id: prev ? prev.id : uid(),
    createdAt: prev?.createdAt || now,
    updatedAt: now
  };
  if (schoolWrite) {
    const actor = byId('users', sessionStorage.getItem('skn.session'));
    checkClassWrite(db, actor, name, item, prev, values.joinCode);
    delete item.joinCode;
  }
  if (
    name === 'users' &&
    db.users.some((u) => u.id !== item.id && u.email.toLowerCase() === item.email.toLowerCase())
  ) {
    throw Error('Email này đã được sử dụng.');
  }
  if (base) {
    const path = `${base}/${name}` + (prev ? '/' + encodeURIComponent(prev.id) : '');
    item = { ...item, ...(await request(path, prev ? 'PUT' : 'POST', item)) };
  }
  const rows = prev ? db[name].map((r) => (r.id === prev.id ? item : r)) : [...db[name], item];
  if (!base) localStorage.setItem(dbKey, JSON.stringify({ ...db, [name]: rows }));
  db[name] = rows;
  logAction(prev ? 'Cập nhật' : 'Tạo mới', item.title || item.name || item.label || name);
  return item;
}

export function archive(name, id) {
  const status = byId(name, id).status === 'active' ? 'archived' : 'active';
  return save(name, { status }, id);
}
