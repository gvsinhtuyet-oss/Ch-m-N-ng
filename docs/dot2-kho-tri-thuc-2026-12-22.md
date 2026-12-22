# Đợt 2 – Rà soát và hoàn thiện kho tri thức khám phá (22/12/2026)

Nhánh thử nghiệm dựa trên commit Production `4e082f560cab2389d4b453c6548d10889f16efbc`, không hợp nhất hoặc xuất bản Production tự động.

## Phạm vi
- Không thay đổi mã trạm, 121 điểm, 4 chặng, 250 câu hỏi/đáp án đã có, luật trò chơi, tài khoản, tiến độ, backend hoặc Firestore.
- 250 thẻ hỏi đáp (10/trạm) giữ nguyên; liên kết web trong phần nguồn trở thành liên kết có thể mở chủ động. Mã dòng giữ nguyên theo bản tổng hợp GDĐP 5 khối, không đổi thành số trang giả định.
- 140 đối tượng: 77 có ảnh nội bộ (70 file), 18 có ảnh trực tuyến, 25 có liên kết tư liệu từ trước, 20 bổ sung diễn giải ngắn và nguồn đọc. Không biến liên kết đọc thành xác nhận ảnh riêng.
- 20 thẻ mới dẫn đến 13 trang/tài liệu nguồn đã đối chiếu văn bản ngày 22/12/2026. Phần diễn giải là lời biên soạn ngắn, không chép nguyên văn; lời khuyên học tập/an toàn không phải trích dẫn.
- Ghi nguồn cho 77 mục ảnh nội bộ: 40 mục tương ứng 37 file có hồ sơ nguồn từ manifest cũ, 37 mục còn lại giữ chú thích nguồn GDĐP từ bản cập nhật #209. Không suy ra giấy phép mở cho ảnh nhà xuất bản hoặc ảnh từ giáo trình.
- Khi chạm tên có thẻ mới, học sinh có thể nghe phần giải thích hoặc mở nguồn với giáo viên/cha mẹ. Nguồn kiến thức tách khỏi ghi công ảnh. Không phát sinh tải mạng đến nguồn mới trước khi người dùng bấm link; không đọc/ghi cơ sở dữ liệu.

## Bảng đối chiếu thẻ mới
| Đối tượng | Tài liệu đọc |
|---|---|
| Suối Hoa | [Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa](https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050) |
| Suối Khe Me | [Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn](https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html) |
| Khe Hội Yên | [Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên](https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918) |
| Thác Hạ | [Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa](https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050) |
| Thác Rù Rì | [Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa](https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050) |
| Thác Gieo | [Báo Đà Nẵng – Lạ lẫm hố Giang Thơm, suối Nà Nghệ](https://baodanang.vn/la-lam-ho-giang-thom-suoi-na-nghe-3305710.html) |
| Thác Khe Mun | [Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên](https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918) |
| Thác Xà Nây | [Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên](https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918) |
| Thác Rơ-cung | [Cổng thông tin xã Hùng Sơn – Say đắm Tây Giang](https://hungson.danang.gov.vn/du-lich/say-dam-tay-giang-311567) |
| Thác Ba Đờ Phò | [Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn](https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html) |
| Thác Làng Vân | [Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn](https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html) |
| Hà My | [Cổng thông tin du lịch Đà Nẵng – Những điểm đến không nên bỏ lỡ quanh phố cổ Hội An](https://danangfantasticity.com/kham-pha/nhung-diem-den-khong-nen-bo-lo-quanh-pho-co-hoi-an) |
| Mỹ An | [Cổng thông tin du lịch Đà Nẵng – Những bãi biển đẹp khiến bạn phải lòng Đà Nẵng](https://danangfantasticity.com/kham-pha/top-bai-bien-dep-tai-da-nang) |
| Sông Túy Loan | [Báo Đà Nẵng – Nếp làng trong diện mạo mới](https://baodanang.vn/nep-lang-trong-dien-mao-moi-3299585.html) |
| Sông Vàng | [Chuyên trang Công an Đà Nẵng – Bình yên đôi bờ Sông Vàng](https://cadn.com.vn/binh-yen-doi-bo-song-vang-post317397.html) |
| Cầu Nguyễn Văn Trỗi | [Cổng thông tin du lịch Đà Nẵng – Cầu Nguyễn Văn Trỗi](https://danangfantasticity.com/en/cay-cau-da-nang/cau-nguyen-van-troi) |
| Linh Nham | [Cổng thông tin du lịch Đà Nẵng – Bia Ma nhai tại Danh thắng Ngũ Hành Sơn](https://danangfantasticity.com/bia-ma-nhai-tai-danh-thang-ngu-hanh-son) |
| Vân Thông | [Cổng thông tin du lịch Đà Nẵng – Bia Ma nhai tại Danh thắng Ngũ Hành Sơn](https://danangfantasticity.com/bia-ma-nhai-tai-danh-thang-ngu-hanh-son) |
| Hà Bình | [Báo Thời Đại – Làng thúng chai ven biển ở Quảng Nam với ngón nghề kỳ công](https://thoidai.com.vn/lang-thung-chai-ven-bien-o-quang-nam-voi-ngon-nghe-ky-cong-92393.html) |
| Tu Mơ Rông | [Báo Điện tử Chính phủ – Mở rộng khu vực địa lý cho sâm củ Ngọc Linh](https://baochinhphu.vn/mo-rong-khu-vuc-dia-ly-cho-sam-cu-ngoc-linh-102242808.htm) |

## Ghi chú kiểm chứng và giới hạn
- Chú thích Thúng chai Thọ Quang: hồ sơ nguồn ảnh là bài về nghề đan thúng ở Trà Bồng, do đó ảnh được ghi là ảnh tham khảo, không chứng minh địa điểm Thọ Quang. Chú thích địa đạo Kỳ Anh dùng mô tả lối ra từ hồ sơ gốc, không dựa vào tên file.
- Ảnh Mỹ Sơn: hồ sơ hiện có ghi đối tượng Mỹ Sơn nhưng URL dẫn bài về ma nhai Ngũ Hành Sơn. Gắn cờ cần đối chiếu lại ảnh gốc, không hiển thị URL này như nguồn ảnh đã xác minh. Không xóa/đổi ảnh đã có.
- Các tài liệu địa phương có thể dùng địa danh hành chính tại thời điểm xuất bản. Tu Mơ Rông là liên hệ vùng trồng sâm ngoài Đà Nẵng; ghi rõ không thuộc thành phố. Không suy diễn địa chỉ chính xác từ bài báo.
- Chưa có ảnh riêng đủ căn cứ cho 20 mục bổ sung. Không tạo ảnh giả hoặc lấy ảnh không rõ quyền sử dụng. Các ảnh cũ có hồ sơ ghi bản quyền nhà xuất bản nhưng chưa có giấy phép mở vẫn cần người phụ trách xác nhận quyền sử dụng khi công bố/thuyết minh. Không coi nội dung nguồn ảnh cũ là được xác minh độc lập chỉ vì đã hiển thị ghi công.
- Không xác nhận toàn bộ 250 câu về tính chính xác chuyên môn nếu chưa có bản gốc 5 tài liệu và hồ sơ phê duyệt; kiểm thử ở đợt này bao gồm tính toàn vẹn, nguồn tham chiếu và luồng hiển thị. Không đưa số liệu khảo sát hay kết quả thực nghiệm vào hồ sơ SKKN.

## Kiểm thử
`node --import tsx --test discovery-test.tsx quick-names-test.tsx` kiểm tra 25 trạm, 250 thẻ, 140 tên, 20 thẻ đọc, nguồn ảnh, liên kết và hồi quy.
`stage2-browser-qa.mjs` gọi `discovery-browser-qa.mjs` trên Chromium ở 320, 390, 412, 810, 1366, 1920 px; thêm kiểm tra mở thẻ Suối Hoa, mở chi tiết nguồn, không tràn ngang và không lỗi console. Không cần tài khoản hoặc dữ liệu học sinh.
Kết quả CI của PR phải được đọc trước khi xem xét hợp nhất. Tài liệu này mô tả phạm vi và kế hoạch kiểm thử, không khẳng định CI đã đạt.
