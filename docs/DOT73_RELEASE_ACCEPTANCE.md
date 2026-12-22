# Đợt 7.3 – Nghiệm thu liên hoàn và cổng phát hành CHẠM ĐÀ NẴNG

Ngày 22/12/2026. Kế thừa Đợt 2–7.2. Không merge/deploy; không ghi dữ liệu Firebase thật, không đổi billing.

## Điểm nghiệm thu Đợt 7.2 đã khóa
- Commit: ca8c96e0aca5d61b63e4e1595af8b70cbfec5eb3 — PR nháp [#216](https://github.com/gvsinhtuyet-oss/Ch-m-N-ng/pull/216).
- [Run 51107029005](https://github.com/gvsinhtuyet-oss/Ch-m-N-ng/actions/runs/51107029005): thành công tất cả bước, 377/377 test cases (tổng 14 nhóm node test trong log, gồm kiểm thử package lồng), TypeScript, build, package, Chromium (25 trạm, các kích thước màn hình và vai trò). Artifact dot72-release-identity và dot72-local-evidence đã có trên run.
- Package kiểm thử 135.344.711 byte, dưới ngưỡng 200 MB của script kiểm tra. Không gồm dữ liệu thật, không phải một lần phát hành.
- Tham chiếu [Đợt 7.2](DOT72_FIRESTORE_EVIDENCE.md) và [quy trình phát hành](DOT7_RELEASE_RUNBOOK.md).

## Thay đổi Đợt 7.3
1. Khi CHAM_ENV=test, cấm project production đã đối chiếu (boreal-doodad-j6shk), kể cả khi chọn database khác. Giữ nguyên cấu hình production; vẫn yêu cầu project/database thử riêng. Đây là chốt bổ sung, không thay thế IAM và rà soát cài đặt deploy.
2. Nâng bộ giả lập REST trong production-api-test: chỉ đúng project/test-db, không tải endpoint ngoài trừ loopback, nhận biết collection/document lồng, phân trang, lỗi quota giả lập. Không dùng khóa/tài khoản thật.
3. Kiểm thử HTTP liên hoàn ngoài các kiểm thử cũ:
   - 12 GET readiness đồng thời chỉ một GET sentinel, không ghi.
   - Giáo viên giao nhiệm vụ idempotent, GV khác bị từ chối; mã đã thu hồi bị từ chối, mã hiện hành nhận đúng lớp bất kể classId gửi kèm.
   - HS đồng bộ tiến độ trạm hợp lệ; Admin nhận báo cáo đúng số hoàn thành và nhiệm vụ mở/đóng, không trả dữ liệu riêng, toàn bộ request storage trong báo cáo là GET.
   - 40 lần tải học liệu công khai đồng thời chỉ một lần list manifest giả lập; sau Admin xuất bản chủ đề tải được phiên bản mới, giáo viên không được xuất bản.
   - Mô phỏng lỗi RESOURCE_EXHAUSTED: API trả 503 cùng Retry-After; yêu cầu có phiên trong cửa sổ cooldown không phát sinh thêm I/O; khách chưa đăng nhập vẫn nhận 401.
4. Đã chạy cục bộ Node v24.24.0: 1 bài kiểm thử HTTP tổng hợp production server với hàng loạt assertions + 3 bài cấu hình cô lập, đều đạt. Môi trường cục bộ chỉ có các module server, chưa có frontend/npm build đầy đủ; GitHub CI sẽ thử Vite/production/package và giao diện.

## Ma trận nghiệm thu thật bắt buộc trước phát hành
| Cổng | Cách kiểm tra | Tình trạng |
| --- | --- | --- |
| Mã nguồn ứng viên | CI Đợt 7.3, commit, ảnh, manifest | Chờ CI |
| Production hiện hành | Đối chiếu đúng nhánh, commit Cloudflare và revision backend | Đã có bằng chứng Đợt 7; kiểm tra lại trước phát hành |
| Firestore | Đúng project/database; chụp Usage/Quotas, xác minh lỗi 503; không đọc danh sách học sinh | Có ảnh hạn mức; chưa xác minh truy cập xác thực hiện tại |
| Backup | Xác nhận bản sao lưu có sẵn, phạm vi và khả năng restore trên môi trường độc lập; không tạo backup trả phí khi chưa duyệt | Chưa xác minh |
| Môi trường riêng | Project/database khác production, tài khoản thử riêng, CHAM_ENV=test, kiểm tra IAM; 3 vai trò, thiết bị thật, mất mạng và kết nối lại | Chưa có project thử đã xác thực |
| Dữ liệu SKKN | Ẩn danh, đồng thuận theo quy trình trường, kết quả thực nghiệm trước/sau và sản phẩm thật | Chưa thu thập |
| Quyết định | Chủ dự án xác nhận bằng văn bản trước mọi thao tác phát hành | Chưa duyệt |

## Kịch bản trải nghiệm thực tế (sau khi có môi trường riêng)
- Admin: đăng nhập tài khoản thử; tạo giáo viên thử, kiểm tra quyền xem báo cáo. Giáo viên: tạo lớp 2/1 thử nghiệm (không dùng tên thật), cấp mã cho hai học sinh giả lập, giao một nhiệm vụ trạm g2-station-4.
- Học sinh: vào bằng QR/mã, làm lần lượt bốn chặng, ngắt mạng rồi kết nối lại, xác nhận không mất tiến độ; thay mã và xác nhận mã cũ bị từ chối.
- Giáo viên: xem tiến độ, đóng nhiệm vụ, xuất phiếu/kế hoạch Word, nhập PDF minh họa; GV khác không xem lớp riêng.
- Admin: chọn năm học, lớp, xem thống kê, xuất minh chứng; đối chiếu số đếm thủ công, không đưa tên/mã/địa chỉ email học sinh vào tài liệu chia sẻ.
- Ghi kết quả theo từng bước đạt/không đạt, phiên bản, thiết bị, thời gian đo và ảnh đã ẩn thông tin. Số liệu mô phỏng không thay thế minh chứng SKKN thực nghiệm lớp học.

Chỉ cập nhật backend trước rồi frontend theo runbook khi tất cả cổng an toàn đạt và cô xác nhận rõ ràng.
