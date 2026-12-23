# Rà soát kho Góc ảnh – 23/12/2026

Phạm vi: 25 trạm, 140 tên trong Kho Khám phá thêm (không đồng nhất với 121 điểm bài học chính). Chỉ cập nhật nhánh thử nghiệm. Không triển khai, không sửa dữ liệu học sinh, Firebase, điểm, câu hỏi hoặc tiến độ.

## Kiểm kê trước khi sửa

- 77 tên có ảnh cục bộ, 70 tệp khác nhau; 77/77 mở được.
- 18 tên dùng ảnh trực tuyến (chưa kiểm tra hết đường dẫn trực tiếp); 25 tên chỉ dẫn tới tài liệu; 20 tên chỉ có nội dung đọc. 45 tên chưa có ảnh trong app.
- 14 tên có hồ sơ giấy phép mở; 56 tên có ảnh cạnh dài dưới 1280 px. Ảnh tư liệu cũ không mặc nhiên là ảnh phù hợp hay được phép phát hành.
- Ảnh ghi là Thúng chai Thọ Quang mang chú thích Trà Bồng; chuyển sang ảnh bối cảnh đúng vùng biển Thọ Quang, không giới thiệu là công đoạn đan. Giữ các tệp cũ và hồ sơ để truy vết.

## Cập nhật

- Tải, mở và đối chiếu nội dung 4 ảnh JPEG thật cạnh dài 1280 px (giữ nguyên tệp): Huyền Không, Âm Phủ (chỉ một pho tượng trong hang), Mỹ Sơn, Chùa Cầu sau tu bổ. Tác giả, ngày chụp, trang nguồn và giấy phép ở galleryKnowledge.ts. Gắn cho 3 điểm tương ứng trong chế độ giáo viên mà không sửa ảnh bài học gốc.
- Tái sử dụng 5 ảnh có hồ sơ giấy phép đã lưu: Thọ Quang (bối cảnh), Nam Ô (bối cảnh), Lụa Mã Châu (sản phẩm), Hải Vân Quan, Cơ Tu (trang phục bên phải ảnh bảo tàng).
- Sau sửa: 78 tên có ảnh cục bộ, 17 trực tuyến, 45 chưa có ảnh trong app; 23 tên có hồ sơ giấy phép mở cục bộ. 55 ảnh cục bộ còn cần rà soát quyền, nguồn hoặc độ phù hợp. Không dùng ảnh thay thế không liên quan.
- Giao diện khung ảnh cố định, không cắt hình, phóng lớn chủ động, cột kiến thức, chọn ảnh theo nhóm, chuyển trước/sau, không tự chạy và không tự cuộn khi chuyển ảnh. Màn nhỏ tự cuộn trong hộp thoại. Lỗi tải hiển thị thông báo và nút thử lại.
- Ảnh chưa có/nguồn chưa xác minh phải tiếp tục đối chiếu từng địa danh trước phát hành chính thức; không tuyên bố đã hoàn thành toàn bộ kho ảnh.

## Xác minh

15/15 kiểm tra mô-đun dạy học chạy cục bộ với mã TypeScript. Tệp mới đã xác nhận ảnh mở được, kiểm tra SHA Git. Bộ kiểm thử trình duyệt thử nghiệm được bổ sung vào workflow không phát hành; kết quả riêng xem GitHub Actions.

## Đợt bổ sung tiếp theo cùng ngày

Đã kiểm tra 17 URL trực tuyến còn lại: tải được 11, 6 không tải được trong môi trường thử nghiệm (không kết luận lỗi vĩnh viễn). Đối chiếu nội dung ảnh thực tế và tác giả, giấy phép, chú thích Wikimedia cho 11 ảnh. Chuyển sang WebP tối đa 1440 px, không cắt ghép hoặc thêm chi tiết: Tam Thanh, cầu Trần Thị Lý, bánh tét (minh họa món ăn), An Bàng, bài chòi, thác Tiên, thác Trứng Rồng, Non Nước, đèo Hải Vân, sông Hàn, sông Cổ Cò (ảnh cầu). Ảnh cũ dưới 1280 px được giữ đúng độ phân giải, không phóng giả.

**Tổng mới: 89 tên có ảnh cục bộ (34 tên có hồ sơ giấy phép mở), 6 URL trực tuyến chưa tải thành công, 45 tên chưa có ảnh trong app.** 55 tên có ảnh cục bộ vẫn cần kiểm tra nguồn/quyền sử dụng. Danh sách 6 URL cần bổ sung nguồn: Cầu Rồng, Chợ Hàn, Suối khoáng nóng Núi Thần Tài, Cửa Đại, Chợ Cồn, Bảo tàng Đà Nẵng.

## Kết thúc rà soát các URL ảnh cũ

5 ảnh còn lại đã tải được bằng bản kích thước phù hợp từ Wikimedia (Cầu Rồng, Chợ Hàn, Núi Thần Tài, Cửa Đại, Chợ Cồn); đã mở trực tiếp và đối chiếu tác giả, giấy phép. Ảnh Bảo tàng Đà Nẵng chính là tệp museum-old.webp có hồ sơ grade45Media, ghi rõ địa điểm cũ năm 2018. Không tự động tải ảnh từ máy chủ ngoài trong Kho Khám phá thêm nữa.

**Tổng cuối: 95/140 tên có ảnh cục bộ; 0 URL ảnh trực tuyến; 45 tên còn thiếu ảnh riêng. Trong 95 tên có ảnh, 40 tên có hồ sơ giấy phép mở; 55 tên còn cần kiểm tra quyền/độ phù hợp.** Thêm 20 tệp ảnh mới đã kiểm tra + 6 ánh xạ tệp có sẵn. Không có nghĩa 140 ảnh đã đầy đủ hoặc 55 ảnh tư liệu đã được xác minh độc lập.
