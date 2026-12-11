interface GradeOneQuestion {
  label: string;
  query: string;
  answer: string;
  pointId: string;
}

function question(pointId: string, label: string, query: string, answer: string): GradeOneQuestion {
  return { pointId, label, query, answer };
}

export const GRADE_ONE_ASSISTANT = [
  {
    stationId: 'g1-station-1',
    invitation: 'Em muốn khám phá quê hương?',
    label: 'Quê hương em',
    introduction: 'Cùng tìm hiểu nơi em sống, ngôi trường và những cảnh quen trên đường đi học nhé!',
    questions: [
      question('g1-home-1', 'Quê hương là gì?', 'Quê hương là gì?', 'Quê hương là nơi em sống và gắn bó. Con đường quen, ngôi trường và những người thân yêu đều có thể gợi em nhớ về quê hương.'),
      question('g1-home-1', 'Địa danh trong bài', 'Trong bài có những địa danh nào của Đà Nẵng?', 'Bài giới thiệu Hải Châu, Hội An, Nam Trà My, Hiệp Đức và Hoàng Sa. Em có thể nghe lại để chọn một tên mình muốn nhớ.'),
      question('g1-home-2', 'Hai trường cùng tên?', 'Vì sao hai trường có thể cùng tên?', 'Hai trường có thể được đặt theo tên cùng một người. Bài kể về hai trường Võ Thị Sáu, một ở Liên Chiểu và một ở Hoà Khánh. Biết thêm tên phường giúp em phân biệt.'),
      question('g1-home-3', 'Đường đến trường', 'Vì sao đường đến trường của mỗi bạn có thể khác nhau?', 'Các bạn có thể sống ở những nơi khác nhau. Có bạn đi qua hàng cây, có bạn đi qua chợ hoặc cầu.'),
      question('g1-home-4', 'Giữ sân sạch', 'Vì sao cần giữ sạch sân chung?', 'Sân chung là nơi nhiều người cùng đi lại và vui chơi. Bỏ rác đúng chỗ giúp sân sạch để mọi người cùng sử dụng.'),
    ],
  },
  {
    stationId: 'g1-station-2',
    invitation: 'Em muốn tìm hiểu về trò chơi dân gian?',
    label: 'Trò chơi dân gian',
    introduction: 'Cùng tìm hiểu những trò quen như kéo co và bịt mắt bắt dê, rồi khám phá cách chơi cùng bạn nhé!',
    questions: [
      question('g1-game-1', 'Trò chơi dân gian là gì?', 'Trò chơi dân gian là gì?', 'Đó là những trò chơi được mọi người truyền lại và cùng nhau chơi. Kéo co và bịt mắt bắt dê là hai ví dụ trong bài.'),
      question('g1-game-1', 'Hai trò khác nhau?', 'Kéo co và bịt mắt bắt dê khác nhau thế nào?', 'Khi kéo co, cả đội cùng kéo dây. Khi bịt mắt bắt dê, bạn bắt dê lắng nghe tiếng động để tìm các bạn khác.'),
      question('g1-game-2', 'Vì sao cần lắng nghe?', 'Vì sao bạn bắt dê phải lắng nghe?', 'Bạn bắt dê bịt mắt nên không nhìn thấy các bạn. Bạn nghe tiếng động để đoán các bạn đang ở đâu.'),
      question('g1-game-3', 'Vì sao vạch chỗ chơi?', 'Vì sao cần vạch chỗ chơi trước?', 'Vạch giúp cả nhóm biết mình được di chuyển đến đâu. Các bạn cùng chơi trong khu vực đã thống nhất.'),
      question('g1-game-4', 'Vì sao đổi lượt?', 'Vì sao cần đổi lượt khi chơi?', 'Đổi lượt giúp các bạn đều có cơ hội chơi và thử các vai khác nhau.'),
    ],
  },
  {
    stationId: 'g1-station-3',
    invitation: 'Em muốn ngắm suối và thác ở Đà Nẵng?',
    label: 'Suối và thác',
    introduction: 'Cùng xem dòng nước, thác và rừng cây ở Suối Tiên. Em có thể chọn một cảnh đẹp để kể lại nhé!',
    questions: [
      question('g1-stream-1', 'Suối và thác khác gì?', 'Suối và thác khác nhau thế nào?', 'Suối là dòng nước chảy. Thác là chỗ nước đổ từ trên cao xuống.'),
      question('g1-stream-2', 'Suối Tiên ở đâu?', 'Suối Tiên trong bài ở đâu?', 'Suối Tiên trong bài ở xã Quế Sơn Trung. Em có thể xem ảnh rừng cây và dòng nước ở điểm khám phá này.'),
      question('g1-stream-1', 'Hai nơi tên Suối Mơ', 'Hai nơi tên Suối Mơ khác nhau ở đâu?', 'Bài giới thiệu một Suối Mơ ở xã Hà Nha và một Suối Mơ ở xã Bà Nà. Em nghe thêm tên xã để phân biệt hai nơi.'),
      question('g1-stream-3', 'Hồ dưới thác', 'Vì sao dưới thác có hồ nước?', 'Ở Suối Tiên, nước từ thác chảy xuống rồi tụ lại thành hồ ở phía dưới.'),
      question('g1-stream-4', 'An toàn khi đi suối', 'Vì sao nước trong vẫn chưa chắc an toàn để xuống chơi?', 'Nước trong vẫn có thể sâu hoặc chảy mạnh. Khi đi tham quan, em hãy ở cùng người lớn và làm theo hướng dẫn tại chỗ.'),
    ],
  },
  {
    stationId: 'g1-station-4',
    invitation: 'Em muốn nghe chuyện về Thành Điện Hải?',
    label: 'Thành Điện Hải',
    introduction: 'Cùng tìm cửa thành, tường và hào để nghe chuyện cha ông bảo vệ quê hương nhé!',
    questions: [
      question('tdh-thanh-co', 'Thành ở đâu?', 'Thành Điện Hải ở đâu?', 'Theo học liệu, Thành Điện Hải ở phường Hải Châu, thành phố Đà Nẵng.'),
      question('tdh-thanh-co', 'Di tích lịch sử là gì?', 'Di tích lịch sử là gì?', 'Di tích lịch sử là nơi còn lưu dấu chuyện đã xảy ra ngày trước. Thành Điện Hải giúp em tìm hiểu câu chuyện cha ông bảo vệ Đà Nẵng.'),
      question('tdh-tuong-thanh-hao', 'Hào thành là gì?', 'Hào thành là gì?', 'Hào thành là phần đất được đào sâu quanh thành. Em thử tìm phần hào trên hình nhé!'),
      question('tdh-tuong-thanh-hao', 'Tường và hào giữ thành', 'Tường cao và hào sâu giúp giữ thành thế nào?', 'Tường cao khó trèo qua. Hào sâu khiến người tấn công khó đến sát tường. Cả hai giúp bảo vệ thành.'),
      question('tdh-dai-bac', 'Hiện vật trong thành', 'Vì sao người ta giữ lại súng thần công trong thành?', 'Súng thần công là hiện vật giúp người xem hình dung câu chuyện chiến đấu bảo vệ quê hương ngày trước.'),
    ],
  },
  {
    stationId: 'g1-station-5',
    invitation: 'Em muốn khám phá món ngon quê hương?',
    label: 'Món ngon quê hương',
    introduction: 'Cùng gọi tên các món quê hương và xem người nấu chuẩn bị một tô mì Quảng nhé!',
    questions: [
      question('g1-food-1', 'Món truyền thống là gì?', 'Món ăn truyền thống là gì?', 'Đó là món được nhiều người nấu và thưởng thức từ đời này sang đời khác. Mì Quảng là một ví dụ trong bài.'),
      question('g1-food-1', 'Món ngon trong bài', 'Ngoài mì Quảng, bài giới thiệu món nào?', 'Bài còn giới thiệu cao lầu, bê thui, bánh đập, cơm gà và nem nướng.'),
      question('g1-food-2', 'Nước dùng là gì?', 'Nước dùng trong tô mì là gì?', 'Nước dùng là phần nước được nấu để chan vào tô. Trong cách nấu ở bài, người nấu dùng xương lợn để nấu nước dùng.'),
      question('g1-food-3', 'Ăn kèm là gì?', 'Ăn kèm nghĩa là gì?', 'Ăn kèm là ăn thêm một món cùng món chính. Ví dụ, em có thể ăn bánh tráng nướng cùng mì Quảng.'),
      question('g1-food-4', 'Hai tô mì khác nhau?', 'Vì sao hai tô mì Quảng có thể trông khác nhau?', 'Mỗi nhà có thể chọn nguyên liệu hoặc bày tô theo cách khác. Tô mì trong bài là một ví dụ.'),
    ],
  },
];

export function getGradeOneQuestions(stationId: string, pointId?: string) {
  const questions = GRADE_ONE_ASSISTANT.find(station => station.stationId === stationId)?.questions ?? [];
  return pointId
    ? [...questions.filter(item => item.pointId === pointId), ...questions.filter(item => item.pointId !== pointId)]
    : questions;
}
