# Đợt 7 – Nghiệm thu tích hợp và phát hành an toàn

Ngày chuẩn bị: 22/12/2026. Không phải quyết định phát hành. Mã nền Đợt 6: 8cc462f7f19186ec16e17d5d4e280091cd7d3536; CI Đợt 6: 51014290235 (225/225 và Chromium đạt). Nhánh production trong cấu hình GitHub: deploy/cloudflare-preserve-api-20261028; HEAD kiểm tra ban đầu: 4e082f560cab2389d4b453c6548d10889f16efbc. Đợt 6 đi trước 29 commit, không thiếu commit nào trên nhánh này; không merge vào main (hai nhánh có lịch sử khác nhau).

## Phạm vi và nguyên tắc

- GitHub chỉ push nhánh feature/dot7-release-readiness-20261222, PR bản nháp, không merge, không gọi deploy. Workflow QA không có bước ghi dữ liệu thật hay Cloudflare publish.
- Giữ nguyên project, database, danh tính server và cơ chế đăng nhập. Không tạo mã học sinh, không nhập hay xóa dữ liệu trên production. Không chuyển đổi Firestore, không đổi Firebase rules, không đổi hạn mức/billing.
- Báo cáo công khai chỉ chứa mã HTTP, trạng thái/hợp đồng, thông tin phiên bản và metadata project; không in response chứa hồ sơ, cookie, token hoặc lỗi gốc. Không gọi /api/health ở máy chủ đang chạy khi chưa chứng minh phiên bản (backend cũ có thể write probe).
- /api/release/readiness là hợp đồng chỉ đọc mới, duy nhất một GET sentinel (cham_users/health-check), không yêu cầu sentinel tồn tại, không bootstrap tài khoản; cache 30 phút khi đọc thành công, 1 phút khi lỗi, đồng thời dùng chung lần đọc. Chỉ chứng minh đọc, không chứng minh ghi, dung lượng hạn mức hay an toàn triển khai toàn trường.
- Build sinh dist/cham-release.json (commit SHA nếu xác minh được, SHA256 index và assets, contract). Không dùng public/cham-deployment.json cũ làm bằng chứng rằng Đợt 7 đã lên live. Nếu git metadata không có, commit là null, không giả mạo.
- Bản đóng gói được tạo từ checkout đã kiểm thử, không gồm content-data, .env, source, dữ liệu Firestore; runtime manifest kiểm tra module và dung lượng. File kiểm thử/ảnh chụp là giả lập, không dùng làm số liệu thực nghiệm.

## Cổng nghiệm thu (phải đạt trước khi phát hành chính thức)

1. **GitHub:** build bằng npm ci, TypeScript, hồi quy Đợt 2–6, các test 25 trạm/5 khối/4 chặng, 3 vai trò, phân quyền, mất mạng, mã HS, PDF 5MB/20 trang, Word/Excel, package thực tế và kiểm thử điện thoại giả lập. Lưu link run, commit, artifacts; không coi runner đỏ là thành công.
2. **Cloudflare:** API metadata GET chỉ dùng secret hiện có nếu có. Xác minh đúng project chamdanang-gddp, production branch, canonical production deployment ID/commit/status. Không đổi cài đặt. Nếu secret thiếu/không đủ quyền, người sở hữu mở Workers & Pages > chamdanang-gddp > Deployments/Settings và cung cấp ảnh đã che thông tin nhạy cảm. Cơ chế Git integration có thể tự phát hành khi merge production; xác nhận nhánh, build và preview policy trước khi merge.
3. **Firebase:** người sở hữu xác nhận đúng project/database hiện tại, Usage/Quotas, billing và log lỗi RESOURCE_EXHAUSTED/503; không tự nâng gói. Ảnh Usage không chứa danh sách học sinh/tài khoản. Xác minh backup/restore sẵn có và biện pháp bảo vệ dữ liệu. Các thao tác xuất backup Firestore có thể cần billing hoặc chi phí; không chạy khi chưa có phê duyệt riêng.
4. **Môi trường thử:** chuẩn bị cơ sở dữ liệu/dự án thử riêng, CHAM_ENV=test và AUTH_FIRESTORE_PROJECT + AUTH_FIRESTORE_DATABASE riêng; không trỏ preview ghi vào production. Các bài kiểm thử ghi phải dùng hồ sơ giả lập, sao chép dữ liệu thật chỉ khi được phép và đã ẩn danh. Kiểm tra login 3 vai trò, mã học sinh, tiến độ/đồng bộ (mất mạng rồi có mạng), giao việc, duyệt PDF, thống kê, xuất Word/Excel trên mobile vật lý. Không kết luận đã có số liệu thật nếu chưa kiểm tra.
5. **Quyết định phát hành:** sau khi người sở hữu xác nhận bằng văn bản, xác định điểm khôi phục GitHub + Cloudflare deployment + revision backend + backup ID/thời gian/bằng chứng restore. Không tạo backup trả phí, đổi traffic hay deploy nếu chưa được phê duyệt.

## Thứ tự cập nhật sau khi có xác nhận

- Đầu tiên cập nhật backend Node.js đang phục vụ chamdanang-gddp.ai.studio bằng bản candidate tương thích ngược, giữ identity và biến cấu hình Firestore. Thử bản mới trên môi trường riêng trước; kiểm tra GET mới trả contract và 200 với storage connected; teacher/class-task/admin-report endpoints phải yêu cầu xác thực. Không triển khai giao diện mới khi backend còn thiếu route hoặc 503.
- Chỉ khi backend đạt và Cloudflare production branch/deploy control đã được xác minh, merge đúng commit vào deploy/cloudflare-preserve-api-20261028, không vào main. Lưu ý merge có thể tự động publish. Theo dõi deploy, kiểm tra cham-release.json và hash/entry asset so với ứng viên, sau đó smoke test bằng tài khoản thử đã được phép; không quét toàn trường.
- Nếu 503, 401 sai, thiếu route 404/502, dữ liệu mất kết nối, phiên bản sai: **dừng phát hành**. Không xóa dữ liệu, reset account, tạo lại DB hay chuyển sang dự án Firebase mới để xử lý.
- Khôi phục frontend về canonical production deployment ID đã lưu; backend về revision trước bằng cơ chế rollback của nhà cung cấp; giữ nguyên database và tiến độ đã phát sinh. Đối chiếu trạng thái đọc, login và phiên bản. Khôi phục dữ liệu thật từ backup chỉ khi có sự cố dữ liệu và phê duyệt riêng – không mặc định ghi đè dữ liệu sau release.
- Theo dõi lỗi 503 và quota; báo cáo trường/lớp chỉ tải khi yêu cầu. Số liệu khảo sát trước/sau, ảnh dạy học, xác nhận trường và dữ liệu 2/24 vẫn cần cô cung cấp; artifact QA không thay thế minh chứng.

## Trạng thái
Chờ kết quả workflow Dot 7 và kiểm tra quản lý trực tiếp. Bất kỳ cổng live/backup/quota/thiết bị thật chưa đạt hoặc chưa xác minh đều phải ghi là BLOCKED, không phải READY.

### Bổ sung cổng backend trong bản đề xuất
Workflow publish hiện có được giữ nguyên; không thay đổi workflow có quyền phát hành khi chưa có phê duyệt. Chuẩn bị hai lệnh kiểm tra chỉ đọc: node scripts/dot7-live-preflight.mjs --backend-only trước publish và node scripts/verify-deployed-release.mjs sau publish (dùng đúng build). Chỉ tích hợp vào quy trình publish khi chủ sở hữu chấp thuận. Cơ chế Cloudflare Git integration có thể tự chạy ngoài cổng GitHub này, vì vậy không merge production trước khi xác nhận backend và cấu hình Cloudflare. Gói ứng viên sạch được kiểm tra trước khi máy chủ test khởi động. Chỉ lưu mã phiên bản, SHA256 tài sản và runtime manifest đã lọc; không xuất mã backend/dependency của gói runtime dưới dạng artifact. Tái tạo gói từ commit đã nghiệm thu trong môi trường triển khai được cấp quyền.
