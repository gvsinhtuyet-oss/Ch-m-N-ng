import {isDiscoveryGuideRequest} from '../../services/DiscoveryAssistant';
import type { GradeOneQuestionChoice } from '../../data/grade1AssistantQuestions';
import { GRADE_ONE_PAGE_INTROS, getGradeOneReviewQuestion, getGradeOneStationGuide, gradeOneStationWelcome, type StudentAssistantPage } from '../../data/grade1AssistantNavigation';
import { progressService } from '../../services/ProgressService';
import { unlockedStage } from '../../features/stations/stageAccess';
import { coachGradeOneWriting, startGradeOneWriting, type WritingState } from '../../services/GradeOneWritingCoach';
import { getGradeOneExtension } from '../../data/grade1AssistantExtension';
import { GRADE_ONE_ASSISTANT, getGradeOneQuestions } from '../../data/grade1Assistant';
import {staffAssistantAnswer,type StaffAssistantPage} from '../../services/StaffAssistantAnswers';
import {isExperienceMode} from '../../services/ExperienceMode';
import {audioService} from '../../services/AudioService';
import {constrainAssistantPosition, type AssistantPosition} from '../../utils/assistantPosition';
import React, { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { ChevronRight, MapPin, Send, MoreHorizontal, Plus, X, Volume2, Square } from 'lucide-react';
import {detectLearningTask,type PracticeQuestion,type LearningTask} from '../../services/AssistantLearningEngine';
import {AssistantPracticeCard} from './AssistantPracticeCard';
const EffectivenessPanel = lazy(() => import('./AssistantEffectivenessPanel'));
import { gddpService, type GddpCatalog } from '../../services/GddpService';
import { bundledGddpCatalog } from '../../services/GddpBundledCatalog';
import { searchTeacherLessons, type TeacherLessonHit } from '../../services/TeacherLessonSearch';
const TeacherLessonPanel = lazy(() => import('../../features/teacher/TeacherAssistantLessonPanel'));

import { ALL_25_STATIONS } from '../../data/allStations';
import { ExplorationHotspot, Station } from '../../types';
import {
  childSafetyResponse, retrieveDanangAssistantAnswer,
} from '../../services/DanangAssistantRetrievalService';

// Keep this rule with its consumer: incremental sync can serve a legacy helper.
// Importing a newly added helper export would prevent this entire module loading.
const compactPosition = (width:number,height:number,stage?:number):AssistantPosition =>
  width < 1024
    ? stage===2 ? {x:8,y:Math.max(8,height-144)} : {x:64,y:10}
    : {x:stage===2 ? 12 : Math.max(4,(width-48)/2),y:Math.max(4,height-56)};

interface Props {
  station?: Station | null;
  hotspot?: ExplorationHotspot | null;
  compactGame?: boolean;
  docked?: boolean;
  hideLauncher?: boolean;
  audience?: 'student' | 'teacher' | 'admin';
  openRequestId?: number;
  stage?: number;
  storageScope?: string;
  currentGrade?: number;
  onOpenTeacherStation?: (station: Station) => void;
  onOpenStudentStation?: (station: Station, initialStage?: 1 | 2 | 3 | 4) => void;
  studentPage?: StudentAssistantPage;
  studentId?: string;
  onStudentNavigate?: (page: StudentAssistantPage) => void;
  onStudentReviewStation?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'student';
  text: string;
  choices?: GradeOneQuestionChoice[];
  canExpand?: boolean;
  relatedStationTitle?: string;
  sources?: {label:string;url?:string}[];
  teachingExample?: string;
  followUp?: string;
  ai?: boolean;
  adminPage?:StaffAssistantPage;
  task?: LearningTask;
  practice?: PracticeQuestion;
  pendingTask?: LearningTask;
  topic?: string;
  found?: boolean;
  lessons?: TeacherLessonHit[];
  lessonCatalog?: GddpCatalog;
  catalogSource?: string;
}

const WELCOME =
  'Chào em! Mình là Trợ lý Khám phá. Hôm nay em muốn tìm hiểu điều gì?';

const STUDENT_EXPANSION_NOTICE = 'Em có thể hỏi bao nhiêu câu cũng được trong kho kiến thức. Lớp 1 chưa dùng AI trực tuyến.';

export function assistantAiLimitNotice(status: number, error?: unknown) {
  if (status !== 429) return null;
  const hourlyLimit = typeof error === 'string' ? error.match(/^Đã đạt (\d+) lượt AI mở rộng trong giờ này\./) : null;
  return hourlyLimit
    ? `Đã dùng hết ${hourlyLimit[1]} lượt AI trong giờ này. Thầy cô có thể hỏi tiếp bằng kho kiến thức hoặc thử lại vào giờ sau.`
    : 'AI mở rộng đang bận. Thầy cô vẫn có thể dùng kho kiến thức và thử AI sau.';
}

const MAX_VISIBLE_MESSAGES = 10;

// Do not retain private details in pupil chat bubbles, screenshots or
// the in-memory turn history. Question processing remains entirely local.
export function maskStudentPrivateQuestion(question:string):string {
 const normalized=question.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 if(/\b(?:dia chi nha|so dien thoai|so di dong|mat khau|password|ma otp|can cuoc|cccd|ten that cua em|ten day du cua em|ten cua em la|em ten la|ho va ten)\b/.test(normalized)
   || /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(question)
   || /(?:^|\D)(?:\+84|0)\d{9,10}(?:\D|$)/.test(question))
  return 'Em đã nhập thông tin riêng tư (đã ẩn để bảo vệ em).';
 return question;
}

export interface AssistantSuggestion {
  label:string;
  query:string;
  invitationStationId?: string;
  draft?:boolean;
  adminPage?:'assistant-qa'|'effectiveness'|'reports'|'content'|'theme';
}
/** Friendly labels, explicit source-grounded queries; admin actions open real pages. */
export function buildAssistantFollowUps({audience,stage,topic,stationTitle,hotspotTitle,unknown=false}:{
 audience:'student'|'teacher'|'admin';stage?:number;topic?:string;stationTitle?:string;hotspotTitle?:string;unknown?:boolean;
}):AssistantSuggestion[]{
 if(audience==='admin')return [
  {label:'Có câu nào cần kiểm tra lại không?',query:'',adminPage:'assistant-qa'},
  {label:'Việc học đang hiệu quả ra sao?',query:'',adminPage:'effectiveness'},
  {label:'Xem kết quả từng lớp nhé!',query:'',adminPage:'reports'},
 ];
 if(audience==='student'&&stage===2)return [
  {label:'Cho em một gợi ý nhé!',query:'Em nên quan sát gì?'},
  {label:'Em xem lại ở đâu nhỉ?',query:'Em ôn lại bài ở đâu?'},
  {label:'Nếu em chưa chắc thì sao?',query:'Nếu phân vân thì làm gì?'},
 ];
 const clean=(x?:string)=>x?.replace(/^\d+[.)]\s*/,'').replace(/\s+/g,' ').trim().slice(0,90)||'';
 const focus=clean(unknown?undefined:topic)||clean(hotspotTitle)||clean(stationTitle);
 if(audience==='teacher')return focus?[
  {label:'Gợi ý vài câu hỏi cho lớp nhé!',query:'Tạo 3 câu hỏi kèm đáp án về '+focus},
  {label:'Bài này dạy sao cho thú vị?',query:'Gợi ý hoạt động 5 phút về '+focus},
  {label:'Giải thích đơn giản hơn được không?',query:'Nói dễ hiểu hơn về '+focus},
 ]:[
  {label:'Soạn vài câu hỏi về Hội An nhé!',query:'Tạo 3 câu hỏi kèm đáp án về Hội An'},
  {label:'Có hoạt động nào về san hô không?',query:'Gợi ý hoạt động 5 phút về bảo vệ san hô cho học sinh lớp 2'},
  {label:'Giải thích vòng tuần hoàn nước nhé!',query:'Vòng tuần hoàn nước là gì?'},
 ];
 if(stage===1&&stationTitle&&!topic&&!unknown)return [
  {label:'Nơi ni có chi hay vậy?',query:'Nơi ni có chi đặc biệt?'},
  {label:'Kể em nghe thêm đi!',query:'Nói dễ hiểu hơn về '+focus},
  {label:'Đố em một câu nhé!',query:'Hỏi em một câu để kiểm tra về '+focus},
 ];
 if(focus)return stage===3||stage===4?[
  {label:'Em còn nhớ gì nhỉ?',query:'Hỏi em một câu để kiểm tra về '+focus},
  {label:'Kể em nghe thêm đi!',query:'Nói dễ hiểu hơn về '+focus},
  {label:'Em giúp gì được cho quê hương?',query:'Em nên làm gì để giữ gìn quê hương?'},
 ]:[
  {label:'Kể em nghe thêm đi!',query:'Nói dễ hiểu hơn về '+focus},
  {label:'Cho em một ví dụ nhé!',query:'Cho ví dụ về '+focus},
  {label:'Đố em một câu nhé!',query:'Hỏi em một câu để kiểm tra về '+focus},
 ];
 return [
  {label:'Chào bạn, mình trò chuyện nhé!',query:'Chào bạn, mình muốn trò chuyện một chút!'},
  {label:'San hô là con vật à?',query:'San hô là động vật hay thực vật?'},
  {label:'Đà Nẵng có làng nghề gì nhỉ?',query:'Đà Nẵng có làng nghề gì?'},
 ];
}

const SimpleBold: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**')
          ? <strong key={index}>{part.slice(2, -2)}</strong>
          : <React.Fragment key={index}>{part}</React.Fragment>
      )}
    </>
  );
};

const AssistantEmblem=({className}:{className?:string})=>(
  <svg aria-hidden="true" viewBox="0 0 64 64" className={className} fill="none">
    <path d="M48 32a18 18 0 0 1-18 18h-6l-12 6 3-13a18 18 0 1 1 33-11Z" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="23" cy="32" r="2" fill="currentColor"/><circle cx="30" cy="32" r="2" fill="currentColor"/><circle cx="37" cy="32" r="2" fill="currentColor"/>
    <path d="m47 7 2.8 8.2L58 18l-8.2 2.8L47 29l-2.8-8.2L36 18l8.2-2.8Z" fill="#ffe093" stroke="#0891b2" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>
);

export const DanangAssistantChat: React.FC<Props> = ({ station = null, hotspot = null, compactGame = false, docked = false, hideLauncher = false, audience = 'student', stage, currentGrade, onOpenTeacherStation, onOpenStudentStation, studentPage, studentId, onStudentNavigate, onStudentReviewStation, storageScope = '', openRequestId = 0 }) => {
  const isTeacher = audience !== 'student';
  const isAdmin = audience === 'admin';
  const gradeOne = audience === 'student' && (station?.grade ?? currentGrade) === 1;
  const onGradeOneHome = gradeOne && !station && Boolean(onOpenStudentStation) && (!studentPage || studentPage === 'student-journey');
  const gradeOneChallenge = gradeOne && stage === 2;
  const stationGuide = station ? getGradeOneStationGuide(station.id) : undefined;
  const gradeOneWelcome = gradeOneChallenge ? stationGuide?.challenge ?? 'Em đang ở chặng Thử thách. Mình sẽ giúp em nhớ lại chỗ cần quan sát.'
    : station ? gradeOneStationWelcome(station.id, station.titleVi)
    : GRADE_ONE_PAGE_INTROS[studentPage ?? 'student-journey'];
  const welcome = gradeOne ? gradeOneWelcome : isAdmin ? isExperienceMode()?'Chào anh/chị! Mình hỗ trợ báo cáo số liệu giả định, xem kết quả lớp và kiểm định chatbot trong không gian trải nghiệm.':'Chào anh/chị! Mình có thể giúp tìm các mục quản trị, kiểm định trợ lý và xem báo cáo đã xác thực.' : isTeacher ? 'Chào thầy/cô! Em hỗ trợ tìm học liệu và gợi ý hoạt động dạy học.' : station
    ? `Chào em! Mình cùng khám phá **${station.titleVi}** nhé. Em muốn hỏi điều gì trong bài?`
    : WELCOME;
  const [open, setOpen] = useState(false);
  // Header/station shortcuts can be tapped before this lazy-loaded module mounts.
  // The parent keeps the request ID, so the first tap is not lost on slow networks.
  useEffect(() => { if (openRequestId > 0) setOpen(true); }, [openRequestId]);
  const [progressRevision, setProgressRevision] = useState(0);
  useEffect(() => {
    if (!gradeOne || !studentId) return;
    const refresh = () => setProgressRevision(value => value + 1);
    window.addEventListener('cham-progress-changed', refresh);
    return () => window.removeEventListener('cham-progress-changed', refresh);
  }, [gradeOne, studentId]);
  const studentProgress = useMemo(() => gradeOne && studentId
    ? ALL_25_STATIONS.filter(item => item.grade === 1).map(item => ({ station: item, progress: progressService.getStationProgress(studentId, item.id) }))
    : [], [gradeOne, studentId, progressRevision]);
  const complete = studentProgress.some(item => item.station.id === station?.id && (item.progress.stationCompleted || item.progress.stampReceived));
  const resume = studentProgress.filter(({progress}) => !(progress.stationCompleted || progress.stampReceived)
    && (progress.exploredHotspotIds.length || progress.stage1Completed || progress.stage2Completed || progress.stage3Completed))
    .sort((a,b) => String(b.progress.lastVisitedAt ?? '').localeCompare(String(a.progress.lastVisitedAt ?? '')))[0];
  const nextStation = studentProgress.find(item => !(item.progress.stationCompleted || item.progress.stampReceived));
  const [showSuggestions,setShowSuggestions]=useState(true);
  const [showGradeOneExtension, setShowGradeOneExtension] = useState(false);
  const [writing, setWriting] = useState<WritingState | null>(null);
  const panelRef=useRef<HTMLElement|null>(null);
  const launcherRef=useRef<HTMLDivElement|null>(null);
  const inputRef=useRef<HTMLTextAreaElement|null>(null);
  const menuRef=useRef<HTMLDetailsElement|null>(null);
  useEffect(()=>{
    const openFromLesson=()=>setOpen(true);
    window.addEventListener('cham-open-assistant',openFromLesson);
    return()=>window.removeEventListener('cham-open-assistant',openFromLesson);
  },[]);
  const [input, setInput] = useState('');
  const [copiedMessage,setCopiedMessage]=useState('');
  const [copyError,setCopyError]=useState('');
  const [spokenMessageId,setSpokenMessageId]=useState<string|null>(null);
  const [speechError,setSpeechError]=useState('');
  const ownSpeechActive=useRef(false);
  useEffect(()=>()=>{if(ownSpeechActive.current)audioService.stopNarration();},[]);
  const practiceCounts=useRef<Record<string,number>>({});
  const [measurementOpen,setMeasurementOpen]=useState(false);
  const [measurementMounted,setMeasurementMounted]=useState(false);
  const [lessonPanel, setLessonPanel] = useState<{recordId: string; catalog: GddpCatalog; source: string} | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const lookupLock = useRef(false);
  const chatEpoch = useRef(0);
  const catalogRequest = useRef<Promise<{catalog:GddpCatalog;source:string}> | null>(null);
  const loadLessonCatalog = () => {
    if (!catalogRequest.current) catalogRequest.current = gddpService.publicCatalog().then(data => {
      const fallback = !data.records?.length && !data.published;
      return {catalog: fallback ? bundledGddpCatalog : data, source: fallback ? 'Danh mục cài sẵn — cần đối chiếu với kế hoạch đang dùng.' : data.published ? 'Danh mục do Admin xuất bản.' : 'Danh mục nguồn — cần đối chiếu với kế hoạch đang dùng.'};
    }).catch(() => ({catalog:bundledGddpCatalog, source:'Danh mục cài sẵn — chưa tải được bản mới từ máy chủ.'}));
    return catalogRequest.current;
  };
  useEffect(() => { if (isTeacher && open) void loadLessonCatalog(); }, [isTeacher, open]);
  useEffect(() => { if (!isTeacher) {setLessonPanel(null);catalogRequest.current=null;} }, [isTeacher]);
  const [aiAvailable,setAiAvailable]=useState(false);
  const [aiBusy,setAiBusy]=useState(false);
  const activeAi=useRef<AbortController|null>(null);
  const aiLock=useRef(false);
  useEffect(()=>()=>activeAi.current?.abort(),[]);
  useEffect(()=>{
    if(isExperienceMode()){setAiAvailable(false);return;}
    if(!isTeacher||!open){if(!isTeacher)setAiAvailable(false);return;}
    const controller=new AbortController();
    fetch('/api/education-assistant',{credentials:'same-origin',signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setAiAvailable(data?.available===true);})
      .catch(()=>{});
    return()=>controller.abort();
  },[isTeacher,open]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', text: welcome },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(() => ({width: window.innerWidth, height: window.innerHeight}));
  const [launcherPosition, setLauncherPosition] = useState<AssistantPosition>(() =>
    constrainAssistantPosition({x: window.innerWidth - 172, y: window.innerHeight - 140}, window.innerWidth, window.innerHeight));
  const drag = useRef<{pointerId:number;startX:number;startY:number;origin:AssistantPosition} | null>(null);
  const suppressClick = useRef(false);
  const previousPosition = useRef<AssistantPosition|null>(null);
  useEffect(() => {
    if (docked) setLauncherPosition(constrainAssistantPosition(
      {x:viewport.width - 172, y:viewport.height - 130}, viewport.width, viewport.height));
  }, [docked, viewport.width, viewport.height]);
  useEffect(() => {
    if (compactGame) {
      setLauncherPosition(position => {
        previousPosition.current ||= position;
        return compactPosition(window.innerWidth,window.innerHeight,stage);
      });
    } else if (previousPosition.current) {
      setLauncherPosition(previousPosition.current);
      previousPosition.current = null;
    }
  }, [compactGame, stage]);

  useEffect(() => {
    const resize = () => {
      const width = window.innerWidth;
      const height = window.visualViewport?.height || window.innerHeight;
      setViewport({width, height});
      setLauncherPosition(position => constrainAssistantPosition(position, width, height));
    };
    resize();
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [open]);

  useEffect(()=>{
    if(!open)return;
    const dismiss=(event:PointerEvent)=>{
      if(event.button!==0)return;
      if(panelRef.current?.contains(event.target as Node)){
        if(menuRef.current&&!menuRef.current.contains(event.target as Node))menuRef.current.open=false;
        return;
      }
      if(launcherRef.current?.contains(event.target as Node))return;
      setOpen(false);
    };
    document.addEventListener('pointerdown',dismiss,true);
    panelRef.current?.focus({preventScroll:true});
    return()=>document.removeEventListener('pointerdown',dismiss,true);
  },[open]);

  const mobile=viewport.width<1024;
  const panelHeight=Math.min(mobile?viewport.height*.82:viewport.height*.78,mobile?680:620,viewport.height-24);
  const panelWidth=Math.min(420,viewport.width-24);
  const panelLeft=mobile?12:Math.max(12,Math.min(launcherPosition.x,viewport.width-panelWidth-12));
  const panelTop=mobile?Math.max(12,viewport.height-panelHeight-12):Math.max(12,Math.min(
    launcherPosition.y>viewport.height/2?launcherPosition.y-panelHeight-16:launcherPosition.y+(compactGame?58:122),
    viewport.height-panelHeight-12));


  useEffect(() => {
    activeAi.current?.abort();
    activeAi.current=null;
    aiLock.current=false;
    setAiBusy(false);
    chatEpoch.current++;
    lookupLock.current=false;
    setLookupBusy(false);
    setLessonPanel(null);
    practiceCounts.current={};setShowSuggestions(true);setShowGradeOneExtension(false);setWriting(null);
    if(ownSpeechActive.current){ownSpeechActive.current=false;audioService.stopNarration();setSpokenMessageId(null);}
    setMessages([{ id: 'welcome', role: 'assistant', text: welcome }]);
    setInput('');
    return()=>{chatEpoch.current++;};
  }, [station?.id, welcome, storageScope, currentGrade, stage]);

  useEffect(() => {
    if (open && messages.length > 1) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, open, showSuggestions]);

  const context = useMemo(() => ({ station, hotspot, stations: ALL_25_STATIONS, audience:audience==='admin'?'teacher' as const:audience, stage, grade:currentGrade || station?.grade }), [station, hotspot, audience, stage, currentGrade]);
  const latestAnswer=messages.filter(m=>m.role==='assistant'&&m.id!=='welcome').slice(-1)[0];
  const canShowExtension = gradeOne && Boolean(station) && stage !== 2;
  const extensionVisible = canShowExtension && showGradeOneExtension;
  const writingPrompt = canShowExtension && station ? startGradeOneWriting(station.id) : null;
  const writingActive = Boolean(writingPrompt && writing);
  const suggestedPrompts: AssistantSuggestion[] = gradeOne && stage !== 2
    ? station
      ? extensionVisible
        ? getGradeOneExtension(station.id, hotspot?.id)
        : getGradeOneQuestions(station.id, hotspot?.id)
      : GRADE_ONE_ASSISTANT.map(card => ({
          label: card.label, query: card.invitation, invitationStationId: card.stationId,
        }))
    : gradeOneChallenge && stationGuide ? [
        { label: stationGuide.challengeLabel, query: 'Em nên quan sát gì?' },
        { label: 'Tìm chỗ xem lại', query: 'Em ôn lại bài ở đâu?' },
      ]
    : buildAssistantFollowUps({
        audience,stage,topic:latestAnswer?.topic,stationTitle:station?.titleVi,hotspotTitle:hotspot?.titleVi,
        unknown:latestAnswer?.found===false,
      });

  const append = (message: ChatMessage) => {
    setMessages(current => gradeOne && current[0]?.id === 'welcome'
      ? [current[0], ...[...current.slice(1), message].slice(-(MAX_VISIBLE_MESSAGES - 1))]
      : [...current, message].slice(-MAX_VISIBLE_MESSAGES));
    if(message.role==='assistant')setShowSuggestions(true);
  };

  const readAnswer=(message:ChatMessage)=>{
    if(spokenMessageId===message.id){
      ownSpeechActive.current=false;
      audioService.stopNarration();
      setSpokenMessageId(null);
      return;
    }
    const text=message.text.replace(/\*\*/g,'').replace(/https?:\/\/\S+/g,'').trim();
    if(!text)return;
    ownSpeechActive.current=true;
    setSpeechError('');
    setSpokenMessageId(message.id);
    audioService.speakNarration(text,'vi-VN',
      ()=>{ownSpeechActive.current=false;setSpokenMessageId(null);},
      reason=>{
        ownSpeechActive.current=false;
        setSpokenMessageId(null);
        setSpeechError(reason==='muted'
          ?'Âm thanh đang tắt. Hãy bật tiếng để nghe câu trả lời.'
          :reason==='voice-unavailable'
          ?'Máy chưa có giọng đọc tiếng Việt. Em vẫn có thể đọc câu trả lời trên màn hình.'
          :'Thiết bị chưa phát được giọng đọc. Hãy thử lại trên trình duyệt khác.');
      });
  };
  const copyAnswer=async(message:ChatMessage)=>{
    try {
      const sources=(message.sources||[]).map(source=>'Nguồn: '+source.label+(source.url?' — '+source.url:''));
      await navigator.clipboard.writeText([message.text,...sources].join('\n\n'));
      setCopiedMessage(message.id);setCopyError('');
    } catch {setCopyError('Chưa sao chép được. Thầy cô có thể chọn nội dung câu trả lời để sao chép.');}
  };
  useEffect(()=>{
    if(!open && ownSpeechActive.current){
      ownSpeechActive.current=false;
      audioService.stopNarration();
      setSpokenMessageId(null);
    }
  },[open]);
  const resetConversation=()=>{
    if(ownSpeechActive.current){ownSpeechActive.current=false;audioService.stopNarration();setSpokenMessageId(null);}
    setSpeechError('');
    if(aiLock.current||lookupLock.current)return;
    practiceCounts.current={};setShowSuggestions(true);setShowGradeOneExtension(false);setWriting(null);if(menuRef.current)menuRef.current.open=false;setCopiedMessage('');setCopyError('');setInput('');
    setMessages([{id:'welcome',role:'assistant',text:welcome}]);
  };

  const beginWriting = () => {
    if (!writingPrompt) return;
    setWriting({ step: 'choose' });
    setShowSuggestions(true);
    setInput('');
    append({ id: `write-${Date.now()}`, role: 'assistant', text: writingPrompt });
  };

  const ask = async (rawQuestion: string, practiceTopic?: string) => {
    const question = rawQuestion.trim();
    if (!question || aiLock.current || lookupLock.current) return;

    if (station && writing && writingActive) {
      const shownQuestion = maskStudentPrivateQuestion(question);
      const safeReply = childSafetyResponse(question);
      append({ id: `write-q-${Date.now()}`, role: 'student', text: shownQuestion });
      if (safeReply || shownQuestion !== question) {
        append({ id: `write-a-${Date.now()}`, role: 'assistant', text: safeReply?.answer ??
          'Em hãy kể điều em thấy hoặc nghe trong bài. Những thông tin riêng tư em có thể trao đổi với thầy cô hoặc người thân nhé.' });
      } else {
        const result = coachGradeOneWriting(station.id, writing, question);
        setWriting(result.state);
        append({ id: `write-a-${Date.now()}`, role: 'assistant', text: result.reply });
      }
      setInput('');
      return;
    }

    const epoch=chatEpoch.current;
    setShowSuggestions(false);
    const shownQuestion=isTeacher?question:maskStudentPrivateQuestion(question);
    append({ id: `q-${Date.now()}`, role: 'student', text: shownQuestion });
    if(!isTeacher&&shownQuestion!==question){
      append({id:`private-${Date.now()}`,role:'assistant',text:childSafetyResponse(question)?.answer||'Em không cần gửi thông tin riêng tư. Em hãy hỏi về điều em vừa khám phá nhé!'});
      setInput('');
      return;
    }
    try {
      if(isAdmin){const response=await staffAssistantAnswer(question,isExperienceMode());if(epoch!==chatEpoch.current)return;if(response){append({id:`admin-${Date.now()}`,role:'assistant',text:response.answer,adminPage:response.adminPage});setInput('');return;}}
      const pending=messages.filter(message=>message.role==='assistant').slice(-1)[0]?.pendingTask;
      if (isTeacher && !isDiscoveryGuideRequest(question) && detectLearningTask(question)==='knowledge'&&(!pending||/^(?:mở|tìm|tra cứu|mo|tim)(?:\s|$)/i.test(question))) {
        lookupLock.current = true;
        setLookupBusy(true);
        const {catalog, source} = await loadLessonCatalog();
        if(epoch!==chatEpoch.current)return;
        const found = searchTeacherLessons(question, catalog.records || [], ALL_25_STATIONS, currentGrade);
        if (found) {
          append({id:`lessons-${Date.now()}`,role:'assistant',text:found.message,lessons:found.hits,lessonCatalog:catalog,catalogSource:source});
          setInput('');
          return;
        }
      }
      // All learning answers, including discovery extras, use the safety/stage gate in retrieval.
      const result = retrieveDanangAssistantAnswer(question, { ...context, previousQuery: messages.filter(message => message.role === 'student').slice(-1)[0]?.text, previousTopic:messages.filter(message=>message.role==='assistant').slice(-1)[0]?.topic, previousAnswer:messages.filter(message=>message.role==='assistant'&&!message.ai).slice(-1)[0]?.text, pendingTask:messages.filter(message=>message.role==='assistant').slice(-1)[0]?.pendingTask, practiceIndex:practiceCounts.current[practiceTopic || messages.filter(message=>message.role==='assistant').slice(-1)[0]?.topic || ''] || 0 });
      if(result.practice)practiceCounts.current[result.topic || '']=(result.practice.sequence??0)+1;
      append({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: result.canExpand && !extensionVisible
          ? `${result.answer} Em bấm **Mở rộng** để xem mình có thể cùng tìm hiểu gì nữa nhé!`
          : result.answer,
        choices: result.choices,
        canExpand: result.canExpand,
        relatedStationTitle: result.relatedStationTitle,
        task:result.task,practice:result.practice,pendingTask:result.pendingTask,topic:result.topic, found:result.found, sources: result.sources, teachingExample: result.teachingExample, followUp: result.followUp,
      });
    } catch {
      const canRetry = !isTeacher && stage !== 2 && maskStudentPrivateQuestion(question) === question;
      append({
        id: `error-${Date.now()}`, role: 'assistant',
        text: isTeacher ? 'Chưa tải được câu trả lời. Thầy cô có thể hỏi lại hoặc chọn một câu gợi ý.'
          : canRetry ? 'Câu trả lời chưa hiện lên. Em bấm **Thử lại** nhé!'
          : 'Câu trả lời chưa hiện lên. Em thử chọn một câu gợi ý nhé!',
        choices: canRetry
          ? [{ label: 'Thử lại', query: question }] : undefined,
      });
    } finally {
      if(epoch===chatEpoch.current){lookupLock.current = false;setLookupBusy(false);}
    }
    setInput('');
  };
  const selectSuggestion = (item: AssistantSuggestion) => {
    if (item.invitationStationId) {
      const target = ALL_25_STATIONS.find(entry => entry.id === item.invitationStationId);
      if (target && onOpenStudentStation) { setOpen(false); onOpenStudentStation(target); }
    } else if (item.adminPage) {
      window.dispatchEvent(new CustomEvent('cham-admin-open-page', { detail: { page: item.adminPage } }));
      setOpen(false);
    } else if (item.draft) {
      setInput(item.query);
      inputRef.current?.focus();
    } else {
      void ask(item.query);
    }
  };

  const requestAi=async(question:string,fallback?:string)=>{
    if(aiLock.current||!aiAvailable||!isTeacher)return;
    aiLock.current=true;
    setAiBusy(true);
    const controller=new AbortController();
    activeAi.current=controller;
    const timeout=window.setTimeout(()=>controller.abort(),30000);
    const history=messages.filter(m=>m.id!=='welcome').slice(-6).map(m=>({role:m.role==='student'?'user':'assistant',text:m.text.slice(0,1200)}));
    try{
      const response=await fetch('/api/education-assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,history}),signal:controller.signal});
      const result=await response.json().catch(() => null);
      if(activeAi.current!==controller)return;
      const limitNotice = assistantAiLimitNotice(response.status, result?.error);
      if (limitNotice) {
        append({id:`ai-limit-${Date.now()}`,role:'assistant',text:limitNotice});
        return;
      }
      if(!response.ok||typeof result?.answer!=='string')throw Error('AI unavailable');
      append({id:`ai-a-${Date.now()}`,role:'assistant',text:result.answer,ai:true});
    }catch{
      if(activeAi.current===controller)append({id:`ai-e-${Date.now()}`,role:'assistant',text:fallback || 'AI mở rộng hiện chưa kết nối được. Thầy cô vẫn có thể tra cứu kho kiến thức có nguồn.'});
    }finally{
      window.clearTimeout(timeout);
      if(activeAi.current===controller){activeAi.current=null;aiLock.current=false;setAiBusy(false);}
    }
  };
  const askAi=()=>{
    const question=input.trim()||messages.filter(m=>m.role==='student').slice(-1)[0]?.text;
    if(!question||aiLock.current||!aiAvailable||!isTeacher)return;
    if(input.trim()){append({id:`ai-q-${Date.now()}`,role:'student',text:question});setInput('');}
    void requestAi(question);
  };

  return (
    <>
      {!hideLauncher && <div ref={launcherRef} aria-hidden={open||measurementOpen||!!lessonPanel} className={`discovery-assistant ${mobile ? 'discovery-assistant-mobile' : ''} fixed z-[68] pointer-events-none flex flex-col items-end justify-end select-none ${mobile ? 'h-[78px] w-[68px] gap-1' : compactGame ? 'h-12 w-12' : 'h-[122px] w-[156px] gap-2'}`}
        style={{...(mobile ? {left:'auto',top:'auto'} : {left:launcherPosition.x, top:launcherPosition.y}),visibility:open||measurementOpen||lessonPanel?'hidden':'visible'}}>
        <span className="sr-only">Trợ lý Khám phá</span>
        <button
          type="button"
          onPointerDown={event => {
            if (mobile || !event.isPrimary || event.button !== 0) return;
            suppressClick.current = false;
            drag.current = {pointerId:event.pointerId, startX:event.clientX, startY:event.clientY, origin:launcherPosition};
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const current = drag.current;
            if (!current || current.pointerId !== event.pointerId) return;
            const dx = event.clientX-current.startX;
            const dy = event.clientY-current.startY;
            if (Math.hypot(dx,dy) > 6) suppressClick.current = true;
            if (suppressClick.current) setLauncherPosition(constrainAssistantPosition(
              {x:current.origin.x+dx, y:current.origin.y+dy}, viewport.width, viewport.height));
          }}
          onPointerUp={event => {
            if (drag.current?.pointerId !== event.pointerId) return;
            drag.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { drag.current = null; suppressClick.current = !mobile; }}
          onLostPointerCapture={() => { drag.current = null; }}
          onClick={event => {
            if (event.detail !== 0 && suppressClick.current) { suppressClick.current = false; return; }
            audioService.playSfx('unlock');
            setOpen(value => !value);
          }}
          style={{touchAction:mobile?'manipulation':'none', ...(compactGame ? {width:48,height:48} : {})}}
          className={`discovery-chat-launcher pointer-events-auto relative inline-flex ${compactGame||mobile?'h-12 w-12':'h-16 w-16'} shrink-0 cursor-grab items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-cyan-500 via-sky-600 to-sky-800 text-white shadow-[0_8px_24px_rgba(3,105,161,0.3)] transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(3,105,161,0.4)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-sky-800 active:cursor-grabbing motion-reduce:transform-none`}
          aria-label={open ? 'Đóng Trợ lý khám phá Đà Nẵng' : 'Mở Trợ lý khám phá Đà Nẵng'}
          aria-expanded={open}
          aria-controls="danang-assistant-panel"
          aria-describedby="assistant-drag-hint"
          title={mobile ? "Chạm để trò chuyện" : "Bấm để trò chuyện · Giữ và kéo để di chuyển"}>
          <AssistantEmblem className={compactGame||mobile?'h-9 w-9':'h-12 w-12'}/>
        </button>
        {mobile && <span aria-hidden="true" className="pointer-events-none rounded-lg bg-sky-900 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-white shadow-sm">Trợ lý</span>}
        <span id="assistant-drag-hint" className="sr-only">{mobile ? "Chạm để mở Trợ lý khám phá." : "Giữ và kéo biểu tượng để tránh che nội dung."}</span>
      </div>}

      {measurementMounted && <Suspense fallback={null}><EffectivenessPanel key={storageScope} open={measurementOpen} audience={isAdmin?'teacher':audience} grade={currentGrade || station?.grade || 2} scope={storageScope} initialTopic={messages.filter(message=>message.role==='assistant').slice(-1)[0]?.topic} onClose={()=>{setMeasurementOpen(false);setOpen(true);}} /></Suspense>}
      {isTeacher && lessonPanel && <Suspense fallback={<div role="status" className="fixed inset-4 z-[70] rounded-2xl bg-white p-6 shadow-xl">Đang mở bài học…</div>}>
        <TeacherLessonPanel catalog={lessonPanel.catalog} recordId={lessonPanel.recordId} source={lessonPanel.source} stations={ALL_25_STATIONS} onClose={() => {setLessonPanel(null);setOpen(true);}} onOpenStation={station => {setLessonPanel(null);onOpenTeacherStation?.(station);}} />
      </Suspense>}
      {open && (
        <section
          ref={panelRef}
          tabIndex={-1}
          id="danang-assistant-panel"
          data-assistant-audience={audience}
          role="dialog"
          aria-label="Trợ lý khám phá Đà Nẵng"
          style={{left:panelLeft, top:panelTop, width:panelWidth, height:panelHeight, maxHeight:panelHeight}}
          className="discovery-chat-bubble fixed z-[60] flex flex-col overflow-hidden rounded-[24px] border border-sky-200 bg-white shadow-[0_20px_65px_-14px_rgba(15,70,95,0.32)] outline-none"
        >
          <header className="relative z-10 shrink-0 border-b border-white/10 bg-gradient-to-r from-sky-800 via-cyan-700 to-teal-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={()=>setOpen(false)} aria-label="Thu gọn Trợ lý Khám phá" title="Thu gọn Trợ lý Khám phá" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><AssistantEmblem className="h-8 w-8"/></button>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[15px] font-bold tracking-tight">Trợ lý Khám phá</h2><p className="text-[10px] font-semibold text-sky-100">{writingActive?'Cùng em kể và viết':isAdmin?'Hỗ trợ Quản trị':isTeacher?'Hỗ trợ Giáo viên':'Đồng hành Học sinh'}</p>
                {(currentGrade||station?.grade)&&<p className="mt-0.5 truncate text-[11px] text-sky-100">Lớp {currentGrade||station?.grade}{station?' · '+(hotspot?.titleVi?.replace(/^\d+\.\s*/,'')||station.titleVi):''}</p>}
              </div>
              <details ref={menuRef} className="relative shrink-0">
                <summary aria-label="Tùy chọn trợ lý" title="Tùy chọn trợ lý" className="flex h-11 w-9 cursor-pointer list-none items-center justify-center rounded-full text-white/85 hover:bg-white/10 [&::-webkit-details-marker]:hidden"><MoreHorizontal className="h-5 w-5"/></summary>
                <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-2xl border border-sky-100 bg-white p-2 text-slate-700 shadow-xl">
                  <button type="button" disabled={aiBusy||lookupBusy} onClick={resetConversation} className="min-h-11 w-full rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-sky-50 disabled:opacity-40">Cuộc trò chuyện mới</button>
                  {(isTeacher||stage!==2)&&storageScope&&<button type="button" onClick={()=>{if(menuRef.current)menuRef.current.open=false;setMeasurementMounted(true);setMeasurementOpen(true);setOpen(false);}} className="min-h-11 w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-sky-50">{isTeacher?'Ghi nhận thời gian chuẩn bị':'Kiểm tra trước–sau'}</button>}
                  {isTeacher&&aiAvailable&&<button type="button" onClick={()=>{if(menuRef.current)menuRef.current.open=false;askAi();}} disabled={aiBusy||lookupBusy||(!input.trim()&&!messages.some(m=>m.role==='student'))} className="min-h-11 w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-sky-50 disabled:opacity-40">Mở rộng bằng AI</button>}

                </div>
              </details>
              <button type="button" onClick={()=>setOpen(false)} className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-white/85 hover:bg-white/10" aria-label="Đóng trợ lý"><X className="h-5 w-5"/></button>
            </div>
          </header>
          <div key={gradeOne ? (studentPage ?? station?.id) : undefined} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-gradient-to-b from-sky-50/70 to-white px-3.5 py-4 sm:px-4">
            <div className="space-y-3">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'student' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    data-chat-role={message.role} className={`min-w-0 break-words rounded-[20px] px-3.5 py-3 text-sm leading-relaxed ${message.role === 'student'
                        ? 'max-w-[92%] rounded-br-md bg-gradient-to-br from-blue-600 to-sky-600 text-white shadow-sm'
                        : message.id==='welcome'?'max-w-full border border-sky-100 bg-sky-100/80 text-slate-700':'max-w-[98%] rounded-bl-md border border-slate-100 bg-white text-slate-800 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
                      <p className="min-w-0 flex-1 whitespace-pre-wrap"><SimpleBold text={message.text} /></p>
                      {gradeOne && message.id === 'welcome' && <button type="button" onClick={() => readAnswer(message)}
                        aria-label={spokenMessageId === message.id ? 'Dừng đọc' : 'Nghe lời chào'}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white text-sky-800">
                        {spokenMessageId === message.id ? <Square className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                      </button>}
                    </div>
                    {message.lessons && message.lessons.length > 0 && <div className="mt-3 space-y-2">
                      {message.lessons.map(hit => hit.kind === 'integration' ? <article key={'integration:'+hit.record.id} className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                        <p className="font-bold text-emerald-950">{hit.record.lesson}</p>
                        <p className="mt-1 text-xs">Lớp {hit.record.grade} · {hit.record.subject} · {hit.record.week ? (/tuần/i.test(hit.record.week) ? hit.record.week : `Tuần ${hit.record.week}`) : 'Chưa ghi tuần'}</p>
                        <p className="mt-1 text-xs"><strong>Tích hợp: </strong>{hit.record.content}</p>
                        {hit.record.activity && <p className="mt-1 text-xs"><strong>Hoạt động: </strong>{hit.record.activity}</p>}
                        <button type="button" className="mt-2 min-h-11 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white" aria-label={`Mở học liệu tích hợp: ${hit.record.lesson}`} onClick={() => {setOpen(false);setLessonPanel({recordId:hit.record.id,catalog:message.lessonCatalog!,source:message.catalogSource || ''});}}>Mở học liệu tích hợp</button>
                      </article> : <article key={'station:'+hit.station.id} className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                        <p className="font-bold text-sky-950">{hit.station.titleVi}</p>
                        <p className="mt-1 text-xs">Lớp {hit.station.grade} · Bài khám phá địa phương</p>
                        {onOpenTeacherStation && <button type="button" className="mt-2 min-h-11 rounded-lg bg-sky-700 px-3 py-2 text-xs font-bold text-white" aria-label={`Mở bài học: ${hit.station.titleVi}`} onClick={() => {setOpen(false);onOpenTeacherStation(hit.station);}}>Mở bài học</button>}
                      </article>)}
                      <details className="text-[11px] text-slate-500"><summary className="cursor-pointer py-1">Nguồn học liệu</summary><p>{message.catalogSource}</p></details>
                    </div>}
                    {message.practice && <AssistantPracticeCard practice={message.practice} onNext={message.id.startsWith('station-quiz-') || message.practice.id.startsWith('discovery-guide-') ? undefined : ()=>void ask(`Hỏi em câu tiếp theo về ${message.practice!.topic}`,message.practice!.topic)} />}
                    {message.role==='assistant'&&message.id!=='welcome'&&!message.lessons&&<button
                      type="button" onClick={()=>readAnswer(message)}
                      aria-label={spokenMessageId===message.id?'Dừng đọc câu trả lời':'Nghe đọc câu trả lời'}
                      className="mt-2 mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100">
                      {spokenMessageId===message.id?<Square className="h-4 w-4" aria-hidden="true"/>:<Volume2 className="h-4 w-4" aria-hidden="true"/>}
                      {spokenMessageId===message.id?'Dừng đọc':'Nghe câu trả lời'}
                    </button>}

                    {isAdmin&&message.adminPage&&<button type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('cham-admin-open-page',{detail:{page:message.adminPage}}));setOpen(false);}} className="mt-2 min-h-11 rounded-xl bg-indigo-700 px-3 py-2 text-sm font-bold text-white">Mở trang liên quan</button>}
                    {isTeacher&&message.role==='assistant'&&message.id!=='welcome'&&!message.lessons&&<button type="button" aria-label="Sao chép kèm nguồn" onClick={()=>void copyAnswer(message)} className="mt-2 min-h-11 rounded-lg border border-sky-200 px-3 py-2 text-xs font-bold text-sky-800">{copiedMessage===message.id?'Đã sao chép':'Sao chép'}</button>}
                    {canShowExtension && !writingActive && !extensionVisible && message.id === latestAnswer?.id && message.canExpand && (
                      <div className="mt-2 space-y-1">
                        <button type="button" onClick={() => { setShowGradeOneExtension(true); setShowSuggestions(true); }}
                          className="min-h-11 rounded-xl bg-sky-100 px-3 text-xs font-bold text-sky-900">
                          Mở rộng
                        </button>
                        <p className="text-xs text-slate-600">{STUDENT_EXPANSION_NOTICE}</p>
                      </div>
                    )}
                    {!gradeOneChallenge && !writingActive && message.id === latestAnswer?.id
                      && (!message.canExpand || extensionVisible) && message.choices?.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Chọn câu hỏi tiếp">
                        {message.choices.map(option => <button key={option.query} type="button"
                          onClick={() => void ask(option.query)} disabled={lookupBusy}
                          className="min-h-11 rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-bold text-sky-900">
                          {option.label}
                        </button>)}
                      </div>
                    ) : null}
                    {message.ai && <p className="mt-2 text-[11px] text-amber-800">AI tham khảo</p>}
                    {isTeacher&&(message.teachingExample||message.followUp)&&<details className="mt-2 border-t border-slate-100 pt-2 text-sm"><summary className="cursor-pointer py-1 text-xs font-semibold text-sky-800">Gợi ý dạy học</summary>{message.teachingExample&&<p className="mt-2">{message.teachingExample}</p>}{message.followUp&&<p className="mt-2">Hỏi thêm: {message.followUp}</p>}</details>}
                    {!isTeacher&&message.followUp && <p className="mt-2"><strong>Em thử nghĩ thêm nhé. </strong>{message.followUp}</p>}
                    {message.sources?.map(source => <p key={source.label} className="mt-2 text-[11px] leading-4 text-sky-800">{source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">Nguồn: {source.label}</a> : source.label}</p>)}
                    {message.role === 'assistant' && message.relatedStationTitle && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                        <MapPin className="h-3 w-3" />
                        Liên quan: {message.relatedStationTitle}
                      </div>
                    )}
                  </div>
                </div>
              )).flatMap((bubble, index) => {
                if (messages[index].id !== 'welcome' || !gradeOne) return [bubble];
                return [bubble, <React.Fragment key="grade-one-welcome-actions">
                  {onGradeOneHome && <div role="group" aria-label="Khám phá 5 trạm lớp 1" className="grid gap-1.5">
                    {suggestedPrompts.map(item => <button key={item.label} type="button" onClick={() => selectSuggestion(item)}
                      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-sky-200 bg-white px-3 py-2 text-left text-sm font-semibold text-sky-900 hover:bg-sky-50">
                      <span>{item.query}</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>)}
                  </div>}
                  {station && !gradeOneChallenge && (stage === 3 || stage === 4) && <div className="space-y-1.5">
                    <p className="text-sm text-sky-950">{stage === 3 ? stationGuide?.checkIn
                      : complete ? `Em đã hoàn thành trạm ${station.titleVi}! ${stationGuide?.finish ?? ''}`
                      : `Em đang ở chặng Dấu ấn hành trình. ${stationGuide?.finish ?? ''}`}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {stage === 3 && writingPrompt && <button type="button" onClick={beginWriting}
                        className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Gợi ý cho em cách kể</button>}
                      {stage === 3 && onStudentReviewStation && <button type="button"
                        onClick={() => { setOpen(false); onStudentReviewStation(); }}
                        className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Ôn lại bài</button>}
                      {stage === 4 && complete && onStudentNavigate && <>
                        <button type="button" onClick={() => { setOpen(false); onStudentNavigate('student-passport'); }} className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Xem dấu ấn</button>
                        <button type="button" onClick={() => {
                          const practice = getGradeOneReviewQuestion(station.id, station.titleVi);
                          if (practice) { setWriting(null); append({ id: `station-quiz-${Date.now()}`, role: 'assistant', text: 'Em thử nhớ lại một điều trong bài nhé!', practice }); }
                        }} className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Đố em một câu</button>
                        <button type="button" onClick={() => { setOpen(false); onStudentNavigate('student-journey'); }} className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Chọn trạm khác</button>
                      </>}
                    </div>
                  </div>}
                  {!station && !onGradeOneHome && onStudentNavigate && <div className="flex flex-wrap gap-1.5">
                    {resume && studentPage !== 'student-memories' && onOpenStudentStation && <button type="button" onClick={() => {
                      setOpen(false); onOpenStudentStation(resume.station, ([1, 2, 3, 4] as const)[unlockedStage(resume.progress) - 1] ?? 1);
                    }} className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Học tiếp</button>}
                    {studentPage === 'student-passport' && <button type="button" onClick={() => setOpen(false)}
                      className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Xem dấu đã nhận</button>}
                    {studentPage === 'student-maps' && <button type="button" onClick={() => setOpen(false)}
                      className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Tìm trạm trên bản đồ</button>}
                    {studentPage === 'student-memories' && <button type="button" onClick={() => setOpen(false)}
                      className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Xem kỷ niệm</button>}
                    {(studentPage === 'student-passport' || studentPage === 'student-maps') && nextStation && !resume && onOpenStudentStation &&
                      <button type="button" onClick={() => { setOpen(false); onOpenStudentStation(nextStation.station); }}
                        className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">{studentPage === 'student-passport' ? 'Tìm trạm chưa học' : 'Thử trạm ' + nextStation.station.titleVi}</button>}
                    {studentPage === 'student-memories' && <button type="button" onClick={() =>
                      append({ id: `memory-guide-${Date.now()}`, role: 'assistant', text: 'Em chọn một hình ảnh em nhớ. Thử nói “Em nhớ nhất là…”, rồi kể thêm hình ảnh đó có gì thú vị nhé.' })}
                      className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Gợi ý cho em cách kể</button>}
                    <button type="button" onClick={() => { setOpen(false); onStudentNavigate('student-journey'); }} className="min-h-11 rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Về danh sách trạm</button>
                  </div>}
                </React.Fragment>];
              })}
              <div role="status" aria-live="polite">{speechError&&<p className="text-sm text-amber-800">{speechError}</p>}{copyError&&<p className="text-sm text-amber-800">{copyError}</p>}{(aiBusy || lookupBusy) && <p className="text-sm text-sky-800">Đang trả lời…</p>}</div>
            </div>

             {showSuggestions && !gradeOne && <div className="mt-4 flex flex-wrap gap-2" aria-label="Gợi ý hỏi tiếp theo">
               {suggestedPrompts.slice(0,3).map(item => <button key={item.label} type="button" disabled={aiBusy || lookupBusy}
                 onClick={() => selectSuggestion(item)}
                 className="min-h-11 rounded-2xl border border-sky-100 bg-white px-3 py-2 text-xs font-semibold text-sky-800 transition hover:border-sky-200 hover:bg-sky-50 disabled:opacity-40">{item.label}</button>)}
             </div>}
            {showSuggestions && !isAdmin && stage!==2 && !writingActive && (station || (latestAnswer?.topic && latestAnswer.found!==false)) &&
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Luyện nói và viết">
                {(['nói','viết'] as const).map(mode=><button key={mode} type="button" disabled={aiBusy||lookupBusy}
                  onClick={()=>void ask('Luyện '+mode+' về '+(latestAnswer?.topic&&latestAnswer.found!==false?'chủ đề vừa hỏi':'bài đang học'))}
                  className="min-h-11 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-50 disabled:opacity-40">
                  {isTeacher?'Gợi ý luyện '+mode:'Luyện '+mode}
                </button>)}
              </div>}
            {writingActive && writing && (writing.choices?.length || writing.canReviewLesson) && <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Gợi ý kể">
              {writing.choices?.map(choice => <button key={choice} type="button" onClick={() => void ask(choice)}
                className="min-h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm font-semibold text-sky-900">{choice}</button>)}
              {writing.canReviewLesson && onStudentReviewStation && <button type="button" onClick={() => { setOpen(false); onStudentReviewStation(); }}
                className="min-h-11 rounded-xl border border-sky-100 bg-white px-3 text-sm font-semibold text-sky-900">Xem lại bài</button>}
            </div>}
            <div ref={endRef} />
          </div>

          {writingActive && <div role="group" aria-label="Kể và viết"
            className="flex min-w-0 shrink-0 gap-1 overflow-x-auto border-t border-sky-100 bg-white px-3 py-1">
            <button type="button" onClick={() => { setWriting(null); setInput(''); }}
              className="min-h-11 shrink-0 whitespace-nowrap rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Hỏi về trạm</button>
            {writing?.draft && <button type="button"
              onClick={() => { setInput(writing.draft ?? ''); inputRef.current?.focus(); }}
              className="min-h-11 shrink-0 whitespace-nowrap rounded-xl bg-sky-50 px-3 text-xs font-bold text-sky-900">Sửa bài</button>}
          </div>}

          {showSuggestions && gradeOne && station && !writingActive && <div className="flex min-w-0 shrink-0 border-t border-sky-100 bg-white">
            <div key={`${hotspot?.id ?? station?.id ?? 'grade-one-home'}:${extensionVisible}`}
              role="group" aria-label={extensionVisible ? 'Câu hỏi mở rộng lớp 1' : station ? 'Câu hỏi gợi ý lớp 1' : 'Khám phá 5 trạm lớp 1'}
              className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-x-contain px-3 py-1">
              {writingPrompt && <button type="button" onClick={beginWriting}
                className="min-h-11 shrink-0 whitespace-nowrap rounded-xl px-2 text-xs font-bold text-sky-900 hover:bg-sky-100">
                <span className="rounded-xl bg-sky-100 px-2 py-1.5">Kể và viết</span>
              </button>}
              {suggestedPrompts.map(item => <button key={item.label} type="button"
                aria-label={item.query} title={item.query} disabled={lookupBusy}
                onClick={() => selectSuggestion(item)}
                className="min-h-11 shrink-0 whitespace-nowrap rounded-xl px-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 focus-visible:bg-sky-100">
                <span className="rounded-xl bg-sky-50 px-2 py-1.5">{item.invitationStationId ? item.query : item.label}</span>
              </button>)}
            </div>
            {canShowExtension && <button type="button" aria-pressed={extensionVisible}
              onClick={() => setShowGradeOneExtension(value => !value)}
              className="min-h-11 shrink-0 whitespace-nowrap border-l border-sky-100 bg-sky-50 px-2.5 text-xs font-bold text-sky-900 hover:bg-sky-100">
              {extensionVisible ? 'Câu trong bài' : 'Mở rộng'}
            </button>}
          </div>}

          {extensionVisible && showSuggestions && !writingActive && (
            <p role="status" className="shrink-0 border-t border-sky-50 bg-white px-3 py-1 text-[11px] leading-snug text-slate-600">
              {STUDENT_EXPANSION_NOTICE}
            </p>
          )}

          <form
            onSubmit={event => {
              event.preventDefault();
              ask(input);
            }}
            className="shrink-0 border-t border-sky-50 bg-white/90 p-3 pb-[max(12px,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-end gap-1 rounded-[22px] border border-sky-100 bg-sky-50/40 p-1.5 focus-within:border-sky-300 focus-within:ring-2 focus-within:ring-sky-50">
              {(!gradeOne || station) && <button type="button" aria-label="Hiện gợi ý nhanh" aria-expanded={showSuggestions} onClick={()=>setShowSuggestions(value=>!value)} className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-sky-700 hover:bg-sky-100"><Plus className={`h-4 w-4 transition-transform ${showSuggestions?'rotate-45':''}`}/></button>}
              <textarea
                ref={inputRef}
                value={input}
                onChange={event => setInput(event.target.value.slice(0, isTeacher ? 600 : 220))}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    ask(input);
                  }
                }}
                rows={1}
                placeholder={writingActive ? 'Em kể hoặc viết ở đây…' : isTeacher ? 'Tìm bài hoặc hỏi nội dung…' : extensionVisible ? 'Em muốn tìm hiểu thêm điều gì?' : 'Em muốn hỏi điều gì?'}
                className="max-h-24 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-base text-slate-800 outline-none placeholder:text-slate-400"
                aria-label="Nhập câu hỏi"
              />
              <button
                type="submit"
                disabled={!input.trim()||aiBusy||lookupBusy}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-700 text-white shadow-sm transition hover:bg-sky-800 disabled:bg-sky-100 disabled:text-sky-300 disabled:shadow-none"
                aria-label="Gửi câu hỏi"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
};

export default DanangAssistantChat;


