import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Heart,
  HelpCircle,
  Layers,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  RotateCw,
  Send,
  Share2,
  Sparkles,
  Star,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ClassItem, ClassMaterial, ClassQuizResult, ScreenType, UserProfile } from '../../types';
import { courseService } from '../../services/courseService';
import { videoProviderService } from '../../services/videoProviderService';
import { storageService } from '../../services/storageService';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { AutoPositionPopover } from '../common/AutoPositionPopover';
import { studyTrackerService } from '../../services/studyTrackerService';
import { MathMarkdownRenderer } from '../common/MathMarkdownRenderer';

interface ClassDetailScreenProps {
  classItem: ClassItem;
  user: UserProfile | null;
  onNavigate: (screen: ScreenType) => void;
  onSelectClass: (nextClass: ClassItem) => void;
  onStartQuiz?: (examId: string) => void;
  onBack?: () => void;
}

export const ClassDetailScreen: React.FC<ClassDetailScreenProps> = ({
  classItem,
  user,
  onNavigate,
  onSelectClass,
  onStartQuiz,
  onBack,
}) => {
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: `class_detail_${classItem.id}`,
      pageTitleBn: classItem?.titleBn || 'ক্লাস বিস্তারিত',
      pageType: 'class_detail',
    },
    {
      pageTitleBn: classItem?.titleBn || 'ক্লাস বিস্তারিত',
      pageType: 'class_detail',
    }
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const course = courseService.getCourseById(classItem.courseId);
  const courseClasses = courseService.getClassesByCourse(classItem.courseId);

  // Find previous and next classes
  const currentIndex = courseClasses.findIndex((c) => c.id === classItem.id);
  const prevClass = currentIndex > 0 ? courseClasses[currentIndex - 1] : null;
  const nextClass = currentIndex < courseClasses.length - 1 ? courseClasses[currentIndex + 1] : null;

  // Video playback states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(classItem.watchProgressSeconds || 0);
  const [totalDurationSec, setTotalDurationSec] = useState(classItem.durationMinutes * 60);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const speedButtonRef = useRef<HTMLButtonElement | null>(null);
  const [showResumeBanner, setShowResumeBanner] = useState(
    (classItem.watchProgressSeconds || 0) > 30 && !classItem.isCompleted
  );

  // Bookmark & completion states
  const [isBookmarked, setIsBookmarked] = useState(
    courseService.isBookmarked('class', classItem.id)
  );
  const [isCompleted, setIsCompleted] = useState(classItem.isCompleted || false);
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = courseService.subscribe(() => {
      const updated = courseService
        .getClassesByCourse(classItem.courseId)
        .find((c) => c.id === classItem.id);
      if (updated) {
        setIsCompleted(Boolean(updated.isCompleted));
      }
      setIsBookmarked(courseService.isBookmarked('class', classItem.id));
      setSyncTick((t) => t + 1);
    });
    return () => unsub();
  }, [classItem.id, classItem.courseId]);

  // Active Tab: 'materials' | 'quiz' | 'questions' | 'discussion'
  const [activeTab, setActiveTab] = useState<'materials' | 'quiz' | 'questions' | 'discussion'>('materials');

  // Quiz states
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<ClassQuizResult | null>(
    courseService.getClassQuizResult(classItem.id, user?.id || 'usr_hasib_01') || null
  );

  // Discussion state (starts empty until students/instructor post)
  const [messages, setMessages] = useState<
    { id: string; user: string; text: string; time: string; isInstructor?: boolean }[]
  >([]);
  const [chatInput, setChatInput] = useState('');

  // Sync video element time and progress
  useEffect(() => {
    if (videoRef.current && (classItem.watchProgressSeconds || 0) > 0) {
      videoRef.current.currentTime = classItem.watchProgressSeconds || 0;
    }
  }, [classItem.id]);

  const lastSyncedVideoSecRef = useRef(0);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      setCurrentTimeSec(current);
      if (videoRef.current.duration) {
        setTotalDurationSec(videoRef.current.duration);
      }
      // Save progress to storage periodically
      const secInt = Math.floor(current);
      if (secInt >= 5 && secInt % 5 === 0) {
        courseService.saveVideoProgress(classItem.id, current, user?.id || 'usr_hasib_01');
      }
      if (secInt >= 10 && Math.abs(secInt - lastSyncedVideoSecRef.current) >= 10) {
        lastSyncedVideoSecRef.current = secInt;
        studyTrackerService.recordClassVideoProgress(classItem, course, current, false, user);
      }
    }
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
    setIsCompleted(true);
    courseService.markClassCompleted(classItem.id, user?.id || 'usr_hasib_01');
    studyTrackerService.recordClassVideoProgress(classItem, course, totalDurationSec, true, user);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTimeSec(newTime);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
    courseService.saveVideoProgress(classItem.id, newTime, user?.id || 'usr_hasib_01');
  };

  const handleSkip = (seconds: number) => {
    if (videoRef.current) {
      const target = Math.max(0, Math.min(totalDurationSec, videoRef.current.currentTime + seconds));
      videoRef.current.currentTime = target;
      setCurrentTimeSec(target);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setShowSpeedMenu(false);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleToggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        videoRef.current.requestFullscreen().catch(() => {});
      }
    }
  };

  const handleToggleBookmark = () => {
    const newState = courseService.toggleBookmark(
      'class',
      classItem.id,
      classItem.titleBn,
      `${classItem.teacherNameBn} • ${classItem.subjectNameBn || 'ক্লাস'}`,
      classItem.thumbnailUrl
    );
    setIsBookmarked(newState);
  };

  const handleMarkComplete = () => {
    courseService.markClassCompleted(classItem.id, user?.id || 'usr_hasib_01');
    setIsCompleted(true);
  };

  const handleQuizAnswerSelect = (questionId: string, optionIndex: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleQuizSubmit = () => {
    const res = courseService.submitClassQuiz(
      classItem.quiz?.id || 'quiz_default',
      classItem.id,
      classItem.courseId,
      quizAnswers,
      user?.id || 'usr_hasib_01',
      user?.name || 'শিক্ষার্থী'
    );
    setQuizResult(res);
    setQuizSubmitted(true);
    if (res.isPassed) {
      setIsCompleted(true);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `msg_${Date.now()}`,
        user: user?.name || 'শিক্ষার্থী',
        text: chatInput.trim(),
        time: 'এখনই',
      },
    ]);
    setChatInput('');
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-20">
      {/* Top Breadcrumb Header */}
      <div className="bg-slate-950/90 border-b border-slate-800 px-4 py-3 sticky top-0 z-30 flex items-center justify-between">
        <button
          onClick={() => {
            if (onBack) onBack();
            else if (course) onNavigate('course_detail');
            else onNavigate('courses');
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="truncate max-w-[220px] sm:max-w-md">
            {course?.titleBn || 'কোর্স বিস্তারিত'}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <FormatAdminManageButton formatKeyOrId={classItem.id} formatTitle={classItem.titleBn} variant="icon" />
          <AdminQuickEditToggle tone="dark" compact />
          <button
            onClick={handleToggleBookmark}
            className={`p-2 rounded-full border transition-all ${
              isBookmarked
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
            title="ক্লাস বুকমার্ক করুন"
          >
            <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-rose-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Learning Container */}
      <div className="max-w-5xl mx-auto px-0 sm:px-4 pt-0 sm:pt-4 space-y-4">
        {/* Video Player Card */}
        <EditableElement elementKey="class_video_card" titleBn="ভিডিও প্লেয়ার ও লেকচার">
        <div className="bg-black sm:rounded-3xl overflow-hidden border-b sm:border border-slate-800 shadow-2xl relative">
          {/* Resume Prompt Overlay Banner */}
          {showResumeBanner && (
            <div className="absolute top-3 left-3 right-3 z-20 bg-blue-900/90 backdrop-blur-md text-white p-3 rounded-2xl border border-blue-400/30 flex items-center justify-between text-xs font-bold shadow-lg">
              <span>
                আপনি আগে এই ক্লাসের {formatTime(classItem.watchProgressSeconds || 0)} মিনিট পর্যন্ত দেখেছিলেন।
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowResumeBanner(false)}
                  className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[11px]"
                >
                  প্রথম থেকে
                </button>
                <button
                  onClick={() => {
                    setShowResumeBanner(false);
                    if (videoRef.current) {
                      videoRef.current.currentTime = classItem.watchProgressSeconds || 0;
                      videoRef.current.play();
                      setIsPlaying(true);
                    }
                  }}
                  className="px-3 py-1 bg-blue-500 hover:bg-blue-600 rounded-lg text-[11px] font-black"
                >
                  চালিয়ে যান
                </button>
              </div>
            </div>
          )}

          {/* HTML5 Video or Native Player */}
          <div className="relative aspect-video w-full bg-black flex items-center justify-center">
            {classItem.videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={classItem.videoUrl}
                  poster={classItem.thumbnailUrl}
                  className="w-full h-full object-contain cursor-pointer"
                  onClick={togglePlay}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleVideoEnded}
                  playsInline
                />

                {/* Centered Play overlay if paused */}
                {!isPlaying && (
                  <button
                    onClick={togglePlay}
                    className="absolute inset-0 m-auto w-16 h-16 bg-blue-600/90 hover:bg-blue-600 text-white rounded-full flex items-center justify-center shadow-xl backdrop-blur-xs transition-transform hover:scale-110 active:scale-95"
                  >
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </button>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-400">
                <Video className="w-10 h-10 text-slate-500" />
                <p className="text-xs font-bold text-slate-300">এই ক্লাসের ভিডিও এখনো যুক্ত করা হয়নি</p>
              </div>
            )}
          </div>

          {/* Custom Video Controls Bar */}
          <div className="bg-slate-950 p-3 sm:p-4 space-y-2 border-t border-slate-800">
            {/* Progress Slider */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">{formatTime(currentTimeSec)}</span>
              <input
                type="range"
                min={0}
                max={totalDurationSec || 100}
                value={currentTimeSec}
                onChange={handleSeek}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <span className="text-[11px] font-mono text-slate-400">{formatTime(totalDurationSec)}</span>
            </div>

            {/* Bottom Controls Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  onClick={togglePlay}
                  className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                </button>

                <button
                  onClick={() => handleSkip(-10)}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-0.5 text-xs font-bold"
                  title="১০ সেকেন্ড পিছিয়ে যান"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-[10px]">১০</span>
                </button>

                <button
                  onClick={() => handleSkip(10)}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-0.5 text-xs font-bold"
                  title="১০ সেকেন্ড এগিয়ে যান"
                >
                  <RotateCw className="w-4 h-4" />
                  <span className="text-[10px]">১০</span>
                </button>

                <button
                  onClick={toggleMute}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Playback Speed Menu */}
                <div className="relative">
                  <button
                    ref={speedButtonRef}
                    type="button"
                    onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors"
                  >
                    {playbackSpeed}x গতি
                  </button>

                  <AutoPositionPopover
                    isOpen={showSpeedMenu}
                    onClose={() => setShowSpeedMenu(false)}
                    anchorRef={speedButtonRef}
                    preferredPlacement="top"
                    align="right"
                    matchAnchorWidth={false}
                    minWidth={96}
                    maxHeight={260}
                    className="bg-slate-900 border border-slate-700 rounded-2xl p-1 shadow-xl"
                    ariaLabel="ভিডিও প্লেব্যাক গতি"
                  >
                    <div className="flex flex-col gap-1 overflow-y-auto overscroll-contain">
                      {[0.75, 1, 1.25, 1.5, 2].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleSpeedChange(s)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-xl text-left transition-colors ${
                            playbackSpeed === s
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </AutoPositionPopover>
                </div>

                <button
                  onClick={handleToggleFullscreen}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                  title="ফুলস্ক্রিন"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* Previous & Next Class Nav Bar */}
        <div className="px-4 sm:px-0 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              if (prevClass) onSelectClass(prevClass);
            }}
            disabled={!prevClass}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all border ${
              prevClass
                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
                : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>পূর্ববর্তী ক্লাস</span>
          </button>

          {/* Mark Complete Toggle Button */}
          <button
            onClick={handleMarkComplete}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all border ${
              isCompleted
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-blue-600 hover:bg-blue-700 border-blue-500 text-white shadow-md'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isCompleted ? 'ক্লাস সম্পন্ন হয়েছে ✓' : 'ক্লাস সম্পন্ন মার্ক করুন'}</span>
          </button>

          <button
            onClick={() => {
              if (nextClass) onSelectClass(nextClass);
            }}
            disabled={!nextClass}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all border ${
              nextClass
                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
                : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <span>পরবর্তী ক্লাস</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Class Metadata & Instructor Info */}
        <EditableElement elementKey="class_metadata" titleBn="ক্লাস তথ্য ও শিক্ষক পরিচিতি">
        <div className="px-4 sm:px-0 space-y-3">
          <div className="bg-slate-800/80 rounded-3xl p-5 border border-slate-700/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-400/30 px-2.5 py-0.5 rounded-full">
                  {classItem.subjectNameBn || 'উচ্চতর গণিত'}
                </span>
                {classItem.subtopicNameBn && (
                  <span className="text-[10px] font-bold text-slate-300 bg-slate-700 px-2.5 py-0.5 rounded-full">
                    {classItem.subtopicNameBn}
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {classItem.durationMinutes} মিনিট
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-black text-white leading-tight">
              {classItem.titleBn}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              {classItem.descriptionBn}
            </p>

            {/* Teacher Details Strip */}
            <div className="pt-2 border-t border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {classItem.teacherAvatarUrl ? (
                  <img
                    src={classItem.teacherAvatarUrl}
                    alt={classItem.teacherNameBn}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-600"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm border border-slate-600 shrink-0">
                    {(classItem.teacherNameBn || 'শ').trim().charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-bold text-white">{classItem.teacherNameBn}</h4>
                  <p className="text-[10px] text-blue-300">Hasib Learn ফ্যাকাল্টি</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        </EditableElement>

        {/* Learning Workspace Tabs */}
        <div className="px-4 sm:px-0">
          <div className="flex border-b border-slate-800 gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('materials')}
              className={`pb-3 px-3 text-xs font-bold transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'materials'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>লেকচার শিট ও PDF</span>
            </button>

            <button
              onClick={() => setActiveTab('quiz')}
              className={`pb-3 px-3 text-xs font-bold transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'quiz'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>ক্লাস কুইজ টেস্ট</span>
            </button>

            <button
              onClick={() => setActiveTab('discussion')}
              className={`pb-3 px-3 text-xs font-bold transition-all relative whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'discussion'
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>আলোচনা ও প্রশ্নোত্তর</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Materials & PDFs */}
        {activeTab === 'materials' && (
          <div className="px-4 sm:px-0 space-y-3">
            <div className="bg-slate-800/60 rounded-3xl p-4 sm:p-5 border border-slate-700/80 space-y-3">
              <h3 className="text-sm font-bold text-white">ডাউনলোডযোগ্য লেকচার শিট ও হ্যান্ডনোট</h3>

              {classItem.materials && classItem.materials.length > 0 ? (
                <div className="space-y-2.5">
                  {classItem.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3.5 rounded-2xl bg-slate-900 border border-slate-700/80 flex items-center justify-between gap-3 hover:border-blue-500/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-500/20 text-blue-300 rounded-xl">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white">{mat.titleBn}</h4>
                          <p className="text-[10px] text-slate-400">
                            {mat.fileSize || 'PDF'} • {mat.pageCount ? `${mat.pageCount} পৃষ্ঠা` : 'ডাউনলোডযোগ্য'}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => storageService.downloadMaterial(mat.url, `${mat.titleBn}.pdf`)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>ডাউনলোড</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">এই ক্লাসের কোনো ফাইল নেই।</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Class Quiz */}
        {activeTab === 'quiz' && (
          <div className="px-4 sm:px-0 space-y-4">
            <div className="bg-slate-800/80 rounded-3xl p-4 sm:p-5 border border-slate-700/80 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white">
                    {classItem.quiz?.titleBn || 'ক্লাস মূল্যায়ন কুইজ'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {classItem.quiz?.descriptionBn || 'ক্লাসের লেকচার বোঝার পর পরীক্ষা দিন।'}
                  </p>
                </div>
                <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 rounded-xl text-xs font-bold">
                  পাস: {classItem.quiz?.passMarks || 4} নম্বর
                </span>
              </div>

              {/* Quiz Score Result Banner if submitted */}
              {quizResult && (
                <div
                  className={`p-4 rounded-2xl border text-center space-y-2 ${
                    quizResult.isPassed
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <div className="text-2xl font-black">
                    {quizResult.score} / {quizResult.totalMarks}
                  </div>
                  <p className="text-xs font-bold">
                    {quizResult.isPassed
                      ? '🎉 চমৎকার! আপনি সফলভাবে ক্লাস কুইজে উত্তীর্ণ হয়েছেন এবং ক্লাস সম্পন্ন হয়েছে।'
                      : 'আরেকটু মনোযোগ দিয়ে ভিডিও লেকচারটি দেখে আবার চেষ্টা করুন।'}
                  </p>
                </div>
              )}

              {/* Quiz Question List */}
              <div className="space-y-4">
                {(classItem.quiz?.questions || []).map((q, qIndex) => (
                  <div key={q.id} className="p-4 bg-slate-900 rounded-2xl border border-slate-700/70 space-y-3">
                    <div className="font-math text-xs sm:text-sm font-bold text-white leading-snug">
                      <span className="text-blue-400 font-bold mr-1.5">{qIndex + 1}.</span>
                      <MathMarkdownRenderer content={q.questionBn} inline />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIndex) => {
                        const isSelected = quizAnswers[q.id] === optIndex;
                        const isCorrect = q.correctAnswer === optIndex;
                        const showFeedback = quizSubmitted;

                        let btnStyle = 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-750 hover:border-slate-600';
                        if (showFeedback) {
                          if (isCorrect) {
                            btnStyle = 'bg-emerald-950 border-emerald-500 text-emerald-100 font-bold ring-2 ring-emerald-500/30';
                          } else if (isSelected && !isCorrect) {
                            btnStyle = 'bg-rose-950 border-rose-500 text-rose-100 font-bold ring-2 ring-rose-500/30';
                          } else {
                            btnStyle = 'bg-slate-800/80 border-slate-750 text-slate-300';
                          }
                        } else if (isSelected) {
                          btnStyle = 'bg-blue-600 border-blue-400 text-white font-bold ring-2 ring-blue-400/30';
                        }

                        return (
                          <button
                            key={optIndex}
                            onClick={() => handleQuizAnswerSelect(q.id, optIndex)}
                            className={`p-3.5 rounded-2xl border-2 text-sm text-left flex items-center gap-3 transition-all ${btnStyle}`}
                          >
                            <span className="w-7 h-7 rounded-xl bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
                              {String.fromCharCode(65 + optIndex)}
                            </span>
                            <span className="font-math leading-relaxed break-words whitespace-normal flex-1 font-medium">
                              <MathMarkdownRenderer content={opt} inline />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && q.explanationBn && (
                      <div className="font-math p-3 bg-blue-950/50 border border-blue-800/40 rounded-xl text-xs text-blue-200 leading-relaxed">
                        <span className="font-bold text-blue-300 mr-1">ব্যাখ্যা:</span>
                        <MathMarkdownRenderer content={q.explanationBn} inline />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Submit / Retake Actions */}
              <div className="pt-2 flex justify-end gap-2">
                {quizSubmitted ? (
                  <button
                    onClick={() => {
                      setQuizSubmitted(false);
                      setQuizAnswers({});
                    }}
                    className="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition-all"
                  >
                    পুনরায় কুইজ দিন
                  </button>
                ) : (
                  <button
                    onClick={handleQuizSubmit}
                    disabled={Object.keys(quizAnswers).length === 0}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-md transition-all"
                  >
                    কুইজ সাবমিট করুন
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Discussion & Q&A */}
        {activeTab === 'discussion' && (
          <div className="px-4 sm:px-0 space-y-4">
            <div className="bg-slate-800/80 rounded-3xl p-4 sm:p-5 border border-slate-700/80 space-y-4">
              <h3 className="text-sm font-bold text-white">ক্লাস ফোরাম ও শিক্ষক প্রশ্নোত্তর</h3>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                      m.isInstructor
                        ? 'bg-blue-950/40 border-blue-500/40 text-blue-100'
                        : 'bg-slate-900 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white flex items-center gap-1">
                        {m.user}
                        {m.isInstructor && (
                          <span className="text-[9px] bg-blue-500 text-white px-1.5 py-0.2 rounded font-black">
                            ইন্সট্রাক্টর
                          </span>
                        )}
                      </span>
                      <span className="text-slate-500">{m.time}</span>
                    </div>
                    <p className="leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="আপনার প্রশ্ন বা মতামত লিখুন..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>পাঠান</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
