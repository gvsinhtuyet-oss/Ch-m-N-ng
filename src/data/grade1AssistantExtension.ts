type Source = { label: string; url?: string };

interface ExtensionQuestion {
  pointId: string;
  label: string;
  query: string;
  answer: string;
  aliases: string[];
  sources: Source[];
}

const bridge = { label: 'Cổng thông tin du lịch Đà Nẵng – Cầu sông Hàn quay', url: 'https://danangfantasticity.com/en/cau-song-han-quay' };
const tug = { label: 'UNESCO – Nghi lễ và trò chơi kéo co', url: 'https://ich.unesco.org/en/RL/tugging-rituals-and-games-01080' };
const water = { label: 'NASA – Vòng tuần hoàn nước', url: 'https://science.nasa.gov/kids/earth/what-is-the-water-cycle/' };
const fortHistory = { label: 'Bảo tàng Đà Nẵng – Lịch sử Thành Điện Hải', url: 'https://www.baotangdanang.vn/thanh-dien-hai/thong-tin-gioi-thieu' };
const fortDates = { label: 'Bảo tàng Đà Nẵng – Di tích Thành Điện Hải', url: 'https://baotangdanang.vn/2-di-tich-quoc-gia-dac-biet-thanh-dien-hai' };
const quang = { label: 'Cổng thông tin du lịch Đà Nẵng – Tri thức dân gian Mì Quảng', url: 'https://danangfantasticity.com/en/tri-thuc-dan-gian/tri-thuc-dan-gian-mi-quang' };
const caoLau = { label: 'Trung tâm Quản lý Bảo tồn Di sản Văn hóa Hội An – Nghề chế biến cao lầu', url: 'https://hoianheritage.danang.gov.vn/index.php/vi/di-san-van-hoa/Nghe-thu-cong-truyen-thong.html' };

function item(pointId: string, label: string, query: string, answer: string, aliases: string[], ...sources: Source[]): ExtensionQuestion {
  return { pointId, label, query, answer, aliases, sources };
}

export const GRADE_ONE_EXTENSION: Record<string, ExtensionQuestion[]> = {
  'g1-station-1': [
    item('g1-home-1', 'Vì sao cầu quay?', 'Cầu Sông Hàn quay để làm gì?', 'Phần giữa cầu quay sang một bên để mở lối cho tàu lớn đi qua.', ['Vì sao cầu Sông Hàn có thể quay', 'Vì sao cầu Sông Hàn quay', 'Cầu Sông Hàn quay để chi', 'Răng cầu sông Hàn quay'], bridge),
    item('g1-home-1', 'Phần nào của cầu quay?', 'Phần nào của cầu Sông Hàn quay?', 'Phần ở giữa cầu quay quanh một trục. Em có thể hình dung như một cánh cửa xoay mở lối trên sông.', ['Cầu sông Hàn quay phần nào', 'Cả cầu Sông Hàn có quay không'], bridge),
    item('g1-home-1', 'Nối hai bờ sông', 'Cầu bắc qua sông để làm gì?', 'Cầu nối hai bờ. Nhờ cầu, người và xe có thể đi từ bờ này sang bờ kia.', ['Vì sao cần cầu qua sông', 'Cây cầu có ích gì']),
    item('g1-home-2', 'Cổng và sân trường', 'Cổng trường và sân trường khác nhau thế nào?', 'Cổng là lối ra vào. Sân là khoảng trống trong trường để các em tập trung, vui chơi hoặc tập thể dục.', ['Cổng trường khác sân trường thế nào', 'Sân trường dùng để làm gì']),
    item('g1-home-2', 'Biển tên trường', 'Vì sao cổng trường có biển tên?', 'Biển giúp người đi qua biết tên trường. Khi hai trường cùng tên, em có thể nói thêm tên phường để người nghe biết mình đang kể về trường nào.', ['Tên trên cổng trường để làm gì', 'Vì sao phải ghi tên trường']),
    item('g1-home-3', 'Mốc trên đường', 'Mốc trên đường là gì?', 'Mốc là cảnh vật dễ nhận ra giúp em nhớ mình đang ở đâu. Có thể là một cây cầu, cổng chợ hoặc hàng cây quen.', ['Mốc chỉ đường là gì', 'Cảnh vật nào giúp em nhớ đường']),
    item('g1-home-3', 'Chỗ qua đường', 'Những vạch trắng ngang đường dùng để làm gì?', 'Đó có thể là vạch dành cho người đi bộ qua đường. Em hãy quan sát biển báo, đèn và đi cùng người lớn khi cần.', ['Vạch qua đường để làm gì', 'Vạch kẻ cho người đi bộ là gì']),
    item('g1-home-3', 'Vẽ sơ đồ đường đi', 'Em dùng hình gì để vẽ sơ đồ đường đến trường?', 'Em có thể dùng một nét dài làm đường, một hình cây cho hàng cây và một hình cổng cho trường. Chọn hình đơn giản để người xem dễ nhận ra.', ['Sơ đồ đường đi là gì', 'Vẽ kí hiệu trên sơ đồ thế nào']),
    item('g1-home-4', 'Nơi dùng chung', 'Nơi công cộng là gì?', 'Đó là nơi nhiều người có thể cùng sử dụng, như công viên hoặc sân chơi chung. Em có thể giữ gìn bằng cách bỏ rác đúng chỗ.', ['Công viên có phải nơi công cộng không', 'Nơi dùng chung là gì']),
    item('g1-home-4', 'Cây cho bóng mát', 'Vì sao dưới tán cây thường mát hơn?', 'Tán lá che bớt ánh nắng. Em có thể so sánh chỗ có bóng cây với chỗ đang có nắng.', ['Vì sao cây cho bóng mát', 'Cây trong sân có ích gì']),
  ],
  'g1-station-2': [
    item('g1-game-1', 'Kéo co trong lễ hội', 'Kéo co có được chơi trong lễ hội không?', 'Có. Ở một số cộng đồng, kéo co còn là một phần lễ hội. Trò chơi giúp mọi người cùng tham gia và đoàn kết.', ['Kéo co có phải trò chơi lễ hội không', 'Kéo co trong lễ hội có ý nghĩa gì'], tug),
    item('g1-game-1', 'Kéo co và UNESCO', 'UNESCO ghi danh trò kéo co của những nước nào?', 'Nghi lễ và trò chơi kéo co được ghi danh chung cho Việt Nam, Campuchia, Philippines và Hàn Quốc.', ['Kéo co được UNESCO ghi danh cho mấy nước', 'Nước nào cùng Việt Nam ghi danh kéo co'], tug),
    item('g1-game-1', 'Cùng kéo một nhịp', 'Vì sao khi kéo co cả đội nên kéo cùng nhịp?', 'Khi các bạn cùng kéo một lúc, sức kéo cùng hướng. Hô nhịp còn giúp cả đội phối hợp dễ hơn.', ['Kéo co vì sao phải hô nhịp', 'Vì sao kéo co cần phối hợp']),
    item('g1-game-1', 'Nhảy bao bố', 'Bao bố trong trò nhảy bao bố dùng làm gì?', 'Mỗi bạn đứng hai chân trong một chiếc bao, giữ miệng bao rồi nhảy đến đích. Hãy nghe hướng dẫn của thầy cô khi chơi.', ['Nhảy bao bố là gì', 'Trò nhảy bao bố chơi thế nào']),
    item('g1-game-2', 'Nghe để tìm hướng', 'Tiếng động giúp bạn bắt dê đoán được điều gì?', 'Tiếng động giúp bạn đoán các bạn ở hướng nào. Nếu âm thanh đổi chỗ, bạn có thể nhận ra người làm dê đang di chuyển.', ['Bạn bắt dê nghe gì', 'Có tiếng động thì bạn bắt dê biết gì']),
    item('g1-game-2', 'Chơi hơi khác bài', 'Ở nhà em chơi bịt mắt bắt dê khác trong bài thì có sai không?', 'Mỗi nhóm có thể có cách chơi hơi khác. Trước khi bắt đầu, mọi người cần thống nhất luật và chọn chỗ chơi an toàn.', ['Bịt mắt bắt dê có nhiều cách chơi không', 'Chơi bịt mắt bắt dê khác luật trong bài có được không']),
    item('g1-game-3', 'Cổ vũ công bằng', 'Vì sao người cổ vũ không nên chỉ chỗ bạn làm dê?', 'Chỉ chỗ sẽ làm lộ vị trí bạn. Để chơi công bằng, người cổ vũ có thể vỗ tay hoặc động viên theo luật nhóm đã thống nhất.', ['Người cổ vũ chỉ chỗ bạn làm dê được không', 'Vì sao không chỉ chỗ bạn làm dê']),
    item('g1-game-3', 'Hiệu lệnh dừng', 'Hiệu lệnh dừng dùng để làm gì?', 'Khi nghe hiệu lệnh, mọi người dừng chơi cùng lúc. Nhóm có thể dùng hiệu lệnh khi hết lượt hoặc cần tránh va chạm.', ['Hiệu lệnh dừng là gì', 'Khi nào cả nhóm nên dừng chơi']),
    item('g1-game-4', 'Luật chơi công bằng', 'Chơi công bằng là thế nào?', 'Mọi bạn chơi theo cùng luật và có cơ hội tham gia. Nếu có bạn chưa chơi, nhóm có thể mời bạn vào lượt tiếp theo.', ['Thế nào là chơi công bằng', 'Công bằng khi chơi là gì']),
    item('g1-game-4', 'Thua một lượt', 'Thua một lượt chơi thì em có thể nói gì?', 'Em có thể nói: “Bạn chơi hay lắm! Lượt sau mình thử lại nhé.” Trò chơi là dịp để cả nhóm cùng vui.', ['Nếu thua trò chơi thì làm gì', 'Thua một lượt có nên giận bạn không']),
  ],
  'g1-station-3': [
    item('g1-stream-1', 'Nước suối từ đâu?', 'Nước suối từ đâu mà có?', 'Một phần nước mưa chảy theo mặt đất vào suối. Một phần nước ngấm xuống đất rồi có thể chảy ra, góp thêm nước cho suối.', ['Nước suối từ đâu', 'Suối lấy nước ở đâu', 'Nước suối ở mô ra', 'Nước suối có từ đâu'], water),
    item('g1-stream-1', 'Suối và sông', 'Suối và sông khác nhau thế nào?', 'Suối thường nhỏ hơn sông. Nhiều dòng suối có thể gặp nhau hoặc chảy vào một con sông.', ['Suối khác sông thế nào', 'Suối có chảy ra sông không']),
    item('g1-stream-1', 'Mưa đi đâu?', 'Nước mưa rơi xuống đất rồi đi đâu?', 'Một phần ngấm vào đất. Phần khác chảy về chỗ thấp, có thể vào mương, suối, sông hoặc hồ.', ['Sau khi mưa nước đi đâu', 'Mưa rơi xuống đất thì sao'], water),
    item('g1-stream-2', 'Cây giữ đất', 'Vì sao rễ cây giúp giữ đất bên suối?', 'Rễ bám vào đất. Khi trời mưa, đất có rễ giữ thường khó bị nước cuốn đi hơn.', ['Rễ cây giúp bờ suối thế nào', 'Cây giữ đất bằng gì']),
    item('g1-stream-2', 'Lá cây và hơi nước', 'Lá cây có đưa hơi nước vào không khí không?', 'Có. Cây hút nước bằng rễ và một phần nước thoát ra từ lá dưới dạng hơi. Mắt em thường không nhìn thấy hơi nước đó.', ['Cây thoát hơi nước ở đâu', 'Vì sao cây thoát hơi nước'], water),
    item('g1-stream-3', 'Vì sao nước chảy xuống?', 'Vì sao nước trên thác chảy xuống?', 'Trọng lực kéo nước xuống chỗ thấp. Giống như khi em rót nước, nước rơi từ miệng bình xuống cốc.', ['Vì sao nước chảy từ cao xuống thấp', 'Nước thác sao lại rơi xuống']),
    item('g1-stream-3', 'Tiếng thác', 'Vì sao thác nước nghe ào ào?', 'Nước đổ xuống và va vào đá hoặc mặt nước bên dưới. Nhiều nước đổ cùng lúc tạo ra tiếng ào ào.', ['Tiếng thác từ đâu', 'Vì sao thác kêu to']),
    item('g1-stream-3', 'Suối sau mưa', 'Vì sao nước suối có thể đục sau cơn mưa?', 'Nước mưa chảy qua đất có thể cuốn theo bùn. Khi bùn lẫn vào suối, nước trông đục hơn.', ['Vì sao mưa làm suối đục', 'Sau mưa sao suối có màu nâu'], water),
    item('g1-stream-4', 'Rác trôi đi đâu?', 'Nếu có rác rơi xuống suối, rác có thể đi đâu?', 'Dòng nước có thể cuốn rác xuống phía dưới và sang nơi khác. Em có thể mang rác của mình về chỗ bỏ rác.', ['Rác theo suối đi đâu', 'Vì sao không vứt rác xuống suối']),
    item('g1-stream-4', 'Nước về lại mây', 'Nước ở suối có thể trở lại thành mây không?', 'Có. Một phần nước biến thành hơi rồi bay lên. Khi không khí lạnh hơn, hơi nước có thể tạo thành những giọt nhỏ trong mây.', ['Nước lên mây thế nào', 'Nước suối có bốc hơi không'], water),
  ],
  'g1-station-4': [
    item('tdh-thanh-co', 'Thành được dựng khi nào?', 'Thành Điện Hải được xây từ năm nào?', 'Công trình được dựng năm 1813, lúc đầu gọi là đài Điện Hải. Năm 1823, đài được dời về vị trí hiện nay.', ['Thành Điện Hải xây năm nào', 'Đài Điện Hải có từ khi nào'], fortDates),
    item('tdh-thanh-co', 'Đài và thành Điện Hải', 'Trước kia Thành Điện Hải có tên gì?', 'Lúc đầu công trình gọi là đài Điện Hải. Đến năm 1835, công trình mang tên Thành Điện Hải.', ['Đài Điện Hải là tên cũ của thành phải không', 'Tên cũ của Thành Điện Hải là gì'], fortDates),
    item('tdh-thanh-co', 'Di tích đặc biệt', 'Thành Điện Hải được xếp hạng di tích quốc gia đặc biệt năm nào?', 'Thành Điện Hải được xếp hạng di tích quốc gia đặc biệt năm 2017.', ['Thành Điện Hải được công nhận năm nào', 'Điện Hải xếp hạng năm mấy'], fortDates),
    item('tdh-thanh-co', 'Thành gần cửa sông', 'Vì sao Thành Điện Hải được xây gần cửa sông Hàn?', 'Cửa sông là lối tàu thuyền đi vào từ biển. Đặt thành ở khu vực này giúp trông coi và bảo vệ lối vào Đà Nẵng.', ['Vì sao thành xây gần sông Hàn', 'Thành Điện Hải gần cửa sông để làm gì'], fortHistory),
    item('tdh-tuong-thanh-hao', 'Cái rãnh quanh thành', 'Cái rãnh quanh Thành Điện Hải có tên gì?', 'Phần đất được đào sâu quanh thành gọi là hào. Hào khiến người tấn công khó đến sát tường. Em thử tìm phần lõm bên ngoài tường trên hình nhé!', ['Hào là chi', 'Hào là gì', 'Cái rãnh quanh thành gọi là gì', 'Hào thành dùng để làm gì']),
    item('tdh-tuong-thanh-hao', 'Tu bổ di tích', 'Tu bổ di tích nghĩa là gì?', 'Tu bổ là sửa chữa và giữ gìn những phần đã cũ hoặc hư hỏng để người sau còn được tìm hiểu di tích.', ['Trùng tu là gì', 'Vì sao cần tu bổ Thành Điện Hải'], fortDates),
    item('tdh-dai-bac', 'Hiện vật là gì?', 'Hiện vật trong di tích là gì?', 'Hiện vật là đồ vật được giữ lại để giúp chúng ta tìm hiểu về một thời hoặc một câu chuyện. Những khẩu đại bác được giữ tại Thành Điện Hải là ví dụ.', ['Hiện vật nghĩa là gì', 'Đồ vật xưa lưu trong di tích gọi là gì']),
    item('tdh-dai-bac', 'Chuyện năm 1858', 'Năm 1858 có chuyện gì ở Thành Điện Hải?', 'Năm 1858, liên quân Pháp và Tây Ban Nha tấn công Đà Nẵng. Thành Điện Hải là một nơi gắn với câu chuyện chống cuộc tấn công đó.', ['Chuyện gì xảy ra ở Thành Điện Hải năm 1858', 'Ai tấn công Đà Nẵng năm 1858'], fortHistory),
    item('tdh-nguyen-tri-phuong', 'Nguyễn Tri Phương là ai?', 'Nguyễn Tri Phương là ai?', 'Nguyễn Tri Phương là một vị tướng thời Nguyễn. Ông chỉ huy quân ta chống cuộc tấn công vào Đà Nẵng.', ['Ông Nguyễn Tri Phương là ai', 'Nguyễn Tri Phương giúp giữ Đà Nẵng thế nào', 'Nguyễn Tri Phương là người thế nào'], fortHistory),
    item('tdh-nguyen-tri-phuong', 'Phòng tuyến là gì?', 'Phòng tuyến là gì?', 'Phòng tuyến là khu vực được chuẩn bị để bảo vệ một nơi. Người giữ thành có thể đắp lũy để cản cuộc tấn công.', ['Phòng tuyến nghĩa là gì', 'Đắp lũy để làm gì'], fortHistory),
  ],
  'g1-station-5': [
    item('g1-food-1', 'Cao lầu và mì Quảng', 'Mì Quảng và cao lầu khác nhau thế nào?', 'Cao lầu gắn với phố cổ Hội An và có sợi được chế biến theo cách riêng. Mì Quảng gắn với nhiều làng quê xứ Quảng, có sợi cắt từ lá mì tráng bằng bột gạo.', ['Cao lầu khác mì Quảng chỗ nào', 'Cao lầu có giống mì Quảng không', 'So sánh mì Quảng với cao lầu'], caoLau, quang),
    item('g1-food-1', 'Cao lầu ở đâu?', 'Cao lầu gắn với nơi nào?', 'Cao lầu là món ăn có từ lâu ở Hội An và gắn với đời sống phố cổ.', ['Cao lầu là món của đâu', 'Ở đâu nổi tiếng với cao lầu'], caoLau),
    item('g1-food-1', 'Xứ Quảng là gì?', 'Xứ Quảng trong tên mì Quảng là nơi nào?', 'Xứ Quảng là cách gọi quen thuộc của vùng Quảng Nam và Đà Nẵng. Mì Quảng là món ăn gắn bó với vùng này.', ['Mì Quảng gắn với vùng nào', 'Xứ Quảng là ở đâu'], quang),
    item('g1-food-2', 'Sợi mì làm từ gì?', 'Sợi mì Quảng làm từ gì?', 'Sợi mì được làm từ bột gạo pha nước. Người làm tráng bột thành lá rồi cắt lá thành sợi.', ['Mì Quảng làm bằng bột gì', 'Mì Quảng có làm bằng gạo không', 'Sợi mì Quảng làm bằng chi'], quang),
    item('g1-food-2', 'Tráng lá mì', 'Tráng lá mì là làm gì?', 'Người làm dàn bột gạo pha nước thành một lớp mỏng rồi dùng hơi nóng làm chín. Sau đó lá mì được cắt thành sợi.', ['Lá mì được làm thế nào', 'Tráng mì là gì'], quang),
    item('g1-food-2', 'Gạo và bột gạo', 'Gạo và bột gạo khác nhau chỗ nào?', 'Gạo còn nguyên hạt. Khi xay nhỏ, ta có bột gạo. Người làm mì có thể ngâm gạo rồi xay để tráng lá mì.', ['Làm sao có bột gạo', 'Bột gạo từ đâu'], quang),
    item('g1-food-3', 'Bánh tráng Túy Loan', 'Túy Loan nổi tiếng với món gì?', 'Túy Loan có nghề làm bánh tráng. Bánh tráng nướng có thể ăn kèm mì Quảng.', ['Làng bánh tráng Túy Loan làm gì', 'Bánh tráng ăn mì Quảng ở làng nghề nào'], { label: 'Cổng thông tin du lịch Đà Nẵng – Làng nghề bánh tráng Túy Loan', url: 'https://danangfantasticity.com/en/lang-nghe-banh-trang-tuy-loan' }),
    item('g1-food-3', 'Bánh tráng giòn', 'Vì sao bánh tráng nướng giòn?', 'Khi nướng, bánh mất bớt nước. Vì vậy bánh khô và dễ vỡ giòn khi bẻ.', ['Vì sao bánh tráng nướng dễ vỡ', 'Sao bánh tráng giòn']),
    item('g1-food-4', 'Việc vừa sức', 'Em có thể giúp gì khi cả nhà bày món ăn?', 'Em có thể xếp đũa, lau bàn hoặc đặt những món nhẹ theo lời người lớn. Hãy để người lớn làm phần liên quan đến dao, bếp và nước nóng.', ['Em phụ bày bữa ăn thế nào', 'Em giúp người lớn làm món gì an toàn']),
    item('g1-food-4', 'Giữ nghề làm mì', 'Vì sao người lớn dạy con cháu cách làm mì Quảng?', 'Khi con cháu học cách làm, món ăn và kinh nghiệm của gia đình được truyền lại. Em có thể bắt đầu bằng việc quan sát hoặc hỏi tên các nguyên liệu.', ['Vì sao cần giữ cách làm mì Quảng', 'Truyền nghề làm mì là gì'], quang),
  ],
};

export function getGradeOneExtension(stationId: string, pointId?: string) {
  const questions = GRADE_ONE_EXTENSION[stationId] ?? [];
  return pointId
    ? [...questions.filter(card => card.pointId === pointId), ...questions.filter(card => card.pointId !== pointId)]
    : questions;
}
