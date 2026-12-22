import {StationExtra} from './SeaExtra';
import {LessonOverlay} from '../common/LessonOverlay';
import {StationExplorationTools} from './StationExplorationTools';
import {stage1Options} from '../../features/stations/stage1Options';
import {RealPhotoGallery} from '../RealPhotoGallery';
import {allHotspotsAnswered,missingEarnedReward,resumeHotspotIndex} from '../../features/stations/stageAccess';
import {LearningImage} from '../LearningImage';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Station, ExplorationHotspot } from '../../types';
import { useApp } from '../../contexts/AppContext';
import { audioService, NarrationState } from '../../services/AudioService';
import { stage1Narration } from './stage1Narration';
import { NarrationButton } from './NarrationButton';
import { progressService } from '../../services/ProgressService';
import { RewardClaimModal } from '../common/RewardClaimModal';
import { DEFAULT_APP_BACKGROUND_DATA_URL } from '../../assets/defaultAppBackground';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Map,
  Maximize2,
  LockKeyhole,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';

interface Props {
  station: Station;
  onCompleteStage: () => void;
  onToolsOpenChange?: (open: boolean) => void;
}

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const HoiAnStage1Exploration: React.FC<Props> = ({ station, onCompleteStage, onToolsOpenChange }) => {
  const { currentUser, role, language, setAssistantHotspot } = useApp();
  const studentId = currentUser?.id || 'guest';
  const readOnly = role !== 'student';

  const [index, setIndex] = useState(()=>resumeHotspotIndex(station.hotspots,progressService.getStationProgress(studentId,station.id),readOnly));
  const previousIndex = useRef(index);
  const pointHeadingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (previousIndex.current !== index && window.matchMedia('(max-width: 640px) and (orientation: portrait)').matches) {
      pointHeadingRef.current?.scrollIntoView({block: 'start'});
    }
    previousIndex.current = index;
  }, [index]);
  const [compactPanel, setCompactPanel] = useState<'observe' | 'quiz'>('observe');
  useEffect(() => { setCompactPanel('observe'); }, [index, station.id]);
  const [narrationState, setNarrationState] = useState<NarrationState>('idle');
  const [narrationCompleted, setNarrationCompleted] = useState(false);
  const [narrationMessage,setNarrationMessage]=useState('');
  const [recordingFailed,setRecordingFailed]=useState(false);
  const narrationError=(reason:string)=>setNarrationMessage(reason==='muted'?'Âm thanh đang tắt. Em có thể bật âm thanh hoặc đọc lời thuyết minh.':reason==='voice-unavailable'?'Thiết bị chưa có giọng đọc phù hợp. Em hãy đọc lời thuyết minh hoặc nhờ thầy cô hỗ trợ.':'Chưa phát được thuyết minh. Em có thể thử lại hoặc đọc nội dung bên dưới.');
  const recordingError=(reason:string)=>{if(reason==='playback-failed'){setRecordingFailed(true);setNarrationMessage('Bản thu chưa phát được. Em bấm Nghe lần nữa để thử giọng đọc trên thiết bị, hoặc đọc nội dung bên dưới.');}else narrationError(reason);};
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [wrongLocked, setWrongLocked] = useState(false);
  const wrongTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const [showImage, setShowImage] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [showReward, setShowReward] = useState(()=>!readOnly && missingEarnedReward(station,progressService.getStationProgress(studentId,station.id),1));
  const [lockMessage, setLockMessage] = useState('');
  const [sessionCompletedHotspotIds, setSessionCompletedHotspotIds] = useState<string[]>(() =>
    progressService.getStationProgress(studentId, station.id).exploredHotspotIds
  );

  const hotspot: ExplorationHotspot = station.hotspots[index] || station.hotspots[0];
  const previewHotspot: ExplorationHotspot =
    station.hotspots[previewIndex ?? index] || hotspot;
  const progress = progressService.getStationProgress(studentId, station.id);
  const options = useMemo(() => shuffle(stage1Options(hotspot.interaction)), [hotspot]);
  const completedHotspotIds = new Set([
    ...progress.exploredHotspotIds,
    ...sessionCompletedHotspotIds,
  ]);
  const explored = completedHotspotIds.has(hotspot.id);
  const remainingHotspotCount = station.hotspots.filter(item => !completedHotspotIds.has(item.id)).length;
  const freeReview = readOnly || progress.stage1Completed || progress.stationCompleted || progress.stampReceived;
  const firstIncompleteIndex = station.hotspots.findIndex(item => !completedHotspotIds.has(item.id));
  const activeUnlockIndex = firstIncompleteIndex === -1 ? station.hotspots.length - 1 : firstIncompleteIndex;
  const canAccessHotspot = (itemIndex: number) =>
    freeReview || completedHotspotIds.has(station.hotspots[itemIndex]?.id) || itemIndex === activeUnlockIndex;
  const playing = narrationState === 'playing';
  const paused = narrationState === 'paused';

  useEffect(() => {
    setAssistantHotspot(hotspot);
    return () => setAssistantHotspot(null);
  }, [hotspot.id, setAssistantHotspot]);

  useEffect(() => audioService.subscribeState(setNarrationState), []);
  useEffect(()=>()=>audioService.stopNarration(),[]);


  useEffect(() => {
    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    setSelected(null);
    setSubmitted(false);
    setCorrect(false);
    setWrongLocked(false);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    setLockMessage('');
    setNarrationCompleted(false);
    setNarrationMessage('');
    setRecordingFailed(false);
    audioService.stopNarration();
  }, [station.id, hotspot.id, language]);

  const openImagePreview = (itemIndex: number) => {
    audioService.stopNarration();
    setNarrationMessage('');
    setPreviewIndex(itemIndex);
    setShowImage(true);
  };

  const speak = () => {
    const text =
      language === 'en' && hotspot.narrationEn
        ? hotspot.narrationEn
        : hotspot.narrationVi;
    setNarrationCompleted(false);
    setNarrationMessage('');
    const recorded = stage1Narration(station, hotspot, language);
    if (recorded && !recordingFailed) { audioService.playRecordedNarration(recorded, () => setNarrationCompleted(true), recordingError); return; }
    audioService.speakNarration(
      text,
      language === 'en' && hotspot.narrationEn ? 'en-US' : 'vi-VN',
      () => setNarrationCompleted(true),
      narrationError
    );
  };

  useEffect(() => { audioService.stopNarration(); setNarrationMessage('');setRecordingFailed(false); }, [previewIndex, showImage]);

  const speakPreview = () => {
    const text =
      language === 'en' && previewHotspot.narrationEn
        ? previewHotspot.narrationEn
        : previewHotspot.narrationVi;
    setNarrationMessage('');
    const recorded = stage1Narration(station, previewHotspot, language);
    if (recorded && !recordingFailed) { audioService.playRecordedNarration(recorded, undefined, recordingError); return; }
    audioService.speakNarration(text, language === 'en' && previewHotspot.narrationEn ? 'en-US' : 'vi-VN',undefined,narrationError);
  };

  useEffect(() => () => {
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
  }, []);

  const choose = (id: string) => {
    if (submitted || wrongLocked) return;
    setCorrect(false);
    audioService.playSfx('click');
    setSelected(id);
  };

  const check = () => {
    if (submitted || wrongLocked || options.length !== 2 || !selected || !hotspot.interaction) return;
    const ok = !!hotspot.interaction.options.find(option => option.id === selected)?.isCorrect;
    setCorrect(ok);
    setSubmitted(true);
    if (!ok) {
      setWrongLocked(true);
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => {
        setWrongLocked(false);
        setSubmitted(false);
        setSelected(null);
        wrongTimerRef.current = null;
      }, 2000);
    }
    audioService.playSfx(ok ? 'correct' : 'wrong');
    if (ok) {
      setSessionCompletedHotspotIds(current =>
        current.includes(hotspot.id) ? current : [...current, hotspot.id]
      );
      if (!readOnly) {
        progressService.completeHotspot(studentId, station.id, hotspot.id);
      }

      if (!freeReview) {
        advanceTimerRef.current = window.setTimeout(() => {
          if (index < station.hotspots.length - 1) {
            setIndex(index + 1);
          } else if (allHotspotsAnswered(station.hotspots,[...sessionCompletedHotspotIds,hotspot.id])) {
            if (!readOnly) {
              progressService.completeStage1(studentId, station.id);
            }
            setShowReward(true);
          }
        }, 900);
      }
    }
  };

  const go = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= station.hotspots.length) return;

    // Khóa tuyệt đối chiều tiến trong lần học đầu:
    // dù đi bằng thẻ điểm, ảnh lớn hay nút Tiếp, học sinh phải trả lời đúng
    // câu hỏi của điểm hiện tại trước khi sang điểm sau.
    if (nextIndex > index && !freeReview && !explored) {
      setLockMessage(`Em hãy trả lời đúng câu hỏi ở Điểm ${index + 1} trước khi sang Điểm ${nextIndex + 1} nhé!`);
      audioService.playSfx('wrong');
      return;
    }

    if (!canAccessHotspot(nextIndex)) {
      const requiredIndex = Math.max(0, activeUnlockIndex);
      setLockMessage(`Em hãy trả lời đúng câu hỏi ở Điểm ${requiredIndex + 1} trước để mở Điểm ${nextIndex + 1} nhé!`);
      audioService.playSfx('wrong');
      return;
    }
    setLockMessage('');
    audioService.playSfx('transition');
    setIndex(nextIndex);
  };

  const next = () => {
    if(!freeReview&&!completedHotspotIds.has(hotspot.id)){
      setLockMessage('Em hãy trả lời đúng câu hỏi của điểm hiện tại trước khi đi tiếp nhé!');
      return;
    }
    // Giữ đúng luồng tuần tự theo số điểm chạm thực tế của từng bài.
    // Không tự bỏ qua một điểm chỉ vì điểm đó đã có dữ liệu hoàn thành từ lần thử trước.
    if (index < station.hotspots.length - 1) {
      setLockMessage('');
      audioService.playSfx('transition');
      setIndex(index + 1);
      return;
    }

    const allCompleted = freeReview || allHotspotsAnswered(station.hotspots,[...completedHotspotIds]);

    if (!allCompleted) {
      const firstMissingIndex = station.hotspots.findIndex(item =>
        !new Set([
          ...sessionCompletedHotspotIds,
        ]).has(item.id)
      );
      if (firstMissingIndex >= 0) {
        setLockMessage(`Em còn Điểm ${firstMissingIndex + 1} chưa hoàn thành.`);
        setIndex(firstMissingIndex);
      }
      return;
    }

    if (!readOnly) {
      progressService.completeStage1(studentId, station.id);
    }
    setShowReward(true);
  };

  return (
    <div className="stage-one-map-surface min-h-0" data-compact-panel={compactPanel}>
      <section inert={showImage || undefined} aria-hidden={showImage || undefined} className="stage-one-map-content overflow-hidden rounded-[2rem] border border-orange-200/90 p-3 shadow-[0_18px_55px_rgba(154,52,18,0.16)]">
        <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          {/* LEFT: immersive visual explorer */}
          <div className="stage1-visual-column flex min-h-0 min-w-0 flex-col gap-3">
            <div ref={pointHeadingRef} className="stage1-point-heading rounded-2xl bg-white/95 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-orange-500 px-3 py-1 text-[9px] font-black uppercase tracking-wide text-white">
                      Điểm chạm {index + 1}
                    </span>
                    {explored && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[9px] font-black text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        ĐÃ KHÁM PHÁ
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-xl font-black leading-tight text-slate-950">
                    <span className="stage1-phone-only stage1-point-counter">Điểm {index + 1}/{station.hotspots.length} · </span>
                    <span className="stage1-wide-label">{hotspot.titleVi}</span>
                    <span className="stage1-phone-only">{hotspot.titleVi.replace(/^\d+\.\s*/, '')}</span>
                  </h2>
                  {hotspot.subtitleVi && (
                    <p className="stage1-point-subtitle mt-1 text-xs font-bold text-orange-700">
                      {hotspot.subtitleVi}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <NarrationButton state={narrationState} onClick={() => { if (playing) audioService.pauseNarration(); else if (paused) audioService.resumeNarration(); else speak(); }} />
              </div>
              {narrationMessage && <p role="status" className="mt-2 text-sm text-amber-900">{narrationMessage}</p>}
            </div>

            <div className="stage1-media relative min-h-[300px] aspect-[16/10] overflow-hidden rounded-[1.65rem] border-2 border-orange-200 bg-slate-950 shadow-xl">
              <div className="stage1-photo">
              <button
                type="button"
                onClick={() => openImagePreview(index)}
                className="group absolute inset-0 z-0 h-full w-full cursor-zoom-in"
                aria-label="Xem ảnh lớn"
              >
                <LearningImage
                  key={hotspot.id + hotspot.image}
                  honestFallback
                  src={hotspot.image}
                  alt={hotspot.titleVi}
                  className={`h-full w-full ${station.grade <= 5 ? 'object-contain' : 'object-cover'}`}
                  onError={event => {
                    const img = event.currentTarget;
                    if (img.dataset.fallback === 'default') return;
                    if (img.dataset.fallback !== 'cover' && hotspot.image !== station.coverImage) {
                      img.dataset.fallback = 'cover';
                      img.src = station.coverImage;
                      return;
                    }
                    img.dataset.fallback = 'default';
                    img.src = DEFAULT_APP_BACKGROUND_DATA_URL;
                  }}
                />

              </button>

              <button type="button" onClick={() => openImagePreview(index)} aria-label="Phóng to hình ảnh" className="absolute right-3 top-3 z-20 rounded-xl bg-slate-900/75 p-3 text-white shadow-lg"><Maximize2 className="h-5 w-5" /></button>

              </div>
              <div className="stage1-image-tools"><StationExplorationTools station={station} onOpenChange={onToolsOpenChange || (() => {})} /></div>
            </div>
        <section aria-label="Các điểm chạm khám phá" className="stage-one-hotspot-ribbon mt-1 shrink-0 rounded-[1.5rem] border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-orange-50 p-3 shadow-md">
          <h2 className="mb-3 text-base font-black text-amber-900">📍 CÁC ĐIỂM CHẠM KHÁM PHÁ</h2>
          <span className="stage1-phone-only stage1-hotspot-label" aria-hidden="true">Điểm chạm</span>
                      {/* hotspot shortcut cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {station.hotspots.map((item, itemIndex) => {
                const done = completedHotspotIds.has(item.id);
                const active = itemIndex === index;
                const unlocked = canAccessHotspot(itemIndex);
                const isCurrentOpen = !done && unlocked;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(itemIndex)}
                    aria-current={active ? 'step' : undefined}
                    aria-label={`Điểm ${itemIndex + 1}: ${item.titleVi} – ${done ? 'Đã khám phá' : unlocked ? 'Đang mở' : 'Chưa mở'}`}
                    aria-disabled={!unlocked}
                    className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border p-1.5 text-center transition ${
                      active
                        ? 'border-orange-500 bg-orange-50 shadow-lg ring-2 ring-orange-300'
                        : done
                          ? 'border-emerald-300 bg-emerald-50 shadow-sm hover:bg-emerald-100'
                          : isCurrentOpen
                            ? 'border-sky-400 bg-sky-50 shadow-sm hover:bg-sky-100'
                            : 'border-slate-300 bg-slate-100/95 text-slate-500 hover:border-orange-300 hover:bg-orange-50/70'
                    }`}
                  >
                    <LearningImage
                      key={item.id + item.image}
                      thumbnail
                      honestFallback
                      src={item.image}
                      alt=""
                      className={`h-24 w-full shrink-0 rounded-xl object-cover ${!unlocked && !freeReview ? 'opacity-70' : ''}`}
                      onError={event => {
                        const img = event.currentTarget;
                        img.onerror = null;
                        img.src = station.coverImage || DEFAULT_APP_BACKGROUND_DATA_URL;
                      }}
                    />
                    <span className="min-w-0">
                      <span className={`flex items-center gap-1 text-[9px] font-black uppercase ${
                        done ? 'text-emerald-700' : isCurrentOpen ? 'text-sky-700' : 'text-slate-400'
                      }`}>
                        <span className="stage1-wide-label">Điểm </span>{itemIndex + 1}
                        {done ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        ) : !unlocked ? (
                          <LockKeyhole className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3 fill-current" />
                        )}
                      </span>
                      <span className={`mt-0.5 line-clamp-2 block text-xs font-black leading-4 ${
                        !unlocked ? 'text-slate-400' : 'text-slate-800'
                      }`}>
                        {item.titleVi}
                      </span>
                      <span className={`mt-0.5 block text-[9px] font-bold ${
                        done ? 'text-emerald-600' : isCurrentOpen ? 'text-sky-600' : 'text-slate-400'
                      }`}>
                        {done ? 'Hoàn thành' : isCurrentOpen ? 'Đang khám phá' : freeReview ? 'Sẵn sàng' : 'Chưa mở'}
                      </span>
                    </span>
                    {!unlocked && freeReview && <span className="absolute inset-0 bg-white/15" />}
                  </button>
                );
              })}
            </div>

        </section>

            {lockMessage && (
              <div className="shrink-0 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 shadow-sm">
                {lockMessage}
              </div>
            )}
          </div>

          {/* On small screens, switch panels instead of shrinking the lesson text. */}
          <div className="stage1-panel-switch" role="group" aria-label="Nội dung điểm khám phá">
            <button type="button" aria-pressed={compactPanel === 'observe'} onClick={() => setCompactPanel('observe')}>Ảnh & kiến thức</button>
            <button type="button" aria-pressed={compactPanel === 'quiz'} onClick={() => setCompactPanel('quiz')}>Trả lời câu hỏi</button>
          </div>
          {/* RIGHT: information rail */}
          <aside className="hoi-an-right-rail flex min-h-0 min-w-0 flex-col gap-3">
            <div className="stage1-reading shrink-0 rounded-[1.5rem] border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 shadow-sm">
              <StationExtra key={station.id} id={station.id} />
              {hotspot.subtitleVi && <h3 className="stage1-phone-only stage1-reading-title">{hotspot.subtitleVi}</h3>}
              <p className="mt-3 pr-1 text-[13px] font-semibold leading-6 text-slate-700 sm:text-[14px]">
                {hotspot.narrationVi}
              </p>

              {hotspot.keyFactVi && (
                <div className="stage1-key-fact mt-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-yellow-50 via-amber-50 to-orange-50 p-3 shadow-sm shadow-amber-100/60">
                  <p className="text-[9px] font-black uppercase tracking-wide text-amber-700">
                    Điều thú vị cần nhớ
                  </p>
                  <p className="mt-1 text-[11px] font-black leading-4 text-slate-800">
                    {hotspot.keyFactVi}
                  </p>
                </div>
              )}
            </div>

            {hotspot.interaction ? (
              <div className="stage1-quiz shrink-0 rounded-[1.5rem] border p-4">
                <h3 className="stage1-quiz-title">
                  <span aria-hidden="true" className="stage1-quiz-symbol">?</span>
                  Thử tài trí nhớ
                </h3>
                <p className="text-[13px] font-black leading-6 text-slate-800 sm:text-[14px]">
                  {hotspot.interaction.questionVi}
                </p>

                <div className="stage-one-answer-options mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {options.map(option => {
                    const active = selected === option.id;
                    let className =
                      'border-amber-200 bg-[#fffefa] text-slate-800 hover:border-amber-400';

                    if (submitted && correct && option.isCorrect) {
                      className =
                        'border-emerald-400 bg-emerald-50 text-emerald-800';
                    } else if (submitted && !correct && active) {
                      className = 'border-rose-400 bg-rose-50 text-rose-700';
                    } else if (active) {
                      className =
                        'border-sky-600 bg-sky-50 text-sky-900';
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        disabled={submitted || wrongLocked}
                        onClick={() => choose(option.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-[13px] font-bold leading-5 transition sm:text-[14px] ${className}`}
                      >
                        {option.textVi}
                        {active && !submitted && <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {options.length !== 2 && <p role="alert" className="text-sm text-rose-700">Câu hỏi chưa đủ đáp án hợp lệ. Em hãy báo thầy cô để cập nhật nội dung.</p>}
                {submitted && (
                  <p
                    role="status"
                    className={`mt-2 rounded-xl p-3 text-[13px] font-bold leading-5 sm:text-[14px] ${correct
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-800 border border-rose-300'}`}
                  >
                    {correct
                      ? (index < station.hotspots.length - 1
                          ? `Chính xác! Em đã mở Điểm ${index + 2}. Hãy tiếp tục khám phá nhé!`
                          : 'Chính xác! Em đã hoàn thành câu hỏi ở điểm cuối.')
                      : 'Gợi ý: Em xem lại ảnh hoặc nghe lại lời thuyết minh nhé!'}
                  </p>
                )}

                <div className="mt-3">
                  {!submitted && (
                    <button
                      type="button"
                      disabled={options.length !== 2 || !selected || wrongLocked}
                      onClick={check}
                      className="w-full rounded-xl py-3.5 text-sm font-black transition enabled:bg-gradient-to-r enabled:from-orange-700 enabled:to-amber-700 enabled:text-white enabled:shadow-md enabled:hover:from-orange-800 enabled:hover:to-amber-800 disabled:bg-slate-100 disabled:text-slate-600"
                    >
                      KIỂM TRA
                    </button>
                  )}


                </div>
              </div>
            ) : null}

            <div className="stage1-progress-strip flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2" aria-label="Tiến độ điểm chạm">
              {station.hotspots.map((item, itemIndex) => <span key={item.id} className={`h-2 flex-1 rounded-full ${itemIndex === index ? 'bg-orange-500' : completedHotspotIds.has(item.id) ? 'bg-emerald-400' : 'bg-slate-200'}`} />)}
            </div>
            <div className="stage1-point-navigation flex gap-2" aria-label="Chuyển điểm khám phá">
              <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold disabled:opacity-40"><ChevronLeft className="inline h-4 w-4" />Trước</button>
              <button type="button" onClick={next} disabled={!freeReview && !explored} className="min-h-11 flex-1 rounded-xl bg-orange-500 px-3 py-2 text-sm font-bold text-white disabled:opacity-40">{index === station.hotspots.length - 1 ? 'Hoàn thành' : 'Tiếp theo'}<ChevronRight className="inline h-4 w-4" /></button>
            </div>

          </aside>
        </div>

      </section>

      {showImage && (
        <LessonOverlay><div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-6">
          <div className="grid h-[92dvh] max-h-[92dvh] min-h-0 w-full max-w-6xl grid-rows-[minmax(0,.8fr)_minmax(0,1fr)] overflow-hidden rounded-[2rem] border border-orange-200 bg-[#fffaf2] shadow-2xl lg:grid-cols-[minmax(0,1.55fr)_minmax(0,.75fr)] lg:grid-rows-1">
            <div className="relative flex min-h-0 flex-col bg-white">
              <div className="shrink-0 p-4">
                <h3 className="mb-3 pr-10 text-xl font-black text-slate-950">{previewHotspot.titleVi}</h3>
                <NarrationButton state={narrationState} onClick={() => { if (playing) audioService.pauseNarration(); else if (paused) audioService.resumeNarration(); else speakPreview(); }} />
              </div>
              <LearningImage
                key={previewHotspot.id + previewHotspot.image}
                honestFallback
                src={previewHotspot.image}
                alt={previewHotspot.titleVi}
                className="min-h-0 w-full flex-1 object-contain"
                onError={event => {
                  const img = event.currentTarget;
                  if (img.dataset.fallback === 'default') return;
                  if (img.dataset.fallback !== 'cover' && previewHotspot.image !== station.coverImage) {
                    img.dataset.fallback = 'cover';
                    img.src = station.coverImage;
                    return;
                  }
                  img.dataset.fallback = 'default';
                  img.src = DEFAULT_APP_BACKGROUND_DATA_URL;
                }}
              />

              {freeReview && (
                <div className="absolute bottom-5 left-5 right-5 flex justify-between">
                  <button
                    type="button"
                    disabled={(previewIndex ?? index) === 0}
                    onClick={() => {
                      const nextPreview = Math.max(0, (previewIndex ?? index) - 1);
                      audioService.stopNarration();
                      setPreviewIndex(nextPreview);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/95 px-4 py-2 text-xs font-black text-slate-700 shadow disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={(previewIndex ?? index) === station.hotspots.length - 1}
                    onClick={() => {
                      const nextPreview = Math.min(station.hotspots.length - 1, (previewIndex ?? index) + 1);
                      audioService.stopNarration();
                      setPreviewIndex(nextPreview);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/95 px-4 py-2 text-xs font-black text-orange-700 shadow disabled:opacity-40"
                  >
                    Tiếp
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="relative h-full min-h-0 overflow-y-auto overscroll-contain p-5 pb-8 sm:p-7 sm:pb-9">
              <RealPhotoGallery stationId={station.id} index={station.hotspots.findIndex(p=>p.id===previewHotspot.id)}/>

              <button
                type="button"
                onClick={() => {
                  audioService.stopNarration();
                  setShowImage(false);
                  setPreviewIndex(null);
                }}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700"
                aria-label="Đóng ảnh lớn"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mt-5 rounded-2xl border border-orange-100 bg-white p-4">
                <p className="text-sm font-semibold leading-6 text-slate-700">
                  {previewHotspot.narrationVi}
                </p>
              </div>

              {previewHotspot.keyFactVi && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-[10px] font-black uppercase text-orange-700">
                    Điều thú vị cần nhớ
                  </p>
                  <p className="mt-1 text-sm font-black text-slate-800">
                    {previewHotspot.keyFactVi}
                  </p>
                </div>
              )}

              {narrationMessage&&<p role="status" className="mt-3 text-sm text-amber-950">{narrationMessage}</p>}

            </div>
          </div>
        </div></LessonOverlay>
      )}

      {showReward && (
        <RewardClaimModal
          reward={station.rewards.find(reward => reward.stage === 1) || station.rewards[0]}
          stage={1}
          alreadyClaimed={
            !readOnly &&
            progress.rewardsCollected.includes(
              station.rewards.find(reward => reward.stage === 1)?.id || ''
            )
          }
          onClaim={() => {
            if (!readOnly) {
              const reward = station.rewards.find(item => item.stage === 1);
              if (reward) {
                progressService.claimReward(studentId, station.id, reward.id);
              }
            }
          }}
          onContinue={() => {
            if(!freeReview&&!allHotspotsAnswered(station.hotspots,[...completedHotspotIds]))return;
            setShowReward(false);
            onCompleteStage();
          }}
        />
      )}
    </div>
  );
};
