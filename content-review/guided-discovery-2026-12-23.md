# Bản thử nghiệm Khám phá thêm — 23/12/2026

Nền: commit Production 6caeab5eeb0b14e2f87521e5b422bc2263be77d9. Không phát hành Production, không sửa API, cấu hình Firebase/Firestore, tiến độ, quyền hoặc dữ liệu học sinh.

## Giao diện và học liệu

- Một nút bóng đèn vàng nhỏ cạnh tiêu đề điểm chạm, mở một hộp thoại lớn; mỗi lượt hiện một nội dung.
- Ảnh tỷ lệ nguyên bản, không tự chuyển, bấm để phóng ảnh; có chọn chủ đề, trước/tiếp, đóng, bàn phím và cuộn trên màn hình nhỏ. Không thêm thuyết minh tự động. Giữ thuyết minh bài chính.
- 25 trạm, 159 mục lời dẫn và câu hỏi gợi mở (bản biên soạn thử nghiệm; cần đối chiếu chuyên môn). 25 mục biển được đề xuất, không phải danh mục hành chính đầy đủ tất cả bãi biển. Nội dung quanh trạm, chỉ bổ sung — không tính điểm.
- 58 mục có hình (49 đường dẫn riêng, 42 ảnh đã có trong bản Production khớp Git blob và hồ sơ nguồn cũ, 7 tệp mới đã đối chiếu nguồn và quan sát ảnh). 101 mục chưa có ảnh đủ hồ sơ; không dùng ảnh thay thế hoặc AI tạo. 23/25 trạm có ít nhất 1 hình. 58 mục có liên kết tìm hiểu; các mục không có liên kết cần tiếp tục đối chiếu.
- Tệp mới: toàn cảnh Mỹ Khê, Cù Lao Chàm, voọc Sơn Trà, đèn lồng Hội An, cổng Phước Kiều, chân dung tư liệu Hoàng Diệu (không phải ảnh chụp hiện đại), Lăng Ngư Ông (không phải cảnh lễ hội). Tối ưu WebP, giữ khung ảnh. Nguồn, tác giả, giấy phép, thay đổi, checksum và mức rà soát ghi trong JSON cạnh từng mục; hiển thị tín dụng cùng ảnh.
- Hai trạm chưa có ảnh: Chiếu Cẩm Nê – Bàn Thạch và Địa đạo Kỳ Anh – Khu lưu niệm Mẹ Nhu. Chưa dùng ảnh người dệt chiếu Hội An không xác minh được làng và có lưu ý quyền nhân thân; chưa dùng ảnh tượng Mẹ Nhu khi chưa làm rõ quyền của tác phẩm, hồ sơ di trú giấy phép; chưa có ảnh Kỳ Anh với quyền tái sử dụng đủ rõ.
- Tất cả ảnh kế thừa mới được đối chiếu file và hồ sơ nguồn trước đây, không đồng nghĩa với tái thẩm định pháp lý từng ảnh. Xem JSON để phân biệt ảnh mới đối chiếu và ảnh kế thừa. Cần thẩm định tiếp giấy phép gốc, quyền tác phẩm/nhân thân nếu có, nội dung địa danh và trích dẫn trước phát hành.
- Tệp `guide-drafts.tsv` có nội dung biên soạn và `guided-discovery-inventory.json` có kiểm kê theo trạm. Tệp `guidedDiscoveryData.json` là dữ liệu chạy thực tế.

## Kiểm thử
- Ba kiểm thử Node về 25 mã trạm, tính đầy đủ, SHA-256 ảnh, dữ liệu nguồn và tích hợp đã chạy đạt với ảnh của bản nền đối chiếu Git blob.
- Không thể chạy Chromium cục bộ: môi trường thiếu binary. Workflow mới thực hiện lint/build/kiểm tra trình duyệt trên nhánh thử nghiệm, không triển khai website; cần nghiệm thu trên trình duyệt máy chiếu/điện thoại thật và xác nhận ghi nhận đủ nguồn trước công bố.
