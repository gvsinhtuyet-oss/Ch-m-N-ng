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

## Bổ sung đợt 3 — ảnh rõ và khai thác tiết dạy

Các số liệu ở phần trên là mốc lần đầu. Số liệu mới nhất: 25 trạm, 159 mục; 67 mục có ảnh với hồ sơ quyền sử dụng (23 trạm), 44 mục tham chiếu ảnh đã có trong ứng dụng nhưng chưa xác nhận quyền tái sử dụng, 111 mục có ảnh trong bản nghiệm thu nội bộ (25/25 trạm), 48 mục còn thiếu cả ảnh tham chiếu. 10 ảnh mới/thay bản rõ hơn lấy từ Wikimedia Commons, đối chiếu trực quan với ảnh gốc và hồ sơ ghi công. Không làm ảnh giả hay gán ảnh từ địa danh khác cho địa danh thật. Kéo co minh họa trò chơi chung, có ghi rõ không chụp tại Đà Nẵng; kênh Thoại Hà là tư liệu An Giang liên hệ nhân vật lịch sử. Chỉ có 8/10 ảnh làm tăng số mục có ảnh; 2 ảnh thay bản cũ.

- Cấu hình mặc định không hiện các ảnh đang rà soát quyền. Để nghiệm thu nội bộ: đặt `VITE_GUIDED_REVIEW_IMAGES=1` khi build thử hoặc `GUIDED_REVIEW_IMAGES=1` khi chạy QA trình duyệt. Không bật cờ này trong phát hành. Chỉ tham chiếu lại tệp cũ đã có trên nhánh (đối chiếu Git blob), không sao chép 44 ảnh tư liệu sang bộ ảnh mới.
- Lời dẫn và câu hỏi gợi mở trọng tâm cho từng trạm, xem `guided-teaching-guide-2026-12-23.md` (25 nội dung gợi ý), số liệu và nguồn mới chi tiết trong `guided-discovery-phase3-2026-12-23.json`.
- Dữ liệu chạy thực tế `guidedDiscoveryData.json` đã được chỉnh tay sau bước sinh bản đầu; không chạy lại script sinh bản cũ rồi ghi đè.
- Không thay đổi Firebase, API, kết quả học tập, hộ chiếu hoặc phần chính của tiết học. Bản thử nghiệm không đồng nghĩa phát hành chính thức.

### Chốt nội dung ưu tiên

Bổ sung 2 ảnh gốc nữa: biển Xuân Thiều (tư liệu 2006, không đại diện hiện trạng) và bản rõ hơn của cầu/sông Cổ Cò. Tổng mới nhất: 12 ảnh mới hoặc nâng chất lượng; 68 mục có hồ sơ sử dụng, 44 mục tư liệu chỉ nghiệm thu, 112 mục có ảnh trong bản nội bộ, 47 còn thiếu. Mỗi trạm có một mục mở rộng ưu tiên đề xuất, ưu tiên ảnh đủ quyền hiển thị theo cấu hình, không bắt học sinh đọc tất cả. Mở ngay nội dung gợi ý phù hợp nếu có ảnh; nếu chưa thì dùng nội dung có ảnh được phép khác.

## Bổ sung ảnh bắt buộc (lần 4, 23/12/2026)
- 159/159 nội dung, 25/25 trạm có ảnh cục bộ ở cả hai chế độ; 82 mục có ảnh được duyệt hồ sơ, 77 mục dùng ảnh liên hệ có giấy phép mở nếu không có ảnh chính đã duyệt. Chế độ nội bộ ưu tiên 41 ảnh tư liệu cũ chưa xác nhận quyền sử dụng, 36 mục còn lại dùng ảnh liên hệ.
- Bổ sung 34 ảnh thật từ Wikimedia Commons, tối ưu WebP, giữ tỷ lệ, cạnh dài tối đa 1600px. Hồ sơ từng ảnh và từng mục: guided-discovery-phase4-2026-12-23.json.
- Ảnh liên hệ không được trình bày như ảnh riêng của địa danh trong tiêu đề; các mục lịch sử và bãi nhỏ cần tiếp tục thay ảnh chính xác. Chưa đủ cơ sở tuyên bố 100% ảnh riêng đúng địa danh.
- Không ghi dữ liệu học sinh/Firestore, không thay đổi luồng nhiệm vụ, không phát hành chính thức. Các ảnh nguồn đang dùng chỉ có trong cấu hình thử nghiệm hoặc được cấp phép tái sử dụng; không đưa ảnh mới chưa xác minh vào GitHub.
