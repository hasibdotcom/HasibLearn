import React, { useState, useEffect } from 'react';
import {
  Users,
  CreditCard,
  HelpCircle,
  Radio,
  Sliders,
  Trophy,
  ArrowRight,
  ChevronRight,
  Sparkles,
  RotateCw,
  CheckCircle2,
  X,
  Settings,
  Layers,
  ChevronLeft,
  Shuffle,
  Check,
  RotateCcw,
} from 'lucide-react';
import { toBengaliDigits } from '../../utils/bengali';
import { ScreenType } from '../../types';
import { UniversalModal } from '../common/UniversalModal';
import { EditableElement } from '../cms/EditableElement';
import {
  flashcardService,
  FlashcardSet,
  FlashcardItem,
} from '../../services/flashcardService';
import { AdminFlashcardEditorModal } from '../admin/flashcard/AdminFlashcardEditorModal';
import { useAdminEdit } from '../../context/AdminEditContext';
import { authService } from '../../services/authService';

interface StudyRoomItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBgColor: string;
  iconColor: string;
  badgeBn: string;
  badgeBgColor: string;
  targetScreen?: ScreenType;
  actionType: 'navigate' | 'flashcard_modal';
}

interface OnlineStudyRoomSectionProps {
  onNavigate: (screen: ScreenType) => void;
}

export const OnlineStudyRoomSection: React.FC<OnlineStudyRoomSectionProps> = ({ onNavigate }) => {
  const { isAdmin } = useAdminEdit();
  const [showFlashcardModal, setShowFlashcardModal] = useState(false);
  const [isAdminFlashcardOpen, setIsAdminFlashcardOpen] = useState(false);

  // Dynamic Flashcard State
  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [activeSetId, setActiveSetId] = useState<string>('');
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const loadFlashcards = () => {
    const allSets = flashcardService.getAllSets(false);
    setSets(allSets);
    const selected = activeSetId && allSets.some((s) => s.id === activeSetId)
      ? activeSetId
      : allSets[0]?.id || '';
    setActiveSetId(selected);
    if (selected) {
      const activeCards = flashcardService.getCardsBySet(selected, false);
      setCards(activeCards);
    }
  };

  useEffect(() => {
    loadFlashcards();
    const unsub = flashcardService.subscribe(() => {
      loadFlashcards();
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (activeSetId) {
      const activeCards = flashcardService.getCardsBySet(activeSetId, false);
      setCards(activeCards);
      setCurrentCardIndex(0);
      setIsFlipped(false);
    }
  }, [activeSetId]);

  const activeSet = sets.find((s) => s.id === activeSetId) || sets[0];

  const MASTERY_KEY = 'hl_flashcard_mastery_v1';
  const [mastery, setMastery] = useState<{ known: string[]; review: string[] }>(() => {
    try {
      const raw = localStorage.getItem(MASTERY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.known) && Array.isArray(parsed.review)) {
          return parsed;
        }
      }
    } catch {}
    return { known: [], review: [] };
  });

  const markCardMastery = (cardId: string, status: 'known' | 'review') => {
    setMastery((prev) => {
      const known = prev.known.filter((id) => id !== cardId);
      const review = prev.review.filter((id) => id !== cardId);
      if (status === 'known') known.push(cardId);
      else review.push(cardId);
      const next = { known, review };
      try {
        localStorage.setItem(MASTERY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleShuffleCards = () => {
    setCards((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCurrentCardIndex(0);
    setIsFlipped(false);
  };

  const handleNextCard = () => {
    if (cards.length === 0) return;
    setIsFlipped(false);
    setCurrentCardIndex((prev) => (prev < cards.length - 1 ? prev + 1 : 0));
  };

  const handlePrevCard = () => {
    if (cards.length === 0) return;
    setIsFlipped(false);
    setCurrentCardIndex((prev) => (prev > 0 ? prev - 1 : cards.length - 1));
  };

  const studyRoomItems: StudyRoomItem[] = [
    {
      id: 'room_flashcard',
      titleBn: 'ফ্ল্যাশ কার্ড (Flash Cards)',
      subtitleBn: 'কুইক রিভিশন ও গুরুত্বপূর্ণ তথ্য দ্রুত মনে রাখার জন্য স্মার্ট কার্ড ফ্লিপার',
      icon: CreditCard,
      iconBgColor: 'bg-emerald-500/10 border-emerald-200/80',
      iconColor: 'text-emerald-600',
      badgeBn: 'কুইক রিভিশন',
      badgeBgColor: 'bg-emerald-100 text-emerald-800',
      actionType: 'flashcard_modal',
    },
    {
      id: 'room_confusion',
      titleBn: 'কনফিউশন সমাধান বোর্ড',
      subtitleBn: 'পরীক্ষায় বারবার ভুল হওয়া প্রশ্ন ও কনফিউজিং অপশনগুলোর পুঙ্খানুপুঙ্খ ব্যাখ্যা',
      icon: HelpCircle,
      iconBgColor: 'bg-blue-500/10 border-blue-200/80',
      iconColor: 'text-blue-600',
      badgeBn: 'হাই-ইল্ড',
      badgeBgColor: 'bg-blue-100 text-blue-800',
      targetScreen: 'notes',
      actionType: 'navigate',
    },
    {
      id: 'room_group_study',
      titleBn: 'লাইভ গ্রুপ স্টাডি ও কুইজ',
      subtitleBn: 'সহপাঠীদের সাথে নির্দিষ্ট টপিকে লাইভ কুইজ খেলে নিজের র‍্যাঙ্কিং যাচাই করুন',
      icon: Users,
      iconBgColor: 'bg-indigo-500/10 border-indigo-200/80',
      iconColor: 'text-indigo-600',
      badgeBn: 'লাইভ কম্পিটিশন',
      badgeBgColor: 'bg-indigo-100 text-indigo-800',
      targetScreen: 'live_class',
      actionType: 'navigate',
    },
    {
      id: 'room_custom_exam',
      titleBn: 'কাস্টম টেস্ট ক্রিয়েটর',
      subtitleBn: 'নিজের পছন্দমতো অধ্যায়, প্রশ্ন সংখ্যা ও সময় নির্ধারণ করে তাৎক্ষণিক পরীক্ষা দিন',
      icon: Sliders,
      iconBgColor: 'bg-amber-500/10 border-amber-200/80',
      iconColor: 'text-amber-600',
      badgeBn: 'পারসোনালাইজড',
      badgeBgColor: 'bg-amber-100 text-amber-800',
      targetScreen: 'custom_exam_creator',
      actionType: 'navigate',
    },
  ];

  const handleCardClick = (item: StudyRoomItem) => {
    if (item.actionType === 'flashcard_modal') {
      setShowFlashcardModal(true);
      return;
    }
    if (item.targetScreen) {
      onNavigate(item.targetScreen);
    }
  };

  const currentCard = cards[currentCardIndex];

  return (
    <>
      <EditableElement
        elementKey="online_study_room_section"
        titleBn="অনলাইন স্টাডি রুম"
        type="section"
        initialData={{
          titleBn: 'অনলাইন স্টাডি রুম ও সেলফ প্র্যাকটিস',
          subtitleBn: 'সহপাঠীদের সাথে প্রস্তুতি, ফ্ল্যাশ কার্ড রিভিশন ও লাইভ মডেল টেস্ট',
        }}
      >
        <section className="space-y-3 font-hind">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/60 flex items-center justify-center text-teal-600 dark:text-teal-400 shadow-2xs">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-white tracking-tight">
                  অনলাইন স্টাডি রুম ও সেলফ প্র্যাকটিস
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  সহপাঠীদের সাথে প্রস্তুতি, ফ্ল্যাশ কার্ড রিভিশন ও লাইভ মডেল টেস্ট
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('exam_hub')}
              className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 font-bold flex items-center gap-1 group cursor-pointer transition-colors"
            >
              <span>সকল রুম</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Grid of 4 Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {studyRoomItems.map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => handleCardClick(item)}
                  className="p-3.5 rounded-2xl bg-white dark:bg-[#111A24] border border-slate-200/80 dark:border-slate-800/80 hover:border-teal-400/80 dark:hover:border-teal-500/50 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between group active:scale-[0.99] select-none"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBgColor} ${item.iconColor} group-hover:scale-105 transition-transform`}
                      >
                        <IconComp className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors leading-snug">
                            {item.titleBn}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed font-normal">
                          {item.subtitleBn}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${item.badgeBgColor}`}
                    >
                      {item.badgeBn}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <span className="flex items-center gap-1 font-medium">
                      <Sparkles className="w-3 h-3 text-teal-500" />
                      <span>{item.actionType === 'flashcard_modal' ? 'স্মার্ট ফ্লিপ কার্ড' : 'সরাসরি যুক্ত হন'}</span>
                    </span>
                    <span className="text-teal-600 dark:text-teal-400 font-bold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                      <span>{item.actionType === 'flashcard_modal' ? 'কার্ড খুলুন' : 'শুরু করুন'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </EditableElement>

      {/* ========================================================
          INTERACTIVE FLASHCARD UNIVERSAL MODAL (Screenshot 4)
         ======================================================== */}
      <UniversalModal
        isOpen={showFlashcardModal}
        onClose={() => setShowFlashcardModal(false)}
        title="ডিজিটাল স্মার্ট ফ্ল্যাশ কার্ড"
        subtitle={activeSet?.titleBn || 'ক্লিক করে উত্তর ও বিস্তারিত ব্যাখ্যা দেখুন'}
        badge="ইন্টারেক্টিভ কার্ড"
        themeColor="emerald"
        maxWidth="md"
        icon={<CreditCard className="w-5 h-5 text-teal-600 dark:text-teal-400" />}
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <button
              type="button"
              onClick={handlePrevCard}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>পূর্ববর্তী</span>
            </button>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminFlashcardOpen(true);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5 text-teal-600" />
                  <span>ম্যানেজ</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowFlashcardModal(false);
                  onNavigate('notes');
                }}
                className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer hidden sm:inline"
              >
                নোটস ও শিট
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextCard}
              className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white shadow-xs cursor-pointer inline-flex items-center gap-1"
            >
              <span>পরবর্তী কার্ড</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      >
        <div className="space-y-3 font-hind">
          {/* Set Selector Carousel / Tabs */}
          {sets.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
              {sets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSetId(s.id)}
                  className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                    activeSetId === s.id
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {s.titleBn} ({toBengaliDigits(s.totalCards)})
                </button>
              ))}
            </div>
          )}

          {/* Mastery Progress & Shuffle Bar */}
          {cards.length > 0 && (() => {
            const knownCount = cards.filter((c) => mastery.known.includes(c.id)).length;
            const pct = Math.round((knownCount / cards.length) * 100);
            return (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    আয়ত্ত করা হয়েছে: {toBengaliDigits(knownCount)}/{toBengaliDigits(cards.length)} ({toBengaliDigits(pct)}%)
                  </span>
                  <button
                    type="button"
                    onClick={handleShuffleCards}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300 font-bold hover:border-teal-400 cursor-pointer active:scale-95 transition-all"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>শাফেল</span>
                  </button>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}

          {/* Flashcard Item Box */}
          {cards.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-500">
              এই সেটে বর্তমানে কোনো কার্ড নেই।
            </div>
          ) : (
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="w-full min-h-[215px] rounded-2xl p-5 border-2 border-dashed border-teal-300 dark:border-teal-700 bg-gradient-to-br from-teal-50/50 via-white to-emerald-50/50 dark:from-teal-950/20 dark:via-[#111A24] dark:to-emerald-950/20 cursor-pointer transition-all duration-200 flex flex-col justify-between shadow-xs hover:shadow-md select-none"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-300">
                  {currentCard?.subject}
                </span>
                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                  কার্ড {toBengaliDigits(currentCardIndex + 1)} / {toBengaliDigits(cards.length)}
                </span>
              </div>

              <div className="py-3 text-center">
                {!isFlipped ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-500 font-bold tracking-wider">প্রশ্ন</p>
                    <p className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white leading-snug">
                      {currentCard?.question}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFlipped(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-xs cursor-pointer mt-2"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>উত্তর দেখুন</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 animate-in zoom-in-95">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold tracking-wider">
                      সঠিক উত্তর ও ব্যাখ্যা
                    </p>
                    <p className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-200 leading-snug">
                      {currentCard?.answer}
                    </p>
                    {currentCard?.tip && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-emerald-100/60 dark:bg-emerald-950/60 p-2 rounded-xl border border-emerald-200/60 dark:border-emerald-800">
                        টিপস: {currentCard.tip}
                      </p>
                    )}
                    <div className="flex items-center justify-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          if (currentCard) markCardMastery(currentCard.id, 'known');
                          handleNextCard();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          currentCard && mastery.known.includes(currentCard.id)
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>জানা আছে</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (currentCard) markCardMastery(currentCard.id, 'review');
                          handleNextCard();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          currentCard && mastery.review.includes(currentCard.id)
                            ? 'bg-amber-600 text-white'
                            : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>আবার দেখব</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="text-center text-[10px] text-slate-400">
                {isFlipped ? 'পুনরায় প্রশ্নে ফিরতে ট্যাপ করুন' : 'উত্তর দেখতে ট্যাপ করুন'}
              </div>
            </div>
          )}
        </div>
      </UniversalModal>

      {/* Admin Flashcard Management Modal */}
      <AdminFlashcardEditorModal
        isOpen={isAdminFlashcardOpen}
        onClose={() => setIsAdminFlashcardOpen(false)}
        initialSetId={activeSetId}
        currentUser={authService.getCurrentUserSync() || undefined}
      />
    </>
  );
};
