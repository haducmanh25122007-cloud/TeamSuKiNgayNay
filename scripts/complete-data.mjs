import fs from 'node:fs';
import { additions } from './causality-data.mjs';
import { stampCollections } from '../js/modules/records.js';
import { migrateClasses } from '../js/modules/classroom.js';
import { compareMilestones } from '../js/modules/dates.js';
import { pathToFileURL } from 'node:url';

export function completeData(data) {
  migrateClasses(data);
  const stamp = '2026-12-31T00:00:00.000Z'; // Ngày nhập quy ước của gói dữ liệu mẫu, theo UTC.
  const event = id => data.events.find(e => e.id === id);
  function connect(key, fromEventId, toEventId, label, explanation) {
    const id = 'cx-' + key;
    if (data.causalityLinks.some(c => c.id === id)) return;
    if (compareMilestones(event(fromEventId).date, event(toEventId).date) > 0 || !explanation || label.length > 24)
      throw Error('Kiểm tra quan hệ ' + key);
    data.causalityLinks.push({id, fromEventId, toEventId, label, explanation, status: 'active'});
  }
  for (const [key, date, title, figures, summary, label, detail, meaning] of additions) {
    const lesson = data.lessons.find(l => l.id === 'l' + key);
    const anchor = event(lesson.relatedEventIds[0]);
    const id = 'cx-' + key;
    const {grade, periodId, textbookRefs} = lesson;
    const year = Number(date);
    const p = data.periods.find(p => p.id === periodId);
    if (!event(id)) data.events.push({id, periodId, date, year, title, figures, summary, detail, meaning,
      image: anchor.image, photoNote: 'Ảnh minh họa cho bài “' + lesson.title + '”.',
      grade, textbookRefs, lessonIds: [lesson.id], datePrecision: 'year',
      approximate: ['10-06','10-09','10-13','10-15'].includes(key), status: 'active'});
    p.start = Math.min(p.start, year);
    p.end = Math.max(p.end, year);
    if (!lesson.relatedEventIds.includes(id)) lesson.relatedEventIds.push(id);
    const timeline = data.timelines.find(t => t.id === 'curriculum-' + grade);
    if (!timeline.eventIds.includes(id)) timeline.eventIds.push(id);
    if (key === '10-01') connect(key, id, 'ev10-03', label, detail);
    else if (year < anchor.year || key === '11-07') connect(key, id, anchor.id, label, detail);
    else connect(key, anchor.id, id, label, detail);
  }
  for (const t of data.timelines.filter(t => ['curriculum-10','curriculum-11'].includes(t.id)))
    t.eventIds.sort((a,b) => compareMilestones(event(a).date, event(b).date));
  connect('rosetta','ev10-01','ev10-03','Giúp đối chiếu','Phiến đá tìm thấy năm 1799 có cùng một sắc lệnh viết bằng ba hệ chữ. So sánh tên riêng với phần tiếng Hy Lạp giúp Champollion và các nhà nghiên cứu xác định giá trị âm của kí hiệu.');
  connect('hue','ev10-02','ev10-04','Tạo cơ chế','Công ước 1972 đặt ra quy trình lập hồ sơ và đánh giá giá trị nổi bật toàn cầu. Trong khuôn khổ ấy, Việt Nam đề cử và Quần thể di tích Cố đô Huế được ghi danh năm 1993.');
  connect('my-son','ev10-02','cx-10-16','Tạo cơ chế','Công ước tạo cơ sở để các quốc gia đề cử di tích. Giá trị văn hóa của Mỹ Sơn được đánh giá qua hồ sơ và quy trình thẩm định trước khi ghi danh năm 1999.');
  connect('angkor','ev10-02','cx-10-14','Tạo cơ chế','Cơ chế Di sản thế giới cho phép Campuchia đề cử Angkor và huy động sự hợp tác quốc tế để bảo vệ quần thể.');
  connect('giza','ev10-05','ev10-06','Hỗ trợ quản lí','Tại Ai Cập cổ đại, chữ viết và bộ máy quản lí giúp ghi chép khẩu phần, nhân công và vận tải. Đó là một điều kiện tổ chức các công trình lớn, trong đó có quần thể Giza.');
  connect('khmer','cx-10-13','ev10-14','Giao lưu','Sự lan truyền của Ấn Độ giáo qua các tuyến giao lưu là một phần bối cảnh văn hóa để triều đình Khmer xây dựng Angkor Wat thờ thần Vishnu. Người Khmer phát triển phong cách kiến trúc riêng.');
  connect('champa','cx-10-13','ev10-16','Giao lưu','Quan hệ đường biển góp phần đưa tín ngưỡng thờ Shiva đến Chăm-pa. Người Chăm kết hợp yếu tố du nhập với kĩ thuật và thẩm mĩ bản địa để xây dựng các đền tháp tại Mỹ Sơn.');
  connect('oc-eo','cx-10-13','ev10-17','Mở đường buôn bán','Tàu buôn qua các tuyến biển nối Ấn Độ với Đông Nam Á tạo điều kiện để cư dân Óc Eo trao đổi hàng hóa và phát triển nghề thủ công.');
  connect('nguyen','cx-11-11','ev11-13','Hỗ trợ tổ chức','Bộ máy hành chính thống nhất giúp triều đình phối hợp với địa phương để chuẩn bị thuyền và nhân lực cho những chuyến đo đạc. Hoạt động trên biển đã có từ trước cải cách.');
  connect('tran','e39','cx-11-07','Rút kinh nghiệm','Sau thất bại năm 1285, nhà Nguyên chuẩn bị vận chuyển nhiều lương thực bằng đường biển cho cuộc xâm lược tiếp theo. Đoàn thuyền tiếp tế trở thành mục tiêu của quân Trần ở Vân Đồn.');
  connect('thong-nhat','e21','e41','Tạo điều kiện','Chiến thắng năm 1975 kết thúc tình trạng chia cắt lãnh thổ. Tổng tuyển cử tháng 4 năm 1976 và kì họp đầu tiên của Quốc hội khóa VI hoàn tất thống nhất về mặt nhà nước.');
  return stampCollections(data, stamp);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = completeData(JSON.parse(fs.readFileSync('db.json','utf8')));
  const text = JSON.stringify(data, null, 2) + '\n';
  for (const path of ['db.json','assets/data/db.json']) fs.writeFileSync(path, text);
  console.log(data.events.length, 'mốc,', data.causalityLinks.length, 'quan hệ');
}
