# Đợt 6 – Quản lý, báo cáo và minh chứng sử dụng

Nhánh thử nghiệm kế thừa Đợt 5; không phát hành website chính, không chạy migration, không nạp số liệu minh họa vào cơ sở dữ liệu. Phần quản trị mới truy cập qua Tổng quan → Báo cáo nhà trường hoặc Báo cáo → Báo cáo nhà trường.

## Ý nghĩa dữ liệu
- Phạm vi toàn hệ thống theo năm học được chọn, sau đó lọc khối và giáo viên ở trình duyệt. Chưa có mã trường đã xác minh; trường trong bản khai giáo viên không đủ để chứng minh triển khai ở trường đó.
- Danh sách học sinh đếm theo vị trí danh sách, không khẳng định là số cá nhân duy nhất toàn hệ thống. Nhật ký ghi nhận bởi giáo viên, không xác nhận độc lập. Kế hoạch đếm lượt nộp quản trị, không phải số giáo án duy nhất, không bao gồm bản nháp.
- Tiến độ từng lớp sử dụng mã giáo viên cấp/tiếp nhận và hồ sơ đồng bộ chính tắc; loại liên kết sai lớp/khối và trùng ID hồ sơ. Nhiệm vụ mở/đóng chỉ là trạng thái giao việc; tiến độ tích lũy không chứng minh hoàn thành nhiệm vụ cụ thể hoặc kết quả trước/sau.
- Excel và Word chứa số liệu tổng hợp theo bộ lọc, ẩn tên/mã học sinh, tên/ID giáo viên và lớp; có thời điểm chụp dữ liệu, phạm vi, giới hạn và trường xác nhận còn trống. Không tự tạo minh chứng hoặc số liệu khảo sát.
- Khi báo cáo không đầy đủ hoặc Firestore lỗi/hạn mức, không xuất báo cáo một phần. Hồ sơ không khớp cấu trúc được loại và hiển thị số lượng cần rà soát.

## Giới hạn và an toàn
Hai API GET, yêu cầu admin hiện tại, không có thao tác ghi báo cáo. Đọc tối đa 300 lớp, 500 tài khoản, 1.000 nhật ký, 500 đề xuất mỗi lần báo cáo tổng hợp (không có thêm truy vấn theo bộ lọc). Một lớp tối đa 100 vị trí, 200 lượt get liên kết/tiến độ và 30 nhiệm vụ; xử lý từng lô 5. Lượt đọc xác thực và trang rỗng có thể phát sinh thêm. Dừng khi thấy continuation token ở ngưỡng; báo lỗi thay vì trả số thiếu. Hai API không cache ở trình duyệt/mạng, không polling. Các giới hạn không phải cam kết chi phí bằng 0; nếu dữ liệu tăng, cần kế hoạch index/phân vùng theo năm trước khi tăng giới hạn.

## Điều kiện nghiệm thu
Chạy workflow Dot 6 trên nhánh riêng: TypeScript, bài kiểm thử backend giả lập, export Excel/Word, build, browser kiểm thử dữ liệu giả lập với desktop/iPhone/Android/tablet, hồi quy Đợt 2–5. Không sử dụng dữ liệu thật trong CI. Cần tiếp tục kiểm tra quota Firebase và backend/Cloudflare thực tế trong môi trường thử nghiệm được cấp phép; số liệu lớp 2/24, khảo sát trước/sau, xác nhận trường và ảnh thực tế do tác giả cung cấp.
