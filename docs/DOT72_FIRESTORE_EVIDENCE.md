# Đợt 7.2 – Tối ưu đọc Firestore và bằng chứng kỹ thuật SKKN

Ngày: 22/12/2026. Kế thừa Đợt 7 tại d195c9f7988f97d7e812d7705742026aea3c261d. Nhánh thử nghiệm riêng; chưa triển khai website chính thức.

## Vấn đề
- Ảnh Google Cloud/Firebase của chủ dự án: project boreal-doodad-j6shk, hạn mức miễn phí 50.000 đơn vị đọc/ngày; đã có lỗi RESOURCE_EXHAUSTED/503 trước đó. Ảnh Usage 7 ngày cho thấy khoảng 146.000 lượt đọc, 144 lượt ghi, có đỉnh lớn ngày 21/12. Không xác nhận mức sử dụng hiện tại hoặc số tiền phát sinh từ ảnh này.
- Các yêu cầu cùng lúc cho một tài liệu hoặc một trang danh sách có thể tạo nhiều lượt đọc REST trùng nhau.
- Không thay đổi schema, database, quyền, billing, dữ liệu, giao diện hoặc chính sách xác thực.

## Thay đổi
- Gộp yêu cầu GET đang diễn ra theo cặp route/query tại từng instance của Firestore store. Không giữ kết quả sau khi yêu cầu hoàn tất, không cache TTL, không chia sẻ giữa database. Mỗi bên nhận dữ liệu đã parse riêng.
- Khi phát sinh POST/PATCH/DELETE, ngắt việc gộp các lượt đọc cũ; khi ghi đang diễn ra thì đọc độc lập. Không gộp ghi/xóa. Kiểm tra cooldown quota trước khi gộp, không retry RESOURCE_EXHAUSTED; lỗi được trả về đúng hợp đồng.
- Giới hạn map 256 khóa; vượt giới hạn thì đọc độc lập, không từ chối yêu cầu. Đây không phải giải pháp tổng thể cho hạn mức toàn dự án, và không giảm các lượt đọc khác nhau hoặc tuần tự.

## Kết quả xác minh tại máy thử
- Node v24.24.0, `node --test auth-storage-test.mjs`: trước sửa 9/9, sau sửa 14/14.
- 10 GET giống hệt nhau đồng thời tạo 1 lượt gọi REST giả lập, giảm 9/10 trong kịch bản này; GET tiếp theo vẫn mới.
- Phân biệt tài liệu, trang, database; kiểm tra hàng rào ghi, phục hồi lỗi, cooldown quota và quyền truy cập. Không gọi Firebase thật.
- CI toàn bộ: xem workflow Đợt 7.2 chạy với cấu hình thử nghiệm, không deploy và không gọi preflight production. Không coi CI chưa chạy/đỏ là đạt.
- Các số liệu kỹ thuật trên là thử nghiệm mô phỏng, không phải số liệu triển khai lớp học và không chứng minh giảm 90% tổng mức dùng Firestore.

## Các cổng còn mở trước công bố
1. Kiểm tra CI tích hợp tại đúng commit mới; lưu link kết quả và ảnh kiểm thử.
2. Xác minh đúng database hiện hành, hạn mức còn lại, bản sao lưu và khả năng khôi phục; không tự nâng cấp hay xuất backup có phí.
3. Kiểm thử backend riêng với tài khoản giả lập, thiết bị thật và luồng 3 vai trò; không ghi dữ liệu HS thật.
4. Chủ dự án duyệt bằng văn bản; đối chiếu cấu hình Cloudflare, revision backend và phương án hoàn tác trước khi cập nhật.
5. Lập minh chứng SKKN: lưu phiên bản, ảnh minh họa; thu thập phiếu khảo sát trước/sau, sản phẩm học tập, thời gian thực hiện và kết quả thật theo quy trình của trường, ẩn danh học sinh. Không tự tạo số liệu hiệu quả giáo dục.

Tham chiếu: [Runbook Đợt 7](DOT7_RELEASE_RUNBOOK.md), [PR Đợt 7](https://github.com/gvsinhtuyet-oss/Ch-m-N-ng/pull/215).
