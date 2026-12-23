// Đợt 2 (22/12/2026): tư liệu bổ sung, không thay đổi nội dung bài học, điểm số hoặc dữ liệu chơi.
// Các đoạn diễn giải ngắn được biên soạn từ bài nguồn; đây là nguồn đọc, KHÔNG phải xác nhận ảnh riêng.
export type GalleryReference = readonly [summary:string, sourceTitle:string, sourceUrl:string];
export const galleryReferences: Record<string, GalleryReference> = {
  "Suối Hoa": [
    "Dòng suối đầu nguồn ở vùng Hòa Vang, có ghềnh thác và cây rừng.",
    "Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa",
    "https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050"
  ],
  "Suối Khe Me": [
    "Suối Khe Me là một trong những dòng suối được nhắc đến khi tìm hiểu thiên nhiên miền núi Đà Nẵng. Em chỉ nên quan sát cùng người lớn ở nơi an toàn.",
    "Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn",
    "https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html"
  ],
  "Khe Hội Yên": [
    "Khe Hội Yên là một địa điểm sinh thái tự nhiên được giới thiệu trong vùng Hòa Vang.",
    "Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên",
    "https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918"
  ],
  "Thác Hạ": [
    "Thác Hạ nằm trong khu sinh thái Suối Hoa. Em có thể nghe tên và liên hệ với bài học về dòng nước đổ từ cao xuống thấp.",
    "Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa",
    "https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050"
  ],
  "Thác Rù Rì": [
    "Thác Rù Rì cũng là một thác được giới thiệu ở khu Suối Hoa.",
    "Cổng thông tin xã Hòa Vang – Khu sinh thái Suối Hoa",
    "https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050"
  ],
  "Thác Gieo": [
    "Nước từ vùng núi Hàng Mồ đổ xuống tạo thành thác Gieo và chảy về suối Nà Nghệ.",
    "Báo Đà Nẵng – Lạ lẫm hố Giang Thơm, suối Nà Nghệ",
    "https://baodanang.vn/la-lam-ho-giang-thom-suoi-na-nghe-3305710.html"
  ],
  "Thác Khe Mun": [
    "Thác Khe Mun là một trong những cảnh quan tự nhiên được giới thiệu ở vùng Hòa Vang.",
    "Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên",
    "https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918"
  ],
  "Thác Xà Nây": [
    "Thác Xà Nây là một địa điểm thiên nhiên khác ở vùng Hòa Vang được ghi trong bài giới thiệu của địa phương.",
    "Cổng thông tin xã Hòa Vang – Điểm hẹn ngày nắng lên",
    "https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918"
  ],
  "Thác Rơ-cung": [
    "Thác Rơ-cung là thắng cảnh ở vùng Tây Giang, giữa thiên nhiên miền núi.",
    "Cổng thông tin xã Hùng Sơn – Say đắm Tây Giang",
    "https://hungson.danang.gov.vn/du-lich/say-dam-tay-giang-311567"
  ],
  "Thác Ba Đờ Phò": [
    "Bài viết về thiên nhiên Đà Nẵng nhắc đến thác Ba Đờ Phò ở vùng Hòa Bắc. Em không tự ý đến gần thác.",
    "Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn",
    "https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html"
  ],
  "Thác Làng Vân": [
    "Thác Làng Vân là một trong những thác được nhắc đến trong bài giới thiệu thiên nhiên Đà Nẵng. Em tìm hiểu qua tư liệu và không tự đi vào nơi hoang vắng.",
    "Báo Đà Nẵng – Trekking mùa mưa: khi đam mê vượt qua giới hạn an toàn",
    "https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html"
  ],
  "Hà My": [
    "Bãi biển Hà My nằm về phía bắc phố cổ Hội An. Nơi đây còn gắn với sinh hoạt của người dân làng chài.",
    "Cổng thông tin du lịch Đà Nẵng – Những điểm đến không nên bỏ lỡ quanh phố cổ Hội An",
    "https://danangfantasticity.com/kham-pha/nhung-diem-den-khong-nen-bo-lo-quanh-pho-co-hoi-an"
  ],
  "Mỹ An": [
    "Khu vực biển Mỹ An – An Thượng nằm về phía nam bãi biển Mỹ Khê, dọc theo bờ biển thành phố.",
    "Cổng thông tin du lịch Đà Nẵng – Những bãi biển đẹp khiến bạn phải lòng Đà Nẵng",
    "https://danangfantasticity.com/kham-pha/top-bai-bien-dep-tai-da-nang"
  ],
  "Sông Túy Loan": [
    "Ven sông Túy Loan có những làng quê như Thái Lai, nơi người dân gìn giữ nếp nhà và văn hóa truyền thống.",
    "Báo Đà Nẵng – Nếp làng trong diện mạo mới",
    "https://baodanang.vn/nep-lang-trong-dien-mao-moi-3299585.html"
  ],
  "Sông Vàng": [
    "Sông Vàng là một nhánh của sông Kôn, thuộc hệ thống sông Vu Gia. Tên Sông Vàng còn được dùng để đặt tên cho một xã.",
    "Chuyên trang Công an Đà Nẵng – Bình yên đôi bờ Sông Vàng",
    "https://cadn.com.vn/binh-yen-doi-bo-song-vang-post317397.html"
  ],
  "Cầu Nguyễn Văn Trỗi": [
    "Cây cầu có kết cấu giàn thép, hoàn thành năm 1965. Đây là một công trình gắn với lịch sử phát triển đô thị Đà Nẵng.",
    "Cổng thông tin du lịch Đà Nẵng – Cầu Nguyễn Văn Trỗi",
    "https://danangfantasticity.com/en/cay-cau-da-nang/cau-nguyen-van-troi"
  ],
  "Linh Nham": [
    "Động Linh Nham thuộc danh thắng Ngũ Hành Sơn và còn lưu giữ những văn bản khắc trên đá gọi là ma nhai.",
    "Cổng thông tin du lịch Đà Nẵng – Bia Ma nhai tại Danh thắng Ngũ Hành Sơn",
    "https://danangfantasticity.com/bia-ma-nhai-tai-danh-thang-ngu-hanh-son"
  ],
  "Vân Thông": [
    "Động Vân Thông là một hang động của Ngũ Hành Sơn có di sản ma nhai. Em hãy nhớ không viết hoặc khắc tên mình lên đá.",
    "Cổng thông tin du lịch Đà Nẵng – Bia Ma nhai tại Danh thắng Ngũ Hành Sơn",
    "https://danangfantasticity.com/bia-ma-nhai-tai-danh-thang-ngu-hanh-son"
  ],
  "Hà Bình": [
    "Làng Hà Bình có truyền thống đan thuyền thúng, một đồ dùng gắn với nghề đi biển.",
    "Báo Thời Đại – Làng thúng chai ven biển ở Quảng Nam với ngón nghề kỳ công",
    "https://thoidai.com.vn/lang-thung-chai-ven-bien-o-quang-nam-voi-ngon-nghe-ky-cong-92393.html"
  ],
  "Tu Mơ Rông": [
    "Tu Mơ Rông là vùng trồng sâm Ngọc Linh ở phía Kon Tum trước đây, dùng để liên hệ mở rộng với vùng sâm Đà Nẵng; không phải địa danh thuộc thành phố Đà Nẵng.",
    "Báo Điện tử Chính phủ – Mở rộng khu vực địa lý cho sâm củ Ngọc Linh",
    "https://baochinhphu.vn/mo-rong-khu-vuc-dia-ly-cho-sam-cu-ngoc-linh-102242808.htm"
  ]
};

export type GalleryPhotoCredit = {caption:string;author?:string;sourceUrl?:string;license?:string;licenseUrl?:string;credit?:string;changes?:string;manifest:string;reviewNeeded?:boolean};
// Chép siêu dữ liệu từ hồ sơ ảnh và các manifest học liệu đang có tại commit 4e082f5.
// Khóa là đường dẫn asset, vì các tên khác nhau có thể dùng chung ảnh. Không suy ra giấy phép từ tên file.
export const galleryPhotoCredits: Record<string, GalleryPhotoCredit> = {
  "/images/real-photos/suoi-tien-official-1.webp": {
    "caption": "Suối Tiên, Quế Sơn: cảnh dòng suối giữa rừng",
    "author": "Trung tâm Thông tin du lịch – Cục Du lịch Quốc gia Việt Nam",
    "sourceUrl": "https://vietnamtourism.vn/index.php/tourism/items/1056/5",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  },
  "/learning/grade45/photos/bana.webp": {
    "caption": "Bà Nà Hills trong ảnh năm 2019; phân biệt công trình du lịch với cảnh tự nhiên, không dùng xác định thời tiết hiện tại.",
    "author": "Suicasmo",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ba_Na_Hills_20190920.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Giảm kích thước, xoay theo EXIF và nén WebP; không tạo thêm hoặc xóa chi tiết trong ảnh.",
    "manifest": "src/data/grade45Media.ts"
  },
  "/learning/grade1/media/dien-hai-gate.webp": {
    "caption": "Cửa Đông Thành Điện Hải theo chú thích nguồn ảnh, năm 2024.",
    "author": "Botminh24",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Dien_Hai_Citadel_East_Gate.jpg",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Xoay theo EXIF, giảm kích thước và nén WebP; không tạo thêm hoặc xóa chi tiết.",
    "manifest": "src/data/grade1Media.ts"
  },
  "/learning/grade1/media/mi-quang.webp": {
    "caption": "Mì Quảng chụp tại Đà Nẵng năm 2015; một cách trình bày tham khảo, không xác nhận đủ mọi nguyên liệu trong bài.",
    "author": "Christopher Crouzet",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:M%C3%AC_Qu%E1%BA%A3ng%2C_Da_Nang%2C_Vietnam.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Xoay theo EXIF, giảm kích thước và nén WebP; không tạo thêm hoặc xóa chi tiết.",
    "manifest": "src/data/grade1Media.ts"
  },
  "/learning/grade3/photos/my-khe.webp": {
    "caption": "Bãi biển Mỹ Khê, Đà Nẵng, chụp tháng 5/2009. Ảnh tư liệu cảnh biển; không dùng để kết luận điều kiện tắm biển hoặc hiện trạng công trình hôm nay.",
    "author": "Dragfyre",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:My_Khe_Beach_Da_Nang.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/learning/grade3/photos/ban-than.webp": {
    "caption": "Ghềnh đá Bàn Than, Tam Hải; tên Quảng Nam trong hồ sơ ảnh là địa danh tại thời điểm chụp.",
    "author": "Giám Định",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ban_Than_cliff%2C_Nui_Thanh%2C_Quang_Nam%2C_Viet_Nam.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/learning/grade1/media/han-river-bridge.webp": {
    "caption": "Cầu Sông Hàn, Đà Nẵng, ảnh năm 2018; cảnh tham khảo để em liên hệ nơi mình sống.",
    "author": "Christophe95",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Han_River_Bridge.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Xoay theo EXIF, giảm kích thước và nén WebP; không tạo thêm hoặc xóa chi tiết.",
    "manifest": "src/data/grade1Media.ts"
  },
  "/learning/grade5/photos/thu-bon-2018.webp": {
    "caption": "Sông Thu Bồn và các giàn lưới nhìn từ một cây cầu ở vùng Duy Xuyên, ảnh năm 2018. Tên huyện/tỉnh trong hồ sơ gốc thuộc thời điểm chụp; không dùng ảnh xác định độ sâu, chất lượng nước hay an toàn bơi.",
    "author": "Christophe95",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Thu_Bon_River_in_the_Duy_Xuy%C3%AAn_District.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Thu nhỏ, xoay theo EXIF và nén WebP; giữ bố cục, không tạo hoặc xóa chi tiết.",
    "manifest": "src/data/grade5Media.ts"
  },
  "/learning/grade2/media/hoi-an-thanh-ha.webp": {
    "caption": "Sản phẩm gốm Thanh Hà",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 4.14. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade2/media/hoi-an-tra-que.webp": {
    "caption": "Làng rau Trà Quế",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 4.15. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/images/real-photos/my-son.webp": {
    "caption": "Khu đền tháp Mỹ Sơn",
    "author": "Cổng thông tin du lịch Đà Nẵng",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "credit": "Hồ sơ hiện có ghi ảnh Khu đền tháp Mỹ Sơn nhưng liên kết lại dẫn đến bài về ma nhai Ngũ Hành Sơn. Cần đối chiếu nguồn ảnh gốc.",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json",
    "reviewNeeded": true
  },
  "/images/real-photos/tien-sa-9.webp": {
    "caption": "Hoạt động bốc dỡ container tại cảng Tiên Sa",
    "author": "Cảng Đà Nẵng",
    "sourceUrl": "https://danangport.com/cau-ben/",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  },
  "/images/real-photos/ky-anh-loi-vao.webp": {
    "caption": "Ảnh tư liệu địa đạo Kỳ Anh (hồ sơ ảnh ghi lối ra địa đạo).",
    "author": "Nguyễn Cường / SGGP",
    "sourceUrl": "https://www.sggp.org.vn/doc-dao-phao-dai-trong-cat-hon-32km-post805662.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/me-nhu-luu-niem.webp": {
    "caption": "Khu lưu niệm nhà Mẹ Nhu và 7 dũng sĩ",
    "author": "Thục Nhân / Báo Đà Nẵng",
    "sourceUrl": "https://baodanang.vn/uy-nghiem-tuong-dai-me-dung-si-thanh-khe-3196042.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/nam-o-chai.webp": {
    "caption": "Nước mắm Nam Ô được đóng chai và xuất đi muôn nơi",
    "author": "Diệp Trần / VietTimes",
    "sourceUrl": "https://viettimes.vn/anh-ngam-quy-trinh-che-bien-ca-com-thanh-nuoc-mam-nam-o-tru-danh-post164376.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/ma-chau-san-pham.webp": {
    "caption": "Sản phẩm lụa Mã Châu",
    "author": "Thông Thiện – Hoàng Giáp / Báo ảnh Việt Nam – TTXVN",
    "sourceUrl": "https://vietnam.vnanet.vn/english/english/english/tin-tuc/tam-tangs-silk-36803.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/phuoc-kieu-san-pham.webp": {
    "caption": "Thành phẩm đồng",
    "author": "Lâm Quang Bình / Báo Đà Nẵng",
    "sourceUrl": "https://baodanang.vn/channel/5433/202310/lang-duc-dong-phuoc-kieu-3958937/",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/non-nuoc-1.webp": {
    "caption": "Sản phẩm đá mỹ nghệ Non Nước",
    "author": "Cổng thông tin du lịch Đà Nẵng",
    "sourceUrl": "https://danangfantasticity.com/en/lang-da-my-nghe-non-nuoc",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/bit-mat-bat-de.webp": {
    "caption": "Học sinh chơi bịt mắt bắt dê trong ngày hội văn hóa dân gian",
    "author": "Phương Trà / Báo Đà Nẵng",
    "sourceUrl": "https://baodanang.vn/vui-he-voi-tro-choi-dan-gian-3191760.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  },
  "/images/real-photos/hai-van-tu-bo.webp": {
    "caption": "Hải Vân Quan sau tu bổ, mở cửa năm 2024",
    "author": "Bảo tàng Đà Nẵng",
    "sourceUrl": "https://baotangdanang.vn/hai-van-quan-mo-cua-don-khach-tham-quan",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  },
  "/images/real-photos/co-cay-neu.webp": {
    "caption": "Nghệ thuật trang trí cây nêu của người Co ở Bắc Trà My",
    "author": "Lê Trọng Khang / Báo Đà Nẵng",
    "sourceUrl": "https://baodanang.vn/nghe-thuat-tao-hinh-tren-cot-le-cua-nguoi-co-3305716.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  },
  "/images/real-photos/nam-o-lang.webp": {
    "caption": "Làng Nam Ô nhìn từ trên cao",
    "author": "Diệp Trần / VietTimes",
    "sourceUrl": "https://viettimes.vn/anh-ngam-quy-trinh-che-bien-ca-com-thanh-nuoc-mam-nam-o-tru-danh-post164376.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/thung-thanh-pham.webp": {
    "caption": "Thúng chai thành phẩm – ảnh tham khảo nghề đan thúng tại Trà Bồng, không phải ảnh xác định địa điểm Thọ Quang.",
    "author": "Như Đồng / Báo Văn Hóa",
    "sourceUrl": "https://baovanhoa.vn/kinh-te/kham-pha-nghe-dan-thung-chai-ven-song-tra-bong-93839.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/learning/grade2/media/g2s2-cu-lao.webp": {
    "caption": "San hô ở biển Cù Lao Chàm theo tài liệu",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 4.6. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade45/photos/ngu-hanh.webp": {
    "caption": "Cảnh Ngũ Hành Sơn trong ảnh năm 1992; không phải ảnh cận cảnh ma nhai hay bản đồ hiện hành.",
    "author": "Bernard Gagnon",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Marble_Mountains%2C_Vietnam.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Giảm kích thước, xoay theo EXIF và nén WebP; không tạo thêm hoặc xóa chi tiết trong ảnh.",
    "manifest": "src/data/grade45Media.ts"
  },
  "/learning/grade45/photos/cham.webp": {
    "caption": "Bảo tàng Điêu khắc Chăm, Đà Nẵng, ảnh tư liệu năm 2011; không phải ảnh một hiện vật cụ thể.",
    "author": "Phó Nháy",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Museum_of_Cham_Sculpture.jpg",
    "license": "Phạm vi công cộng (theo hồ sơ)",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
    "changes": "Giảm kích thước, xoay theo EXIF và nén WebP; không tạo thêm hoặc xóa chi tiết trong ảnh.",
    "manifest": "src/data/grade45Media.ts"
  },
  "/learning/grade1/media/nguyen-tri-phuong.webp": {
    "caption": "Tượng Nguyễn Tri Phương tại Thành Điện Hải, ảnh tư liệu năm 2015; không phải ảnh chân dung sống.",
    "author": "Vuong Tri Binh",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Statue_of_Nguyen_Tri_Phuong_in_Da_Nang_in_2015.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Xoay theo EXIF, giảm kích thước và nén WebP; không tạo thêm hoặc xóa chi tiết.",
    "manifest": "src/data/grade1Media.ts"
  },
  "/learning/grade2/media/g2s3-thoai.webp": {
    "caption": "Tượng danh tướng Nguyễn Văn Thoại",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 2.1. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade3/photos/phan-chau-trinh.webp": {
    "caption": "Chân dung tư liệu Phan Châu Trinh, khoảng năm 1910. Giữ nguyên ảnh gốc; không tô màu hoặc phục dựng khuôn mặt bằng AI.",
    "author": "Không rõ người chụp",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Phan_Ch%C3%A2u_Trinh_at_the_age_of_37.jpg",
    "license": "Phạm vi công cộng (theo hồ sơ)",
    "licenseUrl": "https://commons.wikimedia.org/wiki/File:Phan_Ch%C3%A2u_Trinh_at_the_age_of_37.jpg",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/learning/grade3/photos/tran-quy-cap.webp": {
    "caption": "Bản chân dung tư liệu Trần Quý Cáp, nguồn Cổng thông tin thành phố Đà Nẵng qua Wikimedia Commons; không phải ảnh chụp sự kiện Duy Tân. Bản gốc 263 × 350 px.",
    "author": "Không rõ tác giả",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Portrait_of_Tr%E1%BA%A7n_Qu%C3%BD_C%C3%A1p_%28%E9%99%B3%E5%AD%A3%E6%81%B0%29.jpg",
    "license": "Phạm vi công cộng (theo hồ sơ)",
    "licenseUrl": "https://commons.wikimedia.org/wiki/File:Portrait_of_Tr%E1%BA%A7n_Qu%C3%BD_C%C3%A1p_%28%E9%99%B3%E5%AD%A3%E6%81%B0%29.jpg",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/learning/grade3/photos/huynh-thuc-khang.webp": {
    "caption": "Chân dung Huỳnh Thúc Kháng năm 1937; không phải ảnh Nhà lưu niệm.",
    "author": "Không rõ người chụp",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Mr_Hu%E1%BB%B3nh_Th%C3%BAc_Kh%C3%A1ng.jpg",
    "license": "Phạm vi công cộng (theo hồ sơ)",
    "licenseUrl": "https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Vietnam",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/learning/grade2/media/hoi-an-cong-trinh.webp": {
    "caption": "Chùa Cầu ở Hội An",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 4.2. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade2/media/g2s1-lang-chieu.webp": {
    "caption": "Cổng làng Cẩm Nê",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 5.1. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade2/media/g2s2-son-tra.webp": {
    "caption": "Đàn voọc chà vá chân nâu trong tài liệu về Sơn Trà",
    "credit": "Nguồn: Tài liệu GDĐP lớp 2 do giáo viên cung cấp, hình 4.16. Ảnh tư liệu trong tài liệu gốc.",
    "changes": "Chuyển WebP, giảm kích thước; không thay đổi nội dung hình.",
    "manifest": "src/data/grade2Media.ts"
  },
  "/learning/grade3/photos/tho-quang-2024.webp": {
    "caption": "Bờ biển Thọ Quang, Đà Nẵng, năm 2024 – ảnh bối cảnh thuyền thúng ven biển, không phải ảnh công đoạn đan tại hộ nghề.",
    "author": "Alexey Komarov (Alexkom000)",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:2024-11-30_Da_Nang%2C_Tho_Quang_Beach.jpg",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Thu nhỏ tối đa 1440 px, chuyển WebP; giữ nguyên bố cục, không tạo hoặc thêm chi tiết.",
    "manifest": "src/data/grade3Media.ts"
  },
  "/images/real-photos/me-nhu-tuong.webp": {
    "caption": "Tượng đài Mẹ Dũng sĩ Thanh Khê",
    "author": "Thục Nhân / Báo Đà Nẵng",
    "sourceUrl": "https://baodanang.vn/uy-nghiem-tuong-dai-me-dung-si-thanh-khe-3196042.html",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, resize within 1440px, WebP quality 84; no crop or synthetic editing",
    "manifest": "content-review/real-photos-2026-10-24.json"
  },
  "/images/real-photos/hoang-dieu-lang.webp": {
    "caption": "Khu lăng mộ Tổng đốc Hoàng Diệu tại Điện Bàn",
    "author": "Báo Đắk Lắk",
    "sourceUrl": "https://baodaklak.vn/channel/9803/202105/en-quang-nam-tham-nha-luu-niem-tong-doc-hoang-dieu-5734778/",
    "license": "Bản quyền đơn vị xuất bản; hồ sơ chưa ghi giấy phép mở",
    "changes": "EXIF orientation, proportional resize, WebP quality 84; no crop, AI or synthetic editing",
    "manifest": "content-review/real-photos-followup-2026-10-25.json"
  }
};

// Historical credit rows for retired bindings remain available for audit.
import {grade3MediaBySrc} from '../../data/grade3Media';
import {grade45MediaBySrc} from '../../data/grade45Media';
import {grade5MediaBySrc} from '../../data/grade5Media';
for(const [src,manifest] of [
 ['/learning/grade3/photos/nam-o.webp','src/data/grade3Media.ts'],
 ['/learning/grade3/photos/co-tu-costumes.webp','src/data/grade3Media.ts'],
 ['/learning/grade45/photos/ma-chau.webp','src/data/grade45Media.ts'],
 ['/learning/grade5/photos/hai-van-2024.webp','src/data/grade5Media.ts']
]){
 const m=grade3MediaBySrc(src)||grade45MediaBySrc(src)||grade5MediaBySrc(src);
 if(m)galleryPhotoCredits[src]={caption:m.caption,author:m.author,sourceUrl:m.sourceUrl,license:m.license,licenseUrl:m.licenseUrl,changes:m.changes,manifest};
}

const reviewedPhotos:Record<string, GalleryPhotoCredit> = {
  '/learning/discovery/reviewed/huyen-khong.jpg':{
    caption:'Không gian trong động Huyền Không, Thủy Sơn, Ngũ Hành Sơn (ảnh 01/08/2024).',
    author:'Chainwit.',sourceUrl:'https://commons.wikimedia.org/wiki/File:Da_Nang_-_%C3%90%E1%BB%99ng_Huy%E1%BB%81n_Kh%C3%B4ng_(2024)_-_img_07.jpg',
    license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    manifest:'content-review/discovery-gallery-2026-12-23.md'},
  '/learning/discovery/reviewed/am-phu.jpg':{
    caption:'Một pho tượng trong động Âm Phủ, ngọn Thủy Sơn (ảnh 29/07/2018); không phải toàn cảnh hang động.',
    author:'Christophe95',sourceUrl:'https://commons.wikimedia.org/wiki/File:Thuy_Son_Am_Phu_Cave_2.jpg',
    license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    manifest:'content-review/discovery-gallery-2026-12-23.md'},
  '/learning/discovery/reviewed/my-son.jpg':{
    caption:'Tháp gạch tại Khu đền tháp Mỹ Sơn (ảnh 03/04/2024).',
    author:'© Superbass / CC-BY-SA-4.0 (via Wikimedia Commons)',sourceUrl:'https://commons.wikimedia.org/wiki/File:2024-04-03-My_Son-3824.jpg',
    license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    manifest:'content-review/discovery-gallery-2026-12-23.md'},
  '/learning/discovery/reviewed/chua-cau.jpg':{
    caption:'Chùa Cầu, Hội An sau đợt trùng tu (ảnh 01/08/2024).',
    author:'Chainwit.',sourceUrl:'https://commons.wikimedia.org/wiki/File:2024_H%E1%BB%99i_An_-_Japanese_Covered_Bridge_(Ch%C3%B9a_C%E1%BA%A7u)_after_renovation_-_img_03.jpg',
    license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    manifest:'content-review/discovery-gallery-2026-12-23.md'}
};
for(const [src,credit] of Object.entries(reviewedPhotos))galleryPhotoCredits[src]={...credit,changes:'Bản JPEG cạnh dài 1280 px do Wikimedia cung cấp; giữ nguyên tệp tải, không cắt ghép.'};

// Previously online photographs: visual match and file-page license rechecked.
Object.assign(galleryPhotoCredits,{
  "/learning/discovery/reviewed/tam-thanh.webp": {
    "caption": "Bãi biển Tam Thanh, ảnh chụp ngày 28/09/2026.",
    "author": "Darklight786",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3AB%C3%A3i_bi%E1%BB%83n_Tam_Thanh.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 1440 × 928 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/cau-tran-thi-ly.webp": {
    "caption": "Cầu Trần Thị Lý nhìn từ cầu Rồng qua mặt sông Hàn, 29/07/2018.",
    "author": "Christophe95",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Tran_Thi_Ly_Bridge.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/banh-tet.webp": {
    "caption": "Bánh tét đã cắt khoanh, 01/04/2009; ảnh minh họa món ăn, không xác nhận nơi sản xuất tại Đà Nẵng.",
    "author": "Ron Diggity",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Banh_Tet.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/an-bang.webp": {
    "caption": "Bãi biển An Bàng, Hội An, 23/11/2024.",
    "author": "Alexkom000",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:2024-11-23_An_Bang_Beach_in_Hoi_An_in_November.jpg",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 1440 × 960 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/bai-choi.webp": {
    "caption": "Một buổi chơi bài chòi tại Hội An, 08/05/2012.",
    "author": "LÊ TẤN LỘC",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:B%C3%A0i_ch%C3%B2i_H%E1%BB%99i_An.JPG",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/thac-tien.webp": {
    "caption": "Thác Tiên và cầu tại khu du lịch Cổng Trời Đông Giang, ảnh 23/04/2022.",
    "author": "Congtroidonggiang",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3AThac-tien-tai-khu-du-lich-cong-troi-dong-giang.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 539 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/thac-trung-rong.webp": {
    "caption": "Thác Trứng Rồng tại Cổng Trời Đông Giang, ảnh 03/06/2022; không dùng ảnh để đánh giá an toàn dưới nước.",
    "author": "Congtroidonggiang",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3AThac-trung-rong-t%E1%BA%A1i-kdl-cong-troi-dong-giang.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 640 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/non-nuoc.webp": {
    "caption": "Thuyền thúng trên bãi biển Non Nước, Đà Nẵng, 03/03/2008.",
    "author": "Vyacheslav Argenberg",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3ANon_nuoc_Basket_boats.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 640 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/deo-hai-van.webp": {
    "caption": "Đoạn đường đèo Hải Vân, 20/02/2007; ảnh tư liệu không phản ánh tình trạng giao thông hiện nay.",
    "author": "terence",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Hai_Van_pass.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 681 × 1024 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/song-han.webp": {
    "caption": "Cảnh đô thị Đà Nẵng nhìn từ bên sông Hàn, ảnh tư liệu; không xác nhận hiện trạng.",
    "author": "Pthhieubilly",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Han_River.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/song-co-co.webp": {
    "caption": "Cầu Cổ Cò bắc qua sông Cổ Cò ở Hòa Hải, 06/05/2025; ảnh cầu và khu vực ven sông.",
    "author": "Lê Huỳnh Bộ",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_C%E1%BB%95_C%C3%B2.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  }
});

Object.assign(galleryPhotoCredits,{
  "/learning/discovery/reviewed/cau-rong.webp": {
    "caption": "Đầu rồng trên cầu Rồng ở Đà Nẵng, ảnh 29/07/2018.",
    "author": "Christophe95",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3ADragon_Bridge_Da_Nang_2.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/cho-han.webp": {
    "caption": "Không gian bên trong chợ Hàn, Đà Nẵng, ảnh 03/05/2009.",
    "author": "Dragfyre",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3AHan_Market_Da_Nang.JPG",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 720 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/nui-than-tai.webp": {
    "caption": "Một góc công viên suối khoáng nóng Núi Thần Tài, 16/03/2017.",
    "author": "Linhvvn",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3ACVKSN_N%C3%BAi_Th%E1%BA%A7n_T%C3%A0i.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 960 × 640 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/cua-dai.webp": {
    "caption": "Bãi biển Cửa Đại, Hội An, ảnh 09/05/2009; ảnh tư liệu, không phản ánh hiện trạng bờ biển.",
    "author": "Dragfyre",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3ACua_Dai_Beach_01.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 1280 × 960 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  },
  "/learning/discovery/reviewed/cho-con.webp": {
    "caption": "Các quầy hàng trong chợ Cồn, Đà Nẵng, ảnh 29/07/2018.",
    "author": "Christophe95",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File%3ACon_Market_1.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "changes": "Tệp Wikimedia đã đối chiếu; xoay theo EXIF nếu cần, thu nhỏ cạnh dài tối đa 1440 px, chuyển WebP; không cắt ghép. Kích thước lưu 1280 × 960 px.",
    "manifest": "content-review/discovery-gallery-2026-12-23.md"
  }
});
const oldMuseum=grade45MediaBySrc('/learning/grade45/photos/museum-old.webp');
if(oldMuseum)galleryPhotoCredits[oldMuseum.src]={caption:oldMuseum.caption,author:oldMuseum.author,sourceUrl:oldMuseum.sourceUrl,license:oldMuseum.license,licenseUrl:oldMuseum.licenseUrl,changes:oldMuseum.changes,manifest:'src/data/grade45Media.ts'};
