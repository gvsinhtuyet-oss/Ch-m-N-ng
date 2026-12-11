import { GRADE1_CONTENT } from './grade1Content';

export type StudentAssistantPage = 'student-journey' | 'student-passport' | 'student-maps' | 'student-memories' | 'student-profile';

export const GRADE_ONE_PAGE_INTROS: Record<StudentAssistantPage, string> = {
  'student-journey': 'Chào em! Mình là Trợ lý Khám phá. Hôm nay em muốn tìm hiểu điều gì? Chọn một trong 5 trạm bên dưới nhé!',
  'student-passport': 'Đây là nơi em xem lại những dấu mình đã nhận. Em muốn xem hộ chiếu hay tìm một trạm chưa học?',
  'student-maps': 'Em muốn đi đâu tiếp theo? Em có thể nhìn trên bản đồ hoặc để mình gợi ý một trạm mới.',
  'student-memories': 'Em muốn xem lại điều mình đã ghi hay muốn kể thêm một điều em nhớ?',
  'student-profile': 'Đây là trang cá nhân của em. Khi muốn học tiếp, mình có thể đưa em về danh sách trạm nhé!',
};

interface StationGuide {
  explore: string;
  challenge: string;
  challengeLabel: string;
  checkIn: string;
  finish: string;
}

const GUIDES: Record<string, StationGuide> = {
  'g1-station-1': {
    explore: 'Mình sẽ cùng em tìm hiểu nơi em sống, ngôi trường và những cảnh quen trên đường đi học.',
    challenge: 'Em thử nhớ lại các cảnh trên đường đến trường hoặc việc làm để giữ nơi mình sống sạch đẹp nhé!',
    challengeLabel: 'Nhớ lại cảnh trên đường',
    checkIn: 'Trong bài Quê hương em, hình ảnh nào gợi em nhớ đến nơi mình sống? Em có thể kể một cảnh em thấy quen.',
    finish: 'Em có thể kể lại một cảnh quen hoặc thử nhớ xem mình đã học được việc gì để giữ gìn quê hương.',
  },
  'g1-station-2': {
    explore: 'Mình sẽ giúp em tìm hiểu trò kéo co, bịt mắt bắt dê và cách để bạn nào cũng có lượt.',
    challenge: 'Trước khi chọn, em thử nhớ xem từng người có vai gì và cả nhóm cần theo luật nào.',
    challengeLabel: 'Nhớ lại luật chơi',
    checkIn: 'Em thích trò chơi nào trong bài? Em nhớ nhất lúc các bạn phối hợp hay lúc các bạn thay phiên nhau?',
    finish: 'Em thử kể lại một luật chơi mà em muốn cả nhóm cùng làm theo.',
  },
  'g1-station-3': {
    explore: 'Mình sẽ cùng em ngắm rừng cây bên Suối Tiên và tìm hiểu nước suối từ đâu mà có.',
    challenge: 'Em hãy nhìn kỹ cảnh vật trong ảnh và nghe lại đoạn giới thiệu nếu còn phân vân về tên suối hoặc thác.',
    challengeLabel: 'Cách nhìn ảnh con suối',
    checkIn: 'Nếu chọn một tấm ảnh Suối Tiên để kể với người thân, em sẽ chọn rừng cây, dòng thác hay hồ nước?',
    finish: 'Mình có thể cùng em nhớ lại một cảnh ở Suối Tiên hoặc nghe em kể cách giữ gìn dòng suối.',
  },
  'g1-station-4': {
    explore: 'Mình sẽ cùng em tìm cửa thành, tường thành và hào, rồi nghe chuyện cha ông bảo vệ Đà Nẵng.',
    challenge: 'Em thử tìm chi tiết được hỏi trên ảnh. Nếu là chuyện ngày xưa, em có thể nghe lại lời thuyết minh của điểm đó.',
    challengeLabel: 'Cách nhìn hình ngôi thành',
    checkIn: 'Khi xem Thành Điện Hải, em ấn tượng với hình ảnh nào? Em có thể chọn một chi tiết rồi kể lý do em nhớ.',
    finish: 'Em có thể kể lại một dấu tích của ngôi thành hoặc thử một câu đố về điều vừa học.',
  },
  'g1-station-5': {
    explore: 'Mình sẽ cùng em gọi tên các món ngon quê hương và khám phá xem một tô mì Quảng có những gì.',
    challenge: 'Em thử nhớ điểm nào nói về nguyên liệu và điểm nào nói về cách bày món. Đó là hai chỗ có thể xem lại nếu em phân vân.',
    challengeLabel: 'Cách ôn bài về tô mì',
    checkIn: 'Trong bài Món ăn truyền thống, em muốn kể về món nào nhất? Em có thể nói một điều em nhớ về món đó.',
    finish: 'Em có thể chọn một món để kể, hoặc thử một câu đố về món ăn và nguyên liệu vừa học.',
  },
};

export function getGradeOneStationGuide(id: string) {
  return GUIDES[id];
}

export function gradeOneStationWelcome(id: string, title: string) {
  return `Chào em đến với trạm **${title}**! ${GUIDES[id]?.explore ?? 'Mình sẽ cùng em khám phá bài này nhé!'}`;
}

export function getGradeOneReviewQuestion(id: string, title: string) {
  const point = GRADE1_CONTENT.find(station => station.id === id)?.points[0];
  if (!point || point.answers.length < 2) return undefined;
  return {
    id: id + '-review', topicId: id, topic: title,
    question: point.q, answer: point.answers[0], options: [point.answers[1], point.answers[0]],
    correctIndex: 1, explanation: 'Em có thể trở lại điểm khám phá đầu tiên để nghe lại.',
  };
}
