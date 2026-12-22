# Đợt 3 — Trợ lý Khám phá và năng lực giao tiếp (22/12/2026)

Kế thừa nhánh Đợt 2 `feature/dot2-kho-tri-thuc-20261222`, commit `b14b0a570ca912b10d740a8f47dbc8721dfef5ea`. Không hợp nhất, không triển khai Production trước khi giáo viên xem xét.

## Mục tiêu sư phạm và phạm vi kỹ thuật
- Hỏi đáp có căn cứ: nối 250 câu hỏi sẵn có trong Khám phá thêm (10/trạm, khớp câu hỏi của trạm hiện hành) với metadata nguồn. Không sửa nội dung câu hỏi, trả lời hoặc 121 điểm khám phá. Các câu trả lời chuyên môn đã rà soát trước đây và bộ câu hỏi lớp 1 tiếp tục được ưu tiên.
- Trợ lý tra cứu trực tiếp 20 thẻ nguồn đọc bổ sung ở Đợt 2. Hỗ trợ cách hỏi tên, giới thiệu, giải thích, ôn tập và hỏi tiếp; khi chưa đủ tài liệu, nói rõ giới hạn. Không tự suy luận địa chỉ hoặc gán ảnh cho đối tượng chưa có ảnh riêng.
- Luyện nói và viết theo 5 khối: tăng dần độ dài gợi ý từ 1–2 câu (lớp 1) đến 5–6 câu (lớp 5). Đây là khung hỗ trợ, không phải chuẩn đầu ra bắt buộc. Tập trung tên chủ đề, chi tiết có căn cứ, giải thích, cảm nhận và tự kiểm tra. Học sinh nói thành tiếng ngoài ứng dụng; chức năng không ghi âm, không nhận dạng giọng nói. Luyện viết cho phép viết nháp và tự đối chiếu chi tiết từ kho; không viết bài mẫu hoàn chỉnh, không chấm điểm tự động. Bộ hướng dẫn kể/viết lớp 1 đã có được giữ nguyên.
- Giáo viên: gợi ý câu hỏi mở 1–5 câu và hoạt động 3–20 phút đối với 20 thẻ đọc mới, có dữ kiện và nguồn đối chiếu. Không tự tạo phương án nhiễu chưa duyệt. Hỗ trợ khung luyện nói/viết để giáo viên điều chỉnh theo lớp.
- Admin: giữ chức năng thống kê và điều hướng có sẵn. Không tạo số liệu minh chứng, không mở rộng quyền.
- Không thêm lượt gọi AI cho học sinh; không thêm API, Firestore read/write, bộ đếm, lưu chat hay nháp học sinh. Giữ backend, tài khoản, tiến độ, lịch sử có sẵn và 3 vai trò.
- An toàn Chặng 2: bỏ đường tắt trả lời từ giao diện, tất cả truy vấn đi qua bảo vệ trẻ em và chặng thử thách; đổi chặng làm mới hội thoại, dừng đọc đáp án đang phát. Tin nhắn có thông tin riêng tư đã nhận diện được che và không đưa vào truy hồi. Không coi bộ lọc là phát hiện mọi dữ liệu riêng tư.

## Quy trình dạy minh họa (đề xuất, chưa thực nghiệm)
Ví dụ lớp 2, Hội An: xem bài học; hỏi Trợ lý về Hội An; đọc nguồn; chọn “Luyện nói” để chuẩn bị hai–ba câu bằng lời mình; “Luyện viết” để tự đối chiếu; giáo viên nhận xét dựa trên ý đúng, rõ ràng, diễn đạt của học sinh. Có thể dùng ảnh chụp giao diện và phiếu quan sát của giáo viên làm minh chứng sau khi thực tế triển khai. Không suy diễn hiệu quả từ kết quả CI.

## Kiểm thử và nghiệm thu
- `npm run test:assistant`: bổ sung kiểm thử 250 câu, 25 trạm, 20 thẻ đọc, 5 mức luyện nói/viết, chặn ở Chặng 2, không kế thừa chủ đề sai, bảo mật và giáo viên.
- Chromium: ở chế độ thử nghiệm, hỏi Suối Hoa, mở thẻ luyện viết, nhập nháp, tự đối chiếu, luyện nói; kiểm tra 4 kích thước thiết bị, tràn ngang và lỗi trình duyệt. Các kiểm thử Đợt 2 và hồi quy toàn app tiếp tục chạy.
- Kiểm thử không chứng minh học sinh tiến bộ; số liệu và minh chứng thật chỉ bổ sung khi có sự đồng ý và thực nghiệm. Hạn chế nguồn ảnh/mức độ xác minh chuyên môn của Đợt 2 vẫn giữ nguyên. Không xuất bản Production tự động.
