import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  StickyNote,
  Video,
} from 'lucide-react';
import { StudyItem, UserProfile } from '../../types';
import { UniversalModal } from '../common/UniversalModal';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';
import {
  formatStudyDurationBn,
  studyTrackerService,
} from '../../services/studyTrackerService';
import { universalFormatService } from '../../services/universalFormatService';
import { courseService } from '../../services/courseService';
import { hierarchyService } from '../../services/hierarchyService';
import { contentService } from '../../services/contentService';
import { bcsPreliminaryService } from '../../services/bcsPreliminaryService';
import { authService } from '../../services/authService';
import { usePersistentDraft } from '../../hooks/usePersistentDraft';
import { readDraft } from '../../utils/draftStorage';

interface StudyReaderModalProps {
  isOpen: boolean;
  item: StudyItem | null;
  user: UserProfile | null;
  onClose: () => void;
  onProgressUpdated?: () => void;
}

export const StudyReaderModal: React.FC<StudyReaderModalProps> = ({
  isOpen,
  item,
  user,
  onClose,
  onProgressUpdated,
}) => {
  const isAdmin = authService.isVerifiedAdmin(user);
  const [completedUnits, setCompletedUnits] = useState(0);
  const noteDraftKey = item?.id ? `note_study_${item.id}` : '';
  const [noteDraft, setNoteDraft, clearNoteDraft] = usePersistentDraft<string>(
    noteDraftKey,
    item?.personalNote || '',
    { enabled: Boolean(noteDraftKey) }
  );
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [timerRunning, setTimerRunning] = useState(true);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [readQuestionIds, setReadQuestionIds] = useState<Set<string>>(new Set());
  const [checkedClassIds, setCheckedClassIds] = useState<Set<string>>(new Set());
  const [checkedTopicIds, setCheckedTopicIds] = useState<Set<string>>(new Set());
  const unsavedSecondsRef = useRef(0);
  const activeItemRef = useRef<StudyItem | null>(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    if (!isOpen || !item) return;
    activeItemRef.current = item;
    setCompletedUnits(item.completedUnits);
    const savedNote = noteDraftKey ? readDraft<string>(noteDraftKey) : { found: false };
    if (!savedNote.found) {
      setNoteDraft(item.personalNote || '');
    }
    setIsBookmarked(item.isBookmarked);
    setIsFavorite(item.isFavorite);
    setSessionSeconds(0);
    unsavedSecondsRef.current = 0;
    setTimerRunning(true);
    setRevealedAnswers({});
    setConfirmResetOpen(false);

    if (item.sourceType === 'universal_format' && item.formatId) {
      const bcsMap = bcsPreliminaryService.getCachedReadingProgress();
      setReadQuestionIds(new Set(bcsMap[item.formatId] || []));
    }
    if (item.sourceType === 'course' && item.courseId) {
      const classes = courseService.getClassesByCourse(item.courseId);
      setCheckedClassIds(new Set(classes.filter((c) => c.isCompleted).map((c) => c.id)));
    }
    if (item.sourceType === 'subject' && item.subjectId) {
      const topics = hierarchyService.getTopics(item.subjectId, false);
      setCheckedTopicIds(new Set(topics.slice(0, item.completedUnits).map((t) => t.id)));
    }
  }, [isOpen, item?.id]);

  // Live reading timer ticks every second and flushes every 15s (only after >= 5s real reading)
  useEffect(() => {
    if (!isOpen || !item || !timerRunning) return;
    const interval = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
      unsavedSecondsRef.current += 1;
      if (unsavedSecondsRef.current >= 15) {
        const delta = unsavedSecondsRef.current;
        unsavedSecondsRef.current = 0;
        studyTrackerService
          .updateItemProgress(item, { addSeconds: delta }, user)
          .then(() => onProgressUpdated?.());
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, item?.id, timerRunning]);

  const flushAndClose = async () => {
    const current = activeItemRef.current;
    const pendingSec = unsavedSecondsRef.current;
    unsavedSecondsRef.current = 0;
    if (current && (pendingSec >= 5 || (sessionSeconds >= 5 && pendingSec > 0))) {
      await studyTrackerService.updateItemProgress(current, { addSeconds: pendingSec }, user);
      onProgressUpdated?.();
    }
    onClose();
  };

  const formatData = useMemo(() => {
    if (!item || item.sourceType !== 'universal_format' || !item.formatId) return null;
    return universalFormatService.getFormatById(item.formatId) || null;
  }, [item?.id, item?.formatId]);

  const formatQuestions = useMemo(() => {
    if (!formatData) return [];
    return (formatData.questions || []).filter((q) => !q.isDeleted && (isAdmin || q.status === 'published'));
  }, [formatData, isAdmin]);

  const noteData = useMemo(() => {
    if (!item || item.sourceType !== 'note') return null;
    return contentService.getNoteById(item.sourceId) || null;
  }, [item?.id, item?.sourceId]);

  const courseClasses = useMemo(() => {
    if (!item || item.sourceType !== 'course' || !item.courseId) return [];
    return courseService.getClassesByCourse(item.courseId);
  }, [item?.id, item?.courseId]);

  const subjectTopics = useMemo(() => {
    if (!item || item.sourceType !== 'subject' || !item.subjectId) return [];
    return hierarchyService.getTopics(item.subjectId, false);
  }, [item?.id, item?.subjectId]);

  if (!isOpen || !item) return null;

  const totalUnits = Math.max(1, item.totalUnits);
  const pct = Math.min(100, Math.max(0, Math.round((completedUnits / totalUnits) * 100)));

  const handleSetUnits = async (nextVal: number, unitLabel?: string) => {
    const clamped = Math.max(0, Math.min(totalUnits, Math.round(nextVal)));
    setCompletedUnits(clamped);
    const deltaSec = unsavedSecondsRef.current;
    unsavedSecondsRef.current = 0;
    await studyTrackerService.updateItemProgress(
      item,
      { completedUnits: clamped, addSeconds: deltaSec, lastUnitLabel: unitLabel },
      user
    );
    onProgressUpdated?.();
  };

  const handleMarkComplete = async () => {
    setCompletedUnits(totalUnits);
    const deltaSec = unsavedSecondsRef.current;
    unsavedSecondsRef.current = 0;
    await studyTrackerService.updateItemProgress(
      item,
      { markCompleted: true, addSeconds: deltaSec },
      user
    );
    onProgressUpdated?.();
  };

  const handleReset = async () => {
    setCompletedUnits(0);
    setReadQuestionIds(new Set());
    setCheckedClassIds(new Set());
    setCheckedTopicIds(new Set());
    unsavedSecondsRef.current = 0;
    setConfirmResetOpen(false);
    await studyTrackerService.updateItemProgress(item, { reset: true }, user);
    onProgressUpdated?.();
    onClose();
  };

  const handleReRead = async () => {
    setCompletedUnits(0);
    await studyTrackerService.updateItemProgress(
      item,
      { completedUnits: 0, reRead: true },
      user
    );
    onProgressUpdated?.();
  };

  const handleToggleBookmark = async () => {
    const next = !isBookmarked;
    setIsBookmarked(next);
    await studyTrackerService.updateItemProgress(item, { isBookmarked: next }, user);
    onProgressUpdated?.();
  };

  const handleToggleFavorite = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    await studyTrackerService.updateItemProgress(item, { isFavorite: next }, user);
    onProgressUpdated?.();
  };

  const handleSaveNote = async () => {
    await studyTrackerService.updateItemProgress(item, { personalNote: noteDraft }, user);
    clearNoteDraft();
    setNoteSavedToast(true);
    setTimeout(() => setNoteSavedToast(false), 2000);
    onProgressUpdated?.();
  };

  const toggleFormatQuestionRead = async (qId: string, qIndex: number) => {
    if (!item.formatId) return;
    const nextSet = new Set(readQuestionIds);
    const willRead = !nextSet.has(qId);
    if (willRead) nextSet.add(qId);
    else nextSet.delete(qId);
    setReadQuestionIds(nextSet);
    await bcsPreliminaryService.toggleQuestionRead(item.formatId, qId, willRead);
    await handleSetUnits(nextSet.size, `প্রশ্ন ${qIndex + 1}`);
  };

  const toggleCourseClass = async (clsId: string, titleBn: string) => {
    const nextSet = new Set(checkedClassIds);
    if (nextSet.has(clsId)) {
      nextSet.delete(clsId);
    } else {
      nextSet.add(clsId);
      courseService.markClassCompleted(clsId, user?.id || 'usr_hasib_01');
    }
    setCheckedClassIds(nextSet);
    await handleSetUnits(nextSet.size, titleBn);
  };

  const toggleSubjectTopic = async (topicId: string, titleBn: string) => {
    const nextSet = new Set(checkedTopicIds);
    if (nextSet.has(topicId)) nextSet.delete(topicId);
    else nextSet.add(topicId);
    setCheckedTopicIds(nextSet);
    await handleSetUnits(nextSet.size, titleBn);
  };

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={flushAndClose}
      title={item.titleBn}
      subtitle={[item.contentTypeLabelBn, item.subjectNameBn || item.classNameBn].filter(Boolean).join(' · ')}
      badge={item.contentTypeLabelBn}
      icon={<BookOpen className="w-5 h-5" />}
      maxWidth="2xl"
      themeColor="blue"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>
            {pct >= 100 && (
              <button
                type="button"
                onClick={handleReRead}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>আবার পড়ুন</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {pct < 100 && (
              <button
                type="button"
                onClick={handleMarkComplete}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>সম্পূর্ণ করুন</span>
              </button>
            )}
            <button
              type="button"
              onClick={flushAndClose}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              সংরক্ষণ ও বন্ধ
            </button>
          </div>
        </div>
      }
    >
      {/* Top Progress + Live Timer Strip */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer tabular-nums ${
                timerRunning
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <Clock className="w-3.5 h-3.5" />
              <span>{formatStudyDurationBn(item.timeSpentSeconds + sessionSeconds)}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`min-h-[36px] min-w-[36px] p-2 rounded-xl border cursor-pointer transition-colors ${
                isBookmarked
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
              title="বুকমার্ক"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`min-h-[36px] min-w-[36px] p-2 rounded-xl border cursor-pointer transition-colors ${
                isFavorite
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
              title="পছন্দের তালিকা"
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
            <span className="text-slate-600 dark:text-slate-300">
              {completedUnits} / {totalUnits} {item.unitLabelBn}
            </span>
            <span className="text-blue-600 dark:text-blue-400">{pct}%</span>
          </div>
        </div>

        <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              pct >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Direct Unit Stepper */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            পড়ার অগ্রগতি আপডেট করুন (অটো-সেভ চালু)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={completedUnits <= 0}
              onClick={() => handleSetUnits(completedUnits - 1)}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              aria-label="১ ইউনিট কমান"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              min={0}
              max={totalUnits}
              value={completedUnits}
              onChange={(e) => handleSetUnits(Number(e.target.value) || 0)}
              className="w-16 h-9 text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold tabular-nums"
            />
            <button
              type="button"
              disabled={completedUnits >= totalUnits}
              onClick={() => handleSetUnits(completedUnits + 1)}
              className="w-9 h-9 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-700 dark:text-blue-300 disabled:opacity-40 cursor-pointer"
              aria-label="১ ইউনিট বাড়ান"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area by Real Source Type */}
      {item.sourceType === 'note' && (
        <div className="space-y-3">
          {(item.pdfUrl || noteData?.pdfDownloadUrl) && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    সংযুক্ত PDF / বই ফাইল
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {noteData?.fileSize || 'PDF ডকুমেন্ট'} · {totalUnits} পৃষ্ঠা
                  </div>
                </div>
              </div>
              <a
                href={item.pdfUrl || noteData?.pdfDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>PDF খুলুন</span>
              </a>
            </div>
          )}

          {(item.contentMarkdownBn || noteData?.contentMarkdownBn || item.subtitleBn) && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm leading-relaxed">
              <MathMarkdownRenderer
                content={item.contentMarkdownBn || noteData?.contentMarkdownBn || item.subtitleBn || ''}
              />
            </div>
          )}
        </div>
      )}

      {item.sourceType === 'universal_format' && formatData && (
        <div className="space-y-3">
          {formatData.descriptionBn && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {formatData.descriptionBn}
            </p>
          )}

          {/* Embedded PDFs / Videos inside this format if any */}
          {item.pdfUrl && (
            <a
              href={item.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 text-xs font-bold text-blue-700 dark:text-blue-300"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                সংযুক্ত PDF পড়ুন
              </span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          {item.videoUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <video src={item.videoUrl} controls className="w-full max-h-64" />
            </div>
          )}

          {formatQuestions.length > 0 ? (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                প্রশ্ন তালিকা ({formatQuestions.length}টি) — পড়ে টিক দিন
              </div>
              {formatQuestions.slice(0, 60).map((q, idx) => {
                const isRead = readQuestionIds.has(q.id);
                const isRev = Boolean(revealedAnswers[q.id]);
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      isRead
                        ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/30 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed flex-1">
                        <span className="text-blue-600 dark:text-blue-400 font-bold mr-1.5 tabular-nums">
                          {idx + 1}.
                        </span>
                        <MathMarkdownRenderer content={q.questionBn} inline />
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFormatQuestionRead(q.id, idx)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                          isRead
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isRead ? 'পড়া হয়েছে' : 'পড়ুন'}</span>
                      </button>
                    </div>

                    {Array.isArray(q.optionsBn) && q.optionsBn.length > 0 && (
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {q.optionsBn.map((opt, oi) => {
                          const isAns =
                            isRev &&
                            (q.correctIndex === oi ||
                              (q.correctAnswerBn && opt.trim() === q.correctAnswerBn.trim()));
                          return (
                            <div
                              key={oi}
                              className={`px-2.5 py-1.5 rounded-xl border ${
                                isAns
                                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-bold'
                                  : 'border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {['ক', 'খ', 'গ', 'ঘ'][oi] || oi + 1}. {opt}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setRevealedAnswers((p) => ({ ...p, [q.id]: !p[q.id] }))}
                        className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1 cursor-pointer"
                      >
                        {isRev ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isRev ? 'উত্তর লুকান' : 'উত্তর ও ব্যাখ্যা দেখুন'}</span>
                      </button>
                    </div>

                    {isRev && (q.explanationBn || q.shortcutFormulaBn || q.correctAnswerBn) && (
                      <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                        {q.correctAnswerBn && (
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            সঠিক উত্তর: {q.correctAnswerBn}
                          </div>
                        )}
                        {q.explanationBn && (
                          <div className="text-slate-700 dark:text-slate-300">
                            <MathMarkdownRenderer content={q.explanationBn} />
                          </div>
                        )}
                        {q.shortcutFormulaBn && (
                          <div className="text-indigo-700 dark:text-indigo-300 font-semibold flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>শর্টকাট: {q.shortcutFormulaBn}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 text-xs text-slate-600 dark:text-slate-300">
              উপরের ইউনিট কন্ট্রোল ব্যবহার করে আপনার পড়ার অগ্রগতি ট্র্যাক করুন।
            </div>
          )}
        </div>
      )}

      {(item.sourceType === 'course' || item.sourceType === 'class') && (
        <div className="space-y-3">
          {item.videoUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <video src={item.videoUrl} controls className="w-full max-h-64" />
            </div>
          )}
          {item.subtitleBn && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.subtitleBn}</p>
          )}
          {courseClasses.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                ক্লাস তালিকা ({courseClasses.length}টি)
              </div>
              {courseClasses.map((cls, idx) => {
                const done = checkedClassIds.has(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => toggleCourseClass(cls.id, cls.titleBn)}
                    className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                      done
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Video className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {idx + 1}. {cls.titleBn}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cls.durationMinutes} মিনিট · {cls.teacherNameBn}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {done ? 'সম্পন্ন' : 'বাকি'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {item.sourceType === 'subject' && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
            অধ্যায় তালিকা ({subjectTopics.length}টি)
          </div>
          {subjectTopics.map((top, idx) => {
            const done = checkedTopicIds.has(top.id);
            return (
              <button
                key={top.id}
                type="button"
                onClick={() => toggleSubjectTopic(top.id, top.nameBn)}
                className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  done
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {idx + 1}. {top.nameBn}
                  </div>
                  {top.descriptionBn && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {top.descriptionBn}
                    </div>
                  )}
                </div>
                <span
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {done ? 'পড়া হয়েছে' : 'চিহ্নিত করুন'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Personal Note Section */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <StickyNote className="w-4 h-4 text-amber-500" />
            <span>ব্যক্তিগত নোট</span>
          </label>
          {noteSavedToast && (
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              নোট সংরক্ষিত হয়েছে
            </span>
          )}
        </div>
        <textarea
          rows={3}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="এই অধ্যায় বা টপিক নিয়ে আপনার ব্যক্তিগত নোট লিখে রাখুন..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-blue-500"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSaveNote}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>নোট সেভ করুন</span>
          </button>
        </div>
      </div>

      {confirmResetOpen && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-2.5">
          <div className="text-xs font-bold text-rose-900 dark:text-rose-200">
            আপনি কি নিশ্চিতভাবে "{item.titleBn}"-এর পড়ার অগ্রগতি রিসেট করতে চান?
          </div>
          <p className="text-[11px] text-rose-700 dark:text-rose-300">
            রিসেট করলে অগ্রগতি ০% হয়ে যাবে এবং পুনরায় পড়া শুরু না করা পর্যন্ত এটি Read Content তালিকা থেকে সরে যাবে।
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-[36px] px-3 py-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[36px] px-3.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              হ্যাঁ, রিসেট করুন
            </button>
          </div>
        </div>
      )}
    </UniversalModal>
  );
};
