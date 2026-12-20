// Numeric sources refer to the public pages below. Other groups reuse the
// local curriculum and the references in knowledge.json.
export const streamSources:Record<number,string> = {
  "0": "https://hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa-53050",
  "1": "https://hoavang.danang.gov.vn/vi/w/diem-hen-ngay-nang-len-440918",
  "2": "https://namgiang.danang.gov.vn/du-lich/xa-nam-giang-khao-sat-tiem-nang-du-lich-sinh-thai-348831",
  "3": "https://chulaikkt.danang.gov.vn/Portals/0/QD860%20ve%20Danh%20muc%20thu%20hut%20dau%20tu%202026-2030.pdf#page=65",
  "4": "https://baodanang.vn/bang-lang-tay-vien-3131672.html",
  "5": "https://baodanang.vn/hung-vi-thac-may-treo-3287039.html",
  "6": "https://baodanang.vn/khai-truong-cong-vien-suoi-khoang-nong-nui-than-tai-3172105.html",
  "7": "https://hungson.danang.gov.vn/du-lich/say-dam-tay-giang-311567",
  "8": "https://danangfantasticity.com/ja/khu-du-lich-sinh-thai-cong-troi-dong-giang",
  "9": "https://baodanang.vn/la-lam-ho-giang-thom-suoi-na-nghe-3305710.html",
  "10": "https://baodanang.vn/suoi-nong-a-pang-3082455.html",
  "11": "https://baodanang.vn/trekking-mua-mua-khi-dam-me-vuot-qua-gioi-han-an-toan-3308350.html",
  "13": "https://baodanang.vn/suoi-song-huong-3195786.html"
};
export type Group = [label:string, names:string[]];
const streams:Group[]=[
 ['Suối quen thuộc',['Suối Tiên – Quế Sơn Trung','Suối Lương','Suối Hoa','Suối Mơ – Hà Nha','Suối Mơ – Bà Nà']],
 ['Suối giữa rừng',['Suối Mơ Loong','Suối Nà Nghệ','Suối Vũng Bọt','Suối Sông Hương','Suối Nước Ví','Suối Khe Me']],
 ['Suối nóng',['Suối khoáng nóng Núi Thần Tài','Suối nước nóng Tây Viên','Suối nước nóng A Păng']],
 ['Khe nước',['Khe Răm','Khe Hội Yên']],
 ['Thác trong bài',['Thác Ồ Ồ','Thác Grăng','Thác Hòa Phú Thành','Thác ở Hố Giang Thơm']],
 ['Thác gần suối',['Thác Hạ','Thác Rù Rì','Thác Bạch Lan','Thác Gieo','Thác Khe Mun','Thác Xà Nây']],
 ['Thác giữa núi',['Thác Mây Treo','Thác Rơ-cung','Thác Tiên','Thác Trứng Rồng','Thác Khe Lim','Thác Ba Đờ Phò','Thác Làng Vân']]
];
export const streamRefs:(number|string)[][]=[
 ['457','475',0,'459','473'],[2,9,1,13,3,11],[6,4,10],[1,1],
 ['465','507','511','467'],[0,0,13,9,1,1],[5,7,8,8,11,11,11]
];
const beaches:Group[]=[
 ['Bờ biển',['Mỹ Khê','Bàn Than','Bắc Mỹ An','Tam Thanh','An Bàng','Cửa Đại','Hà My']],
 ['Ven thành phố',['Nam Ô','Mân Thái','Non Nước','Mỹ An','Phạm Văn Đồng']]
];
const rivers:Group[]=[
 ['Sông quê',['Sông Hàn','Sông Thu Bồn','Sông Cu Đê','Sông Cổ Cò','Sông Túy Loan','Sông Lỗ Đông','Sông Vàng']],
 ['Cầu qua sông',['Cầu Sông Hàn','Cầu Rồng','Cầu Trần Thị Lý','Cầu Nguyễn Văn Trỗi']]
];
const villages:Group[]=[
 ['Làng nghề',['Gốm Thanh Hà','Rau Trà Quế','Mộc Kim Bồng','Lụa Mã Châu','Đúc đồng Phước Kiều','Đá mỹ nghệ Non Nước']],
 ['Nghề quanh em',['Chiếu Cẩm Nê','Chiếu Bàn Thạch','Nước mắm Nam Ô','Bánh tráng Túy Loan','Thúng chai Thọ Quang']]
];
const festivals:Group[]=[['Ngày hội',['Cầu ngư','Mục Đồng','Cầu Bông','Mừng lúa mới','Lễ hội đình làng Túy Loan']]];
const games:Group[]=[['Trò chơi',['Bịt mắt bắt dê','Ô làng','Kéo co','Nhảy bao bố','Đập niêu đất','Bài chòi']]];
const heritage:Group[]=[
 ['Di tích',['Thành Điện Hải','Hải Vân Quan','Địa đạo Kỳ Anh','Khu lưu niệm Mẹ Nhu']],
 ['Đền tháp và bảo tàng',['Mỹ Sơn','Tháp Chiên Đàn','Tháp Khương Mỹ','Bảo tàng Điêu khắc Chăm','Bảo tàng Đà Nẵng']]
];
const people:Group[]=[['Người có công',['Nguyễn Tri Phương','Nguyễn Văn Thoại','Huỳnh Thúc Kháng','Hoàng Diệu','Phan Châu Trinh','Trần Quý Cáp','Mẹ Nhu']]];
const mountains:Group[]=[['Núi và đèo',['Bà Nà','Núi Chúa ở Bà Nà','Đèo Hải Vân','Ngũ Hành Sơn','Núi Ngọc Linh']],['Hang động',['Huyền Không','Âm Phủ','Linh Nham','Hoa Nghiêm','Vân Thông']]];
const food:Group[]=[['Món ngon',['Mì Quảng','Bánh tráng Túy Loan','Cơm gà','Bánh đập','Bánh tét']]];
const forest:Group[]=[['Rừng và đảo',['Sơn Trà','Cù Lao Chàm','Hòn Lao','Rừng dừa Bảy Mẫu','Bà Nà','Núi Ngọc Linh']]];
const culture:Group[]=[['Cộng đồng',['Kinh','Cơ Tu','Co','Giẻ Triêng','Xơ Đăng','Hoa']],['Nét văn hóa',['Múa Tung tung – da dá','Cây nêu của người Co','Dệt thổ cẩm','Trống','Chiêng']]];
export const shelves:Record<string,Group[]>={
 'g1-station-1':[rivers[1],...food,beaches[0]],'g1-station-2':[...games,...festivals],
 'g1-station-3':streams,'g1-station-4':[...heritage,...people],'g1-station-5':[...food,['Làng làm món ngon',['Túy Loan','Nam Ô','Trà Quế']]],
 'g2-station-1':villages,'g2-station-2':[...forest,...beaches],'g2-station-3':[...people,...heritage],
 'g2-station-4':[['Quanh Hội An',['Chùa Cầu','Làng gốm Thanh Hà','Làng rau Trà Quế','Làng mộc Kim Bồng','Rừng dừa Bảy Mẫu','An Bàng','Cửa Đại']]],
 'g2-station-5':[...festivals,...games],
 'g3-station-1':beaches,'g3-station-2':[...people,...heritage],'g3-station-3':culture,
 'g3-station-4':[...food,['Làng biển',['Nam Ô','Mân Thái','Thọ Quang']]],'g3-station-5':[['Làng đan thúng',['Thọ Quang','Hà Bình','Trà Nhiêu']],...beaches],
 'g4-station-1':[...mountains,...rivers],'g4-station-2':heritage,
 'g4-station-3':[['Chợ và cảng',['Chợ Hàn','Chợ Cồn','Cảng Tiên Sa','Cảng Chu Lai']],...villages],
 'g4-thu-bon-hon-kem':rivers,'g4-station-4':villages,
 'g5-ky-anh-me-nhu':[...heritage,...people],'g5-station-3':[...mountains,heritage[0]],
 'g5-station-4':[...mountains,heritage[1]],'g5-lua-ma-chau':villages,
 'g5-station-5':[...forest,['Vùng sâm',['Trà Linh','Trà Nam','Trà Tập','Tu Mơ Rông']]]
};
export const pictures:Record<string,string>={
 'Suối Tiên – Quế Sơn Trung':'/images/real-photos/suoi-tien-official-1.webp',
 'Bà Nà':'/learning/grade45/photos/bana.webp','Thành Điện Hải':'/learning/grade1/media/dien-hai-gate.webp','Mì Quảng':'/learning/grade1/media/mi-quang.webp',
 'Mỹ Khê':'/learning/grade3/photos/my-khe.webp','Bàn Than':'/learning/grade3/photos/ban-than.webp',
 'Cầu Sông Hàn':'/learning/grade1/media/han-river-bridge.webp',
 'Sông Thu Bồn':'/learning/grade5/photos/thu-bon-2018.webp',
 'Gốm Thanh Hà':'/learning/grade2/media/hoi-an-thanh-ha.webp','Rau Trà Quế':'/learning/grade2/media/hoi-an-tra-que.webp',
 'Mỹ Sơn':'/images/real-photos/my-son.webp','Cảng Tiên Sa':'/images/real-photos/tien-sa-9.webp',
 'Địa đạo Kỳ Anh':'/images/real-photos/ky-anh-loi-vao.webp','Khu lưu niệm Mẹ Nhu':'/images/real-photos/me-nhu-luu-niem.webp',
 'Nước mắm Nam Ô':'/images/real-photos/nam-o-chai.webp','Lụa Mã Châu':'/images/real-photos/ma-chau-san-pham.webp',
 'Đúc đồng Phước Kiều':'/images/real-photos/phuoc-kieu-san-pham.webp','Đá mỹ nghệ Non Nước':'/images/real-photos/non-nuoc-1.webp',
 'Bịt mắt bắt dê':'/images/real-photos/bit-mat-bat-de.webp','Hải Vân Quan':'/images/real-photos/hai-van-tu-bo.webp',
 'Cây nêu của người Co':'/images/real-photos/co-cay-neu.webp'
};

pictures['Làng gốm Thanh Hà']=pictures['Gốm Thanh Hà'];
pictures['Làng rau Trà Quế']=pictures['Rau Trà Quế'];
Object.assign(pictures, {
 'Nam Ô':'/images/real-photos/nam-o-lang.webp',
 'Thúng chai Thọ Quang':'/images/real-photos/thung-thanh-pham.webp',
 'Cù Lao Chàm':'/learning/grade2/media/g2s2-cu-lao.webp',
 'Ngũ Hành Sơn':'/learning/grade45/photos/ngu-hanh.webp',
 'Bảo tàng Điêu khắc Chăm':'/learning/grade45/photos/cham.webp',
 'Nguyễn Tri Phương':'/learning/grade1/media/nguyen-tri-phuong.webp',
 'Nguyễn Văn Thoại':'/learning/grade2/media/g2s3-thoai.webp',
 'Phan Châu Trinh':'/learning/grade3/photos/phan-chau-trinh.webp',
 'Trần Quý Cáp':'/learning/grade3/photos/tran-quy-cap.webp',
 'Huỳnh Thúc Kháng':'/learning/grade3/photos/huynh-thuc-khang.webp'
});

Object.assign(pictures,{
 'Chùa Cầu':'/learning/grade2/media/hoi-an-cong-trinh.webp',
 'Chiếu Cẩm Nê':'/learning/grade2/media/g2s1-lang-chieu.webp',
 'Sơn Trà':'/learning/grade2/media/g2s2-son-tra.webp',
 'Thọ Quang':'/learning/grade3/photos/tho-quang-2024.webp',
 'Trà Quế':pictures['Rau Trà Quế'],
 'Mẹ Nhu':'/images/real-photos/me-nhu-tuong.webp',
 'Hoàng Diệu':'/images/real-photos/hoang-dieu-lang.webp'
});
export const photoNotes:Record<string,string>={
 'Chùa Cầu':'Chùa Cầu, Hội An · Tài liệu GDĐP lớp 2, hình 4.2',
 'Chiếu Cẩm Nê':'Cổng làng Cẩm Nê · Tài liệu GDĐP lớp 2, hình 5.1',
 'Sơn Trà':'Voọc chà vá chân nâu · Tài liệu GDĐP lớp 2, hình 4.16',
 'Thọ Quang':'Bờ biển Thọ Quang · Alexey Komarov, 2024 · CC BY 4.0 · WebP',
 'Mẹ Nhu':'Tượng Mẹ Nhu',
 'Hoàng Diệu':'Lăng Hoàng Diệu'
};
