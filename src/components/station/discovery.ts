import {shelves} from './quickNames';
import {questionsFor} from './knowledge';

export const places = [
 ['Nam Ô','Ở Nam Ô, sông Cu Đê đổ ra biển. Bên bờ có ghềnh đá. Người dân nơi đây còn làm nước mắm. Em thử kể một món ăn nhà mình dùng với nước mắm nhé!','Sông nào gặp biển ở Nam Ô?','Sông Cu Đê'],
 ['Mân Thái','Ở Mân Thái, khi trời vừa sáng, thuyền về bờ, người mua và người bán gặp nhau ở chợ cá. Nếu đứng bên bờ biển lúc ấy, em nghĩ mình sẽ nghe thấy những âm thanh gì?','Chợ cá trong câu chuyện họp vào lúc nào?','Lúc bình minh'],
 ['Non Nước','Tên Non Nước vừa gợi nhớ một bãi biển vừa gợi nhớ làng nghề dưới chân núi Ngũ Hành Sơn. Những người thợ nơi đây khéo léo làm ra các sản phẩm từ đá.','Người thợ làng Non Nước dùng vật liệu gì?','Đá'],
 ['Mỹ An','Mỹ An là một bãi biển công cộng trên đường Võ Nguyên Giáp. Em hãy tưởng tượng mình cùng bạn đi dạo trên bãi cát. Em sẽ làm gì để giữ bờ biển sạch đẹp?','Nếu mang đồ ăn đến biển, em sẽ làm gì với vỏ bánh?','Bỏ vào thùng rác hoặc mang về.'],
 ['Phạm Văn Đồng','Bãi biển Phạm Văn Đồng nằm trên đường Võ Nguyên Giáp, cùng tên đường với bãi biển Mỹ An. Khi hẹn nhau đi biển, em cần nói rõ tên bãi biển để mọi người dễ tìm.','Chỉ nói tên đường đã đủ biết em đang kể về bãi biển nào chưa?','Chưa, vì nhiều bãi biển cùng nằm trên một con đường.']
];
export const norm = (s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
export function seaAnswer(input:string){
 const q=norm(input);
 if (/^(em (da )?(di|den)|em thich|em da tung den) (bai )?bien (my khe|an bang|man thai|my an|nam o|non nuoc|pham van dong|cua dai)( roi)?$/.test(q))
   return 'Em nhớ nhất điều gì ở bãi biển ấy? Em thử kể bằng một câu bắt đầu với “Em nhớ nhất…” nhé!';
 if (/^(da nang (con )?co (nhung |nhieu |cac )?(bai )?bien( nao| khong| ko| nua)*|con (nhung )?(bai )?bien nao( nua)?( o da nang)?|ke ten cac bai bien o da nang)$/.test(q))
   return 'Ngoài Mỹ Khê, em có thể tìm hiểu biển Nam Ô, Mân Thái, Non Nước, Mỹ An và Phạm Văn Đồng. Em muốn nghe về nơi nào?';
 if (/^(bai )?bien nao co (ghenh )?da( dep)?$/.test(q)) return places[0][1];
 if (/^(o dau co cho ca|bien nao co cho ca)( binh minh)?$/.test(q)) return places[1][1];
 return places.find(([name])=>new RegExp('^(em muon (biet ve |tim hieu |kham pha )?|gioi thieu |ke ve )?(bai )?(bien )?'+norm(name)+'( co gi( hay| thu vi| dep)?| thi sao)?$').test(q))?.[1];
}

type Entry = [question:string, explanation:string, task:string, links:string[]];
// Each link selects one short fact, never a challenge or progress record.
export const themes:Record<string,Entry> = {
'g3-station-1':['Vì sao biển có sóng?','Gió thổi trên mặt biển truyền năng lượng cho nước, tạo ra nhiều con sóng mà em thấy ở bờ.','Em hãy tả một âm thanh và một chuyển động trên biển.',['g3-station-5:1','g3-station-4:2','g2-station-2:2']],
'g3-station-2':['Vì sao có đường mang tên danh nhân?','Đặt tên đường theo tên người có công là một cách để mọi người nhớ đến họ.','Nếu làm tấm biển giới thiệu một danh nhân, em sẽ chọn kể việc gì?',['g2-station-3:3','g1-station-4:4','g5-ky-anh-me-nhu:5']],
'g3-station-3':['Làm sao tìm hiểu văn hóa của bạn?','Em có thể hỏi bạn về một ngày hội mà bạn thích. Hãy lắng nghe và tôn trọng nếu bạn chưa muốn kể.','Đặt một câu hỏi lịch sự về một ngày hội.',['g2-station-5:3','g1-station-2:4','g5-lua-ma-chau:4']],
'g3-station-4':['Nước mắm và cá khô khác nhau thế nào?','Nước mắm là phần nước thu được từ cá ủ với muối. Cá khô vẫn là cá, đã được làm giảm lượng nước.','Em thử giới thiệu một món ăn có dùng nước mắm.',['g1-station-5:2','g3-station-5:4','g4-station-3:4']],
'g3-station-5':['Vì sao thuyền thúng nổi được?','Lòng thúng rộng, rỗng và giữ nước ở ngoài. Khi thúng chìm một phần, nước đẩy thúng lên. Lực đẩy cân bằng với trọng lượng thì thúng nổi.','Vẽ một chiếc thúng và chỉ ra phần cần chống thấm.',['g3-station-1:1','g2-station-1:3','g4-thu-bon-hon-kem:2']],
'g2-station-1':['Dệt chiếu và dệt lụa giống nhau ở đâu?','Người thợ đều đan các sợi dọc và ngang vào nhau. Chiếu và lụa dùng nguyên liệu khác nhau.','Nói một câu giới thiệu đồ dùng được dệt trong nhà em.',['g5-lua-ma-chau:3','g3-station-5:2','g2-station-4:5']],
'g2-station-2':['Đảo và bán đảo khác nhau thế nào?','Đảo có nước bao quanh. Bán đảo có một phần nối với đất liền. Em thử vẽ hai hình để so sánh nhé!','Chỉ trên hình phần nối Sơn Trà với đất liền.',['g3-station-1:2','g1-station-3:2','g4-station-1:4']],
'g2-station-3':['Nhà lưu niệm là gì?','Đó là nơi lưu giữ những đồ vật, hình ảnh và câu chuyện giúp ta nhớ về một người hoặc một sự kiện.','Nếu được chọn một hiện vật để kể chuyện, em sẽ chọn gì?',['g3-station-2:2','g1-station-4:4','g2-station-4:3']],
'g2-station-4':['Phố cổ là gì?','Đó là khu phố còn giữ được nhiều dấu tích xưa như nếp nhà, mái ngói và đường phố.','Em hãy mời một người bạn đến Hội An bằng hai câu.',['g4-thu-bon-hon-kem:2','g5-lua-ma-chau:5','g4-station-2:5']],
'g2-station-5':['Phần lễ và phần hội khác nhau thế nào?','Phần lễ thường trang nghiêm để bày tỏ lòng thành kính. Phần hội thường có trò chơi, biểu diễn và sinh hoạt chung.','Chọn một trò chơi cho ngày hội lớp và nêu lí do.',['g1-station-2:1','g3-station-3:2','g2-station-4:4']],
'g1-station-1':['Quê hương là gì?','Đó là nơi em gắn bó và thương nhớ. Có thể đó là nơi em sinh ra hoặc lớn lên.','Em thích nhất cảnh nào ở quê mình?',['g1-station-3:2','g3-station-1:1','g2-station-4:2']],
'g1-station-2':['Kéo co chơi thế nào?','Hai đội cùng nắm dây. Khi có hiệu lệnh, mỗi đội cùng kéo dây về phía mình.','Hãy nói một lời cổ vũ bạn.',['g2-station-5:3','g1-station-1:2','g3-station-3:4']],
'g1-station-3':['Suối và thác khác nhau thế nào?','Suối là dòng nước nhỏ. Khi nước đổ từ chỗ cao xuống chỗ thấp, em có thể thấy thác.','Em thử bắt chước tiếng nước chảy nhé!',['g4-thu-bon-hon-kem:3','g3-station-1:1','g2-station-2:4']],
'g1-station-4':['Vì sao thành có hào?','Hào là rãnh sâu quanh thành. Hào giúp người giữ thành ngăn người lạ tiến vào.','Em hãy vẽ một cổng thành.',['g2-station-3:1','g3-station-2:1','g5-station-3:4']],
'g1-station-5':['Bánh tráng làm từ gì?','Nhiều loại bánh tráng làm từ bột gạo. Người làm bánh tráng bột thành lớp mỏng rồi đem hấp.','Em thích ăn bánh tráng với gì?',['g2-station-4:6','g3-station-4:2','g1-station-1:4']],
'g4-station-1':['Vì sao bản đồ cần chú giải?','Chú giải giải thích các màu và kí hiệu. Cùng một màu có thể mang nghĩa khác nhau trên hai bản đồ.','Vẽ bản đồ tưởng tượng có sông, núi và ba kí hiệu.',['g4-thu-bon-hon-kem:1','g5-station-3:1','g2-station-2:1']],
'g4-station-2':['Phù điêu là gì?','Là hình được tạo nổi trên một mặt nền. Khi nhìn nghiêng, em dễ nhận ra phần nhô lên.','Hãy mô tả một hoa văn mà không chạm tay vào hiện vật.',['g5-station-4:3','g4-station-4:2','g2-station-4:3']],
'g4-station-3':['Một sản phẩm đến tay em bằng cách nào?','Sau khi sản xuất, hàng có thể được đóng gói, vận chuyển rồi bán ở cửa hàng. Mỗi khâu cần những người làm nghề khác nhau.','Kể hành trình một chai nước mắm từ làng nghề đến bữa cơm.',['g3-station-4:3','g2-station-4:6','g5-lua-ma-chau:5']],
'g4-thu-bon-hon-kem':['Cửa sông là gì?','Là nơi dòng sông đổ vào biển, hồ hoặc một dòng nước lớn khác. Ở cửa sông ven biển, nước ngọt và nước mặn có thể hòa vào nhau.','Vẽ mũi tên chỉ hướng nước chảy từ miền núi ra biển.',['g1-station-3:3','g3-station-4:1','g4-station-1:3']],
'g4-station-4':['Vì sao chuông phát ra tiếng?','Khi bị gõ, thành chuông rung. Không khí xung quanh cũng dao động, truyền âm đến tai ta.','So sánh cách tạo hình chuông đồng và bình gốm.',['g2-station-4:5','g5-station-4:4','g3-station-3:2']],
'g5-ky-anh-me-nhu':['Làm sao kể chuyện lịch sử chính xác?','Hãy đối chiếu tên người, thời gian và địa điểm trên bảng giới thiệu với tài liệu của di tích. Tách cảm nghĩ riêng khỏi sự kiện.','Viết hai câu kể sự kiện và một câu tri ân.',['g1-station-4:4','g2-station-3:4','g3-station-2:4']],
'g5-station-3':['Đèo và hầm khác nhau thế nào?','Đường đèo vượt qua vùng núi, thường uốn theo sườn núi. Đường hầm đi xuyên qua khối núi.','Vẽ hai tuyến đường qua núi và nêu sự khác biệt.',['g4-station-1:2','g5-station-4:2','g5-station-5:2']],
'g5-station-4':['Ma nhai là gì?','Đó là văn bản khắc trên vách đá tự nhiên. Qua chữ khắc, ta có thể tìm hiểu người xưa đã đến và viết gì về nơi này.','Viết lời nhắn giúp bạn hiểu vì sao không nên khắc tên lên đá.',['g4-station-2:3','g4-thu-bon-hon-kem:3','g5-station-3:5']],
'g5-lua-ma-chau':['Tơ và lụa khác nhau thế nào?','Tơ là sợi được lấy từ kén tằm. Lụa là vải được dệt từ sợi tơ.','Viết chú thích cho ba hình kén tằm, sợi tơ và tấm lụa.',['g2-station-1:3','g3-station-3:2','g4-station-3:1']],
'g5-station-5':['Vì sao giữ rừng cũng là giữ sâm?','Tán cây che bớt nắng và giúp giữ ẩm. Mất rừng làm thay đổi môi trường sống của sâm Ngọc Linh.','Dùng ba từ tán rừng, độ ẩm và cây sâm để giải thích mối liên hệ.',['g5-station-3:3','g4-station-1:4','g2-station-2:5']]
};

export function discoveryAnswer(id:string, input:string) {
  const q = norm(input).replace(/^(cho em hoi |ban oi |co oi )/,'').replace(/ (a|nhi|vay|the)$/,'');
  const theme = themes[id];
  if (!theme) return;
  if (q === norm(theme[0]).replace(/^vi sao /,'tai sao ') || q === norm(theme[0])) return theme[1];
  if (q === 'goi y cho em ke' || q === 'em ke gi') return theme[2];
  const canonical = (text:string) => norm(text).replace(/ (a|nhi|vay|the)$/, '').replace(/^tai sao /,'vi sao ').replace(/\bko\b/g,'khong');
  const match = questionsFor(id).find(card=>canonical(card.q)===canonical(q));
  if (match) return match.a;
  if (id==='g1-station-3') {
    const groups=shelves[id];
    if (/^(?:da nang (?:con )?co (?:nhieu |nhung )?suoi(?: nao| ko| khong| nua)*|ke ten (?:cac |mot so )?suoi(?: o da nang)?|con suoi nao nua)$/.test(q))
      return 'Có nhiều suối lắm! Em có thể tìm Suối Hoa, Suối Lương, suối Nà Nghệ, suối Mơ Loong và suối Vũng Bọt. Em mở “Tên và ảnh” để nghe thêm nhé!';
    if (/^(?:con |ke ten |da nang co )?(?:nhung |cac )?thac(?: nao| nua| o da nang)*$/.test(q))
      return 'Em thử tìm '+groups[6][1].slice(0,5).join(', ')+'. Còn nhiều tên khác ở mục “Tên và ảnh” nhé!';
    if (/^(?:co |da nang co )?suoi (?:nuoc )?nong(?: nao| khong| ko| o da nang)*$/.test(q))
      return 'Em có thể tìm hiểu '+groups[2][1].join(', ')+'.';
  }
  if (id === 'g3-station-1') return seaAnswer(q);
}

type Source = {id:string; hotspots:{titleVi:string; keyFactVi?:string; image?:string}[]};
export function connections(id:string, catalog:Source[]) {
  return (themes[id]?.[3] || []).flatMap(ref=>{
    const [target, number] = ref.split(':');
    const point = catalog.find(s=>s.id===target)?.hotspots[Number(number)-1];
    return point?.keyFactVi ? [{ ...point, label:point.titleVi.replace(/^\d+[.)]\s*/,''), ref }] : [];
  });
}
