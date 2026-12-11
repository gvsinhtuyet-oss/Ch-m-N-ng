export interface GradeOneQuestionChoice {
  label: string;
  query: string;
}

interface LessonAnswer {
  match: RegExp;
  answer: string;
  choices?: GradeOneQuestionChoice[];
  contextual?: boolean;
}

const STREAM_CHOICES = [
  { label: 'Suối Tiên ở đâu?', query: 'Suối Tiên trong bài ở đâu?' },
  { label: 'Suối Lương ở đâu?', query: 'Suối Lương ở đâu?' },
];
const FOOD_CHOICES = [
  { label: 'Bánh tráng ăn với gì?', query: 'Bánh tráng ăn cùng món gì?' },
  { label: 'Bánh đập trong bài', query: 'Bánh đập có được nhắc trong bài không?' },
];

function entry(match: RegExp, answer: string, choices?: GradeOneQuestionChoice[], contextual?: boolean): LessonAnswer {
  return { match, answer, choices, contextual };
}

// These are intent patterns around lesson facts, not a keyword-to-paragraph shortcut.
// Place requests for a specific property before broader requests about the same subject.
export const GRADE_ONE_TYPED_ANSWERS: Record<string, LessonAnswer[]> = {
  'g1-station-1': [
    entry(/^(?:que huong|noi em o)(?: (?:la|nghia la) (?:gi|the nao))?$/, 'Quê hương là nơi em sống và gắn bó với người thân, ngôi trường và những cảnh vật quen thuộc.'),
    entry(/\b(?:duong (?:den truong|di hoc)|tu nha den truong)\b.*\b(?:nhung gi|gi vay|nhin thay|co gi|ve gi)\b|\b(?:nhin thay|ve) gi\b.*\b(?:duong den truong|duong di hoc)\b/, 'Trên đường đi học, em có thể thấy hàng cây, cửa hàng, chợ hoặc cây cầu. Em có thể kể hoặc vẽ một cảnh em đã nhìn thấy.'),
    entry(/\b(?:ten truong|gioi thieu truong|ke ve truong)\b.*\b(?:the nao|lam sao|gi|noi)\b|\b(?:gioi thieu|ke ve) (?:ngoi )?truong\b/, 'Em có thể nói tên trường rồi kể một điều em nhớ, chẳng hạn cổng trường hoặc sân trường. Em thử bắt đầu bằng “Trường em tên là…” nhé.'),
    entry(/\b(?:lam gi|lam sao|cach nao)\b.*\b(?:san chung|san truong|noi minh song)\b.*\b(?:sach|dep)\b|\b(?:giu|lam) (?:sach|dep)\b.*\b(?:san chung|san truong|noi minh song)\b/, 'Em có thể bỏ giấy và vỏ bánh vào thùng rác, cất đồ chơi sau khi dùng và nhắc bạn cùng giữ sân sạch.'),
  ],
  'g1-station-2': [
    entry(/\b(?:tro choi dan gian|tro dan gian)\b.*\b(?:co gi|gi vay|nhung gi|nhung tro nao|la gi)\b|\bco (?:may|nhung) tro choi dan gian\b/, 'Trò chơi dân gian là trò được mọi người truyền lại. Trong bài có bịt mắt bắt dê, kéo co và nhảy bao bố.'),
    entry(/\b(?:vi sao|tai sao|sao)\b.*\b(?:lang nghe|nghe tieng dong)\b.*\b(?:bat de|bit mat)\b|\b(?:bat de|bit mat)\b.*\b(?:phai nghe|nghe de|lang nghe)\b/, 'Bạn bắt dê không nhìn thấy các bạn vì đã bịt mắt. Bạn nghe tiếng động để đoán các bạn đang ở đâu.'),
    entry(/\bbit mat bat de\b.*\b(?:lam sao|the nao|luat|cach choi|choi sao)\b|\b(?:choi|cach choi|luat)\b.*\bbit mat bat de\b/, 'Một bạn được bịt mắt để bắt dê. Các bạn còn lại di chuyển trong khu vực chơi và tạo tiếng động để bạn bịt mắt lắng nghe. Khi bắt được bạn, cả nhóm đổi lượt theo luật đã thống nhất.'),
    entry(/\b(?:ai|ban nao)\b.*\b(?:duoc bit mat|phai bit mat|lam nguoi bat de)\b/, 'Bạn làm người bắt dê được bịt mắt. Các bạn khác đóng vai dê và di chuyển trong khu vực chơi.'),
    entry(/\bkeo co\b.*\b(?:choi sao|the nao|hai doi|cach choi|choi lam sao)\b|\b(?:choi|cach choi)\b.*\bkeo co\b/, 'Hai đội cùng kéo hai đầu dây. Các bạn trong một đội kéo cùng nhịp để phối hợp với nhau.'),
    entry(/\b(?:doi luot|doi vai|chia luot|thay phien)\b.*\b(?:lam sao|the nao|de lam gi|vi sao|tai sao)\b|\b(?:vi sao|lam sao|sao)\b.*\b(?:doi luot|doi vai|chia luot|thay phien)\b/, 'Các bạn có thể thay phiên nhau. Trong trò bịt mắt bắt dê của bài, bạn vừa bị bắt sẽ làm người bắt dê ở lượt tiếp theo.', undefined, true),
  ],
  'g1-station-3': [
    entry(/\b(?:tong cong|tong so|chinh xac|tat ca|bao nhieu|co may|may con|may dong)\b.*\b(?:suoi|thac)\b|\b(?:suoi|thac)\b.*\b(?:bao nhieu|tong cong|chinh xac|tat ca)\b/, 'Bài học giới thiệu một số suối và thác, như Suối Tiên, Suối Lương, Suối Mơ và thác Hòa Phú Thành. Mình chưa có số lượng chính xác của cả thành phố.', STREAM_CHOICES, true),
    entry(/\bda nang(?: minh)? co (?:nhieu |nhung |mot so )?(?:suoi|thac)\b|^(?:(?:em|minh) )?(?:co nhieu|co nhung|ke ten|vai|mot so)\b.*\b(?:suoi|thac)\b|^(?:suoi|thac) nao (?:dep|noi tieng|co trong bai)(?: (?:khong|o da nang))?$/, 'Có nhé! Bài học giới thiệu Suối Tiên, Suối Lương và hai nơi cùng tên Suối Mơ. Bài còn nhắc đến thác Ồ Ồ và thác Hòa Phú Thành. Em muốn tìm hiểu nơi nào?', STREAM_CHOICES),
    entry(/\bsuoi tien\b.*\b(?:o dau|cho nao|noi nao|xa nao|nam dau|vi tri)\b|\b(?:o dau|xa nao|cho nao)\b.*\bsuoi tien\b/, 'Theo học liệu, Suối Tiên nằm ở xã Quế Sơn Trung. Ở đó có rừng cây, dòng suối và thác nước chảy xuống hồ.'),
    entry(/\bsuoi luong\b.*\b(?:o dau|cho nao|noi nao|phuong nao|nam dau|vi tri)\b|\b(?:o dau|phuong nao|cho nao)\b.*\bsuoi luong\b/, 'Theo học liệu, Suối Lương nằm ở phường Hải Vân.'),
    entry(/\bsuoi mo\b.*\b(?:o dau|cho nao|xa nao|noi nao|may noi|hai noi|khac nhau)\b|\b(?:o dau|xa nao|cho nao)\b.*\bsuoi mo\b/, 'Trong bài có hai nơi cùng tên Suối Mơ: một ở xã Hà Nha và một ở xã Bà Nà. Khi gọi tên, em có thể nói thêm tên xã để phân biệt.'),
    entry(/\bthac hoa phu thanh\b.*\b(?:o dau|xa nao|cho nao|vi tri)\b/, 'Bài học giới thiệu thác Hòa Phú Thành ở xã Hòa Vang.'),
    entry(/\bthac o o\b.*\b(?:o dau|xa nao|cho nao|vi tri)\b/, 'Bài học giới thiệu thác Ồ Ồ ở xã Sơn Cẩm Hà.'),
    entry(/\bthac grang\b.*\b(?:o dau|xa nao|cho nao|vi tri)\b/, 'Bài học giới thiệu thác Grăng ở xã Bến Giằng.'),
    entry(/\bsuoi tien\b.*\b(?:co gi|dep gi|the nao|dac biet|canh gi)\b/, 'Suối Tiên có rừng cây xanh, nước trong và thác chảy xuống hồ. Em có thể chọn một cảnh để kể lại sau khi xem ảnh.'),
    entry(/\b(?:tu dau|o dau ra|tu dau ra|lay nuoc o dau)\b.*\bnuoc suoi\b|\bnuoc suoi\b.*\b(?:tu dau|o dau ra|co tu dau)\b/, 'Một phần nước mưa chảy trên mặt đất vào suối. Một phần ngấm xuống đất rồi có thể chảy ra, góp thêm nước cho suối.'),
  ],
  'g1-station-4': [
    entry(/\b(?:thanh dien hai|dien hai)\b.*\b(?:o dau|phuong nao|cho nao|nam dau|vi tri)\b/, 'Thành Điện Hải nằm ở phường Hải Châu, thành phố Đà Nẵng.'),
    entry(/\b(?:thanh dien hai|dien hai)\b.*\b(?:co gi|dac biet gi|noi tieng gi|la gi)\b/, 'Thành Điện Hải là di tích lịch sử gắn với câu chuyện cha ông bảo vệ Đà Nẵng. Em có thể khám phá cửa thành, hào và những hiện vật được gìn giữ.'),
    entry(/\b(?:hao|hao thanh|ranh quanh thanh)\b.*\b(?:de lam gi|dung lam gi|co tac dung|cong dung|bao ve|de chi)\b/, 'Hào là phần đất được đào sâu bao quanh thành. Hào giúp bảo vệ thành vì người tấn công khó tiến đến sát tường.', undefined, true),
    entry(/\b(?:hao|hao thanh)\b.*\b(?:o dau|cho nao|nam dau)\b/, 'Hào nằm ở bên ngoài tường và bao quanh ngôi thành.', undefined, true),
    entry(/\bnguyen tri phuong\b.*\b(?:la ai|lam gi|co cong gi|giup gi)\b/, 'Nguyễn Tri Phương là một vị tướng thời Nguyễn. Ông chỉ huy quân ta chống cuộc tấn công vào Đà Nẵng.'),
  ],
  'g1-station-5': [
    entry(/\bbanh dap\b.*\b(?:nhac|co trong bai|duoc gioi thieu)\b/, 'Có. Bánh đập là một trong những món ăn quê hương được nhắc trong bài. Món được tìm hiểu kỹ trong trạm là mì Quảng.'),
    entry(/\bbanh trang\b.*\b(?:an voi|an cung|an kem|an chung)\b|\b(?:an voi|an cung|an kem|an chung)\b.*\bbanh trang\b/, 'Trong bài, bánh tráng nướng có thể ăn kèm mì Quảng. Bánh tráng giòn, em có thể nhớ nó như một món ăn kèm riêng.'),
    entry(/\b(?:soi mi quang|mi quang)\b.*\b(?:bot gi|lam (?:bang|tu) (?:gi|gao|bot|chi)|soi (?:bang|tu) gi)\b/, 'Sợi mì Quảng được làm từ bột gạo pha nước. Người làm tráng bột thành lá mì rồi cắt thành sợi.'),
    entry(/\bmi quang\b.*\b(?:co gi|co nhung gi|co nhung thu gi|co mon gi|nguyen lieu|gom nhung gi|cho gi vao)\b|\bnguyen lieu\b.*\bmi quang\b/, 'Tô mì Quảng trong bài có sợi mì, tôm, thịt, trứng và nước dùng. Có thể ăn kèm rau và bánh tráng nướng.'),
    entry(/\bcao lau\b.*\b(?:o dau|cho nao|noi nao|mon cua dau|mon o dau)\b/, 'Cao lầu là món ăn có từ lâu ở Hội An và gắn với đời sống phố cổ.'),
    entry(/\b(?:mon|do an) (?:ngon|truyen thong|que huong)\b.*\b(?:gi|nao|nhung)\b|\b(?:da nang|que huong)\b.*\bco mon\b.*\b(?:gi|nao)\b/, 'Bài giới thiệu mì Quảng, cao lầu, bê thui, bánh đập, cơm gà và nem nướng. Trong đó, em sẽ được khám phá kỹ hơn về mì Quảng.'),
  ],
};

export function gradeOneClarification(stationId: string | undefined, key: string) {
  if (key === 'banh' && (!stationId || stationId === 'g1-station-5')) return {
    choices: FOOD_CHOICES, answer: 'Em muốn hỏi về bánh tráng hay bánh đập?',
  };
  if (/^(?:suoi|con suoi)$/.test(key) && (!stationId || stationId === 'g1-station-3')) return {
    choices: STREAM_CHOICES, answer: 'Em muốn hỏi về Suối Tiên hay Suối Lương?',
  };
  if (/^(?:hao|hao thanh)$/.test(key) && stationId === 'g1-station-4') return {
    choices: [
      { label: 'Hào thành là gì?', query: 'Hào thành là gì?' },
      { label: 'Hào dùng để làm gì?', query: 'Hào dùng để làm gì?' },
    ],
    answer: 'Em muốn biết hào thành là gì hay muốn biết hào giúp giữ thành thế nào?',
  };
  return null;
}
