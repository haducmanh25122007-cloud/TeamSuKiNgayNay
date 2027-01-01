# Sử Ký Số

**TimeLine · BTL-09 · Nhóm Sử Ký Ngày Nay (`CSE122-67ANM01 · VJZUD4`)** là website học Lịch sử THPT (GDPT 2018) qua ảnh tư liệu, trục thời gian và sơ đồ nhân quả. Học sinh có thể đi từ một đáp án sai về đúng mốc kiến thức, rồi dùng tư liệu để viết bài. Giáo viên biên tập nội dung, quản lý lớp, giao bài và phản hồi ngay trên cùng bộ dữ liệu.

[Trải nghiệm trên GitHub Pages](https://haducmanh25122007-cloud.github.io/TeamSuKiNgayNay/) · [Đăng nhập nhanh](https://haducmanh25122007-cloud.github.io/TeamSuKiNgayNay/pages/login.html) · [Ảnh giao diện](design/mockups/README.md) · [Kịch bản bảo vệ](docs/obs-video-script-guide.md)

![Trang chủ với ảnh tư liệu Điện Biên Phủ](design/mockups/index-1440-light.jpg)

## Thành viên và phạm vi

| Thành viên | Tài khoản GitHub | Phạm vi phụ trách | Nhánh & PR vào `dev` | Số trang |
|---|---|---|---|---:|
| **SV1 · TRAN ANH TAI** · `2551271212` · Nhóm trưởng | [@Tai2607](https://github.com/Tai2607) | Khách, học sinh, kho 73 ảnh tư liệu và responsive | `feature/sv1-student-visitor` · [PR #3](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay/pull/3) | 8 |
| **SV2 · PHAN TAT QUAN** · `2551271203` | [@PhanTatQuan2551271203](https://github.com/PhanTatQuan2551271203) | Giáo viên, dữ liệu 14 danh mục, Mock API và review PR | `feature/sv2-teacher-api` · [PR #2](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay/pull/2) | 5 |
| **SV3 · HA DUC MANH** · `2551271180` | [@haducmanh25122007-cloud](https://github.com/haducmanh25122007-cloud) | Quản trị, 7 trang chung, nền tảng giao diện, kiểm thử QA và phát hành | `feature/sv3-admin-foundation` · [PR #1](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay/pull/1) | 10 |

Thứ tự tích hợp vào `dev`: **SV3 → SV2 → SV1**, sau đó hợp nhất `dev` vào `main` qua [PR #4](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay/pull/4). Xem chi tiết [phân công nhóm](docs/team-assignment.md), [danh mục 23 trang](docs/screen-list.md) và [kịch bản quay video](docs/obs-video-script-guide.md). Các liên kết GitHub Pages phản ánh bản phát hành từ nhánh `main`; dùng máy chủ cục bộ để xem bản đang phát triển trên nhánh.

## Kiểm kê 16 màn hình bắt buộc và 7 trang chung

| Vai trò | Màn hình | Tệp mã nguồn | CRUD / Trạng thái | Phụ trách |
|---|---|---|---|---|
| Khách | Trang chủ Khách | [index.html](index.html) | R | SV1 |
| Khách | Preview trục thời gian | [visitor-preview.html](pages/visitor-preview.html) | R | SV1 |
| Khách | Đăng ký | [register.html](pages/register.html) | C | SV1 |
| Học sinh | Dashboard | [student-dashboard.html](pages/student-dashboard.html) | R | SV1 |
| Học sinh | Trục thời gian | [student-timeline.html](pages/student-timeline.html) | R | SV1 |
| Học sinh | Sơ đồ nhân quả | [student-causality.html](pages/student-causality.html) | R | SV1 |
| Học sinh | Quiz ôn tập | [student-quiz.html](pages/student-quiz.html) | C/R | SV1 |
| Học sinh | Nộp bài | [student-submission.html](pages/student-submission.html) | C/R | SV1 |
| Giáo viên | Dashboard GV | [teacher-dashboard.html](pages/teacher-dashboard.html) | R | SV2 |
| Giáo viên | Quản lý sự kiện | [teacher-event-manage.html](pages/teacher-event-manage.html) | C/R/U/D | SV2 |
| Giáo viên | Dựng trục thời gian | [teacher-timeline-build.html](pages/teacher-timeline-build.html) | C/R/U/D | SV2 |
| Giáo viên | Dựng sơ đồ nhân quả | [teacher-causality-build.html](pages/teacher-causality-build.html) | C/R/U/D | SV2 |
| Giáo viên | Giao & chấm bài | [teacher-assignment.html](pages/teacher-assignment.html) | C/R/U | SV2 |
| Quản trị viên | Dashboard Admin | [admin-dashboard.html](pages/admin-dashboard.html) | R | SV3 |
| Quản trị viên | Quản lý tài khoản | [admin-user-management.html](pages/admin-user-management.html) | C/R/U/D | SV3 |
| Quản trị viên | Cấu hình & giai đoạn | [admin-config.html](pages/admin-config.html) | C/R/U | SV3 |

7 trang dùng chung do **SV3** phụ trách (nâng tổng số lên **23 trang HTML**): [login.html](pages/login.html), [forgot-password.html](pages/forgot-password.html), [profile.html](pages/profile.html), [settings.html](pages/settings.html), [notifications.html](pages/notifications.html), [403.html](pages/403.html), [404.html](pages/404.html).

## Khám phá triển lãm và tùy chỉnh giao diện

Dùng mũi tên ở ảnh bìa để chuyển qua bốn mốc 1945, 1954, 1973 và 1975. Mở tên sự kiện để xem tư liệu, tác giả và bối cảnh. Thanh đọc ở mép trên theo dõi vị trí cuộn. Nếu thiết bị bật giảm chuyển động (`prefers-reduced-motion`), hiệu ứng sẽ tự động tắt và nội dung hiện ngay.

Bảng **Cài đặt giao diện** dùng chung cho cả bốn vai trò hỗ trợ **8 màu chủ đạo** (*Đỏ Tết* mặc định, *Mực xanh*, *Xanh đêm*, *Xanh rừng*, *Biển sâu*, *Tím mận*, *Nâu đất*, *Than chì*), chế độ **Sáng / Tối / Hệ thống**, độ đậm viền (*Nhẹ / Vừa / Đậm*), cỡ hiển thị (*Vừa / Lớn*), độ rõ chữ (*Thường / Rõ*), độ rộng nội dung (*Toàn màn hình / Vừa khung*) và công tắc **Giao diện dịp lễ, Tết** (kèm nút tạm dừng hiệu ứng Tết trên thanh công cụ). Phông chữ `Playfair Display` và `Be Vietnam Pro` cùng **73 ảnh JPEG tư liệu thật** (rộng từ 809 px, kèm tác giả và giấy phép) đều lưu cục bộ. Xem [quy tắc thiết kế](design/design-system.md) và [ảnh điện thoại](design/mockups/index-390-light.jpg).

## Thử trong ba phút

1. Chọn **Đăng nhập → Học sinh → Trục thời gian**. Tìm “Điện Biên Phủ”, mở ảnh và xem thông tin tác giả. Chuyển giữa ba bộ sách để xem số bài của từng bộ.
2. Mở **Xem chuỗi nhân quả**. Chọn **Truy vết từng bước** để đọc quan hệ giữa chiến thắng ngày 7/5/1954 và việc đàm phán tại Genève.
3. Mở **Nội dung bài học** từ tổng quan hoặc trục thời gian. Chọn khối → chương → bài, tìm theo nội dung, đối chiếu ba bộ sách và đánh dấu hoàn thành. Nút cuối bài mở đúng đề ôn hoặc mốc liên quan. **Ôn thi THPT** có đủ cấp bài / chương / khối / thi thử. Hai đề bấm giờ gồm mã 0801 năm 2025 và đề GDPT 2018 tự biên soạn, mỗi đề có 24 câu lựa chọn + 4 nhóm đúng/sai trong 50 phút.
4. Trong **Bài tập**, lưu nháp và nộp một bài. Đăng xuất ở ảnh đại diện, chọn **Giáo viên → Bài tập → Chấm bài**. Cho điểm, nhận xét và mở lại tài khoản học sinh để xem phản hồi.
5. Chọn **Quản trị viên → Cấu hình → API và dữ liệu** để thử trạng thái tải, rỗng hoặc lỗi. Khôi phục mẫu sẽ thay dữ liệu thực hành trên trình duyệt và kết thúc phiên hiện tại.

## Chạy cục bộ

Mở terminal trong thư mục chứa `index.html`. Máy chủ tĩnh chỉ cần Node.js 22 trở lên, không cần cài thư viện để chạy.

```powershell
npm start
```

Truy cập [trang chủ cục bộ](http://127.0.0.1:8080/). Mở qua HTTP để trình duyệt nạp được ES Modules và JSON. GitHub Pages phục vụ trực tiếp các tệp trong nhánh `main`. Bootstrap 6.0.0-alpha.2 được tham chiếu từ jsDelivr. Phông và ảnh nằm trong kho. Có thể đổi cổng bằng biến `PORT`.

### Đăng ký và duyệt giáo viên

1. Mở [Đăng ký](pages/register.html), chọn **Học sinh** để học ngay hoặc **Giáo viên** để gửi yêu cầu kèm lớp phụ trách. Dùng email mẫu riêng cho mỗi tài khoản.
2. Tại [Đăng nhập](pages/login.html), chọn **Quản trị viên**. Mở **Quản lý tài khoản → Chờ duyệt**. Kiểm tra tên, email và lớp rồi duyệt hoặc từ chối. Có thể duyệt lại trong bộ lọc **Đã từ chối**.
3. Đăng xuất, nhập email và mật khẩu vừa tạo. Nút đăng nhập nhanh Giáo viên mở tài khoản mẫu. Nếu đã mở trang đăng nhập ở thẻ khác, tải lại thẻ đó sau khi duyệt.

### Tạo lớp và thêm học sinh

1. Đăng nhập bằng tài khoản giáo viên đã duyệt. Mở [Lớp học](pages/teacher-assignment.html?tab=classes) → **Tạo lớp**. Nhập tên lớp rồi nhấn **Tạo lớp**. Mỗi lớp có mã gồm sáu ký tự.
2. Chọn **Thêm học sinh**, nhập email tài khoản học sinh đã đăng ký và nhấn **Thêm vào lớp**. Học sinh nhận bài ngay. Để thử với tài khoản mẫu, tạo lớp mới rồi dùng `student@sukiso.example`.
3. Để học sinh tự xin tham gia, chọn **Sao chép mã**. Học sinh mở [Lớp học](pages/student-submission.html?tab=classes), nhập mã và nhấn **Gửi yêu cầu**. Giáo viên chọn đúng lớp, xem **Chờ duyệt** và duyệt hoặc từ chối. Học sinh có thể gửi lại yêu cầu sau khi bị từ chối.
4. Chọn **Giao bài cho lớp**. Trong danh sách học sinh, chọn **Chi tiết** để xem từng bài, thời hạn, tình trạng nộp và chấm điểm. Điểm trung bình tính trên các bài đang giao đã được chấm, kể cả điểm 0. **Xóa khỏi lớp** giữ nguyên tài khoản, bài nộp và điểm đã có.

Lớp trong hồ sơ chỉ gợi ý học liệu. Hai giáo viên có thể tạo hai lớp cùng tên. Học sinh cần được thêm hoặc duyệt riêng ở mỗi lớp. Khi nâng cấp dữ liệu cũ, nếu nhiều giáo viên đã giao bài cho cùng tên lớp, hệ thống chỉ tự ghép những học sinh đã nộp bài cho từng giáo viên. Các học sinh còn lại dùng mã lớp hoặc email.

Mở hai thẻ cùng địa chỉ trong cùng hồ sơ trình duyệt để thử hai vai trò. Mục Lớp học cập nhật khi thẻ khác thay đổi dữ liệu cục bộ. Nếu dùng hai trình duyệt hoặc hai máy, cần cấu hình cùng một API có thể truy cập từ cả hai. Với API riêng đang dùng dữ liệu cũ, sao lưu dữ liệu và nâng cấp bản sao bằng `migrateClasses` trong [classroom.js](js/modules/classroom.js) rồi thêm mốc thời gian bằng [records.js](js/modules/records.js) trước khi chuyển nguồn. Ứng dụng không tự ghi đè máy chủ.

### Sơ đồ nhân quả lớp 10 và 11

Đăng nhập học sinh, mở **Sơ đồ nhân quả**, chọn khối, chủ đề và mốc trung tâm. Thử [lớp 10, giải mã chữ Ai Cập](pages/student-causality.html?grade=10&event=ev10-03) hoặc [lớp 11, Bạch Đằng](pages/student-causality.html?grade=11&event=ev11-07&scope=all). Bộ lọc chọn mốc trung tâm. Sơ đồ giữ các liên hệ ngoài chủ đề để giải thích đầy đủ. Trong giáo trình, mỗi bài lớp 10 và 11 có đường dẫn thẳng đến sơ đồ. Giáo viên lọc các quan hệ đã tạo theo khối.

### Tài khoản thực hành

Bốn nút đăng nhập nhanh tương ứng với Khách, Học sinh, Giáo viên và Quản trị viên. Khách không cần tài khoản. Ba tài khoản mẫu dưới đây dùng mật khẩu `SuKy2026!`.

| Vai trò | Email | Thao tác chính |
|---|---|---|
| Học sinh | `student@sukiso.example` | Học theo mốc, luyện thi, nộp bài lớp 12A1 |
| Giáo viên | `teacher@sukiso.example` | Dựng bài giảng, giao bài, chấm điểm |
| Quản trị viên | `admin@sukiso.example` | Gán lớp và vai trò, cấu hình sách và nguồn dữ liệu |

Đây là bài thực hành frontend. Phiên đăng nhập, phân quyền, mã khôi phục và ba trợ lý đều được mô phỏng ở phía trình duyệt. Chỉ dùng thông tin mẫu. Trên Pages, dữ liệu dùng chung giữa các vai trò trong cùng hồ sơ trình duyệt và cùng địa chỉ web. Hai máy khác nhau cần một API dùng chung để thấy dữ liệu của nhau.

### JSON Server tùy chọn

Dùng Node.js 22 trở lên và mở terminal thứ hai. Lệnh `npm ci` cài các công cụ phát triển theo `package-lock.json`.

```powershell
npm ci
npm run api
```

Đặt nguồn dữ liệu trong trang quản trị thành `http://127.0.0.1:3001` khi dùng máy chủ cục bộ. Lệnh `npm run api` chạy JSON Server 0.17.4 trực tiếp trên `db.json` và các thao tác ghi sẽ thay đổi tệp đó. Khi cần giữ nguyên bản mẫu, có thể chạy trên một bản sao riêng:

```powershell
New-Item -ItemType Directory -Force test-results
Copy-Item db.json test-results/demo.json
npx json-server --watch test-results/demo.json --port 3001 --host 127.0.0.1
```

Để trống URL để quay lại dữ liệu trên thiết bị. Một MockAPI tương thích cần hỗ trợ `GET` danh sách, `POST` và `PUT` theo `id` cho cả 14 danh mục. Với Pages, dùng dịch vụ HTTPS cho phép CORS. Nếu tải API không thành công, ứng dụng dùng bản đã lưu trên máy hoặc `assets/data/db.json`. Khi ghi từ xa thất bại, giao diện báo lỗi để người dùng thử lại. Hai nguồn không tự hợp nhất. Nút khôi phục không sửa máy chủ từ xa.

## Dữ liệu và kiểm thử

Hai tệp `db.json` và `assets/data/db.json` có cùng nội dung gồm **590 bản ghi trong 14 danh mục**, đầy đủ `createdAt` và `updatedAt` theo chuẩn ISO 8601 UTC (`date` và `year` là niên đại lịch sử riêng). Dữ liệu cục bộ v4 và v5 được bổ sung tự động khi mở lại web mà không cần khôi phục bản mẫu.

| Danh mục | Số bản ghi ban đầu | Danh mục | Số bản ghi ban đầu |
|---|---:|---|---:|
| `users` | 9 | `quizQuestions` | 264 |
| `classes` | 2 | `enrollments` | 6 |
| `periods` | 19 | `quizResults` | 6 |
| `events` | 113 | `assignments` | 6 |
| `timelines` | 9 | `submissions` | 8 |
| `causalityLinks` | 75 | Ảnh JPEG lưu kèm | 73 |
| `grades` | 3 | `chapters` | 19 |
| `lessons` | 51 | Bộ SGK được đối chiếu | 3 |

51 bài gồm 21 bài lớp 10, 13 bài lớp 11 và 17 bài lớp 12, đối chiếu đủ mục lục của ba bộ SGK (KNTT, CTST, CD). Mỗi bài có mục tiêu, bốn phần kiến thức, niên biểu, tư liệu và đường dẫn học tiếp. Tiến độ được lưu theo tài khoản.

264 câu gồm 60 câu từ các đề đã đối chiếu và 204 câu tự biên soạn. Đề chính thức 2025 mã 0801 có đủ 28 câu; các năm 2021–2024 hiện là tuyển chọn sáu câu/năm, đề tham khảo có tám câu, kèm liên kết mở toàn bộ nguồn. Không gắn nhãn các bộ tuyển chọn này là đề đầy đủ. Có thêm đề GDPT 2018 do nhóm biên soạn đúng cấu trúc 24 + 4. Mỗi kết quả lưu phạm vi và phân tích theo khối, chương, bài vào `quizResults`.

Phần trích dẫn và bảng tư liệu được lược thuật có xuất xứ; đoạn trích nguyên văn được phân biệt với đoạn đọc biên soạn. Các mốc, câu hỏi và liên kết có thể tra cứu trong [hồ sơ học liệu](docs/learning-sources.md). Bài làm và điểm mẫu là dữ liệu minh họa. `node scripts/build-curriculum.mjs` dựng đồng thời hai tệp dữ liệu và giữ bản ghi người dùng. `python scripts/media-complete.py` kiểm tra ảnh, kích thước và SHA-256; thêm `--download` để khôi phục ảnh thiếu từ nguồn.

```powershell
npm ci
npm run check
npm test
npm run qa:scroll
npm run qa:interaction
```

Bộ thử ưu tiên Chrome đã cài; nếu máy chưa có Chrome, dùng `npx playwright install chromium`. Có thể chạy riêng từng kịch bản: `npm run check`, `npm run qa`, `npm run journeys`, `npm run qa:registration`, `npm run qa:classes`, `npm run qa:nav`, `npm run qa:lessons`, `npm run qa:levels`, `npm run qa:migration` và `npm run qa:history` (kiểm tra mốc trước Công nguyên, năm dưới 1000, ngày nhuận và từ chối năm 0 / ngày không hợp lệ). Đặt `$env:BTL09_PORT='8080'` để thử trực tiếp trên máy chủ `npm start` đang chạy, hoặc `$env:MOCKUPS='1'` để xuất lại bộ ảnh trong `design/mockups/`. Xem chi tiết phạm vi kiểm thử tại [biên bản QA](docs/qa-report.md).

## Tài liệu bàn giao

| Nội dung | Tệp |
|---|---|
| Mục tiêu, kiến trúc, bốn kỹ năng và mô hình dữ liệu | [Đề xuất dự án](docs/project-proposal.md) |
| Đường dẫn và tiêu chí kiểm tra | [23 màn hình](docs/screen-list.md) |
| CSE122-67ANM01 · Sử Ký Ngày Nay · VJZUD4 | [Phân công nhóm](docs/team-assignment.md) |
| Trợ lý mô phỏng, cách duyệt và giới hạn | [Báo cáo sử dụng AI](docs/ai-usage-report.md) |
| Giấy phép ảnh và xuất xứ | [73 ảnh tư liệu và ảnh nền](docs/image-attributions.md) |
| Bảng màu, phông, bố cục và quy tắc tương tác | [Hệ thống thiết kế](design/design-system.md) · [Tình trạng Figma](design/figma-link.txt) |
| Phạm vi kiểm tra và cách tái hiện | [Biên bản QA](docs/qa-report.md) |

Kho [TeamSuKiNgayNay](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay) sử dụng nhánh tính năng theo từng thành viên (`SV3 → SV2 → SV1`), tích hợp qua `dev` và phát hành từ `main`. Toàn bộ thay đổi có thể tra cứu trong [lịch sử Pull Request](https://github.com/haducmanh25122007-cloud/TeamSuKiNgayNay/pulls?q=is%3Apr+is%3Amerged).
