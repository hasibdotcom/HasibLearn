import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  Trash2,
  Edit2,
  Copy,
  ChevronUp,
  ChevronDown,
  RotateCw,
  Eye,
  CheckCircle2,
  Layers,
  Sparkles,
  AlertCircle,
  Save,
  BookOpen,
} from 'lucide-react';
import { UniversalModal } from '../../common/UniversalModal';
import { AutoPositionSelect } from '../../common/AutoPositionSelect';
import {
  flashcardService,
  FlashcardSet,
  FlashcardItem,
} from '../../../services/flashcardService';
import { UserProfile } from '../../../types';

interface AdminFlashcardEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile;
  initialSetId?: string;
}

export const AdminFlashcardEditorModal: React.FC<AdminFlashcardEditorModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialSetId,
}) => {
  const [activeTab, setActiveTab] = useState<'cards' | 'sets' | 'preview'>('cards');
  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [editingCard, setEditingCard] = useState<Partial<FlashcardItem> | null>(null);
  const [editingSet, setEditingSet] = useState<Partial<FlashcardSet> | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Preview state
  const [previewCardIdx, setPreviewCardIdx] = useState(0);
  const [previewIsFlipped, setPreviewIsFlipped] = useState(false);

  const loadData = () => {
    const allSets = flashcardService.getAllSets(true);
    setSets(allSets);
    const activeSetId = selectedSetId || initialSetId || allSets[0]?.id || '';
    setSelectedSetId(activeSetId);
    if (activeSetId) {
      setCards(flashcardService.getCardsBySet(activeSetId, true));
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, initialSetId]);

  useEffect(() => {
    if (selectedSetId) {
      setCards(flashcardService.getCardsBySet(selectedSetId, true));
      setPreviewCardIdx(0);
      setPreviewIsFlipped(false);
    }
  }, [selectedSetId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Card operations
  const handleSaveCard = async () => {
    if (!editingCard?.question?.trim()) {
      alert('কার্ডের প্রশ্ন লিখুন');
      return;
    }
    if (!editingCard?.answer?.trim()) {
      alert('কার্ডের সঠিক উত্তর লিখুন');
      return;
    }
    if (!selectedSetId) {
      alert('একটি সেট নির্বাচন করুন');
      return;
    }

    setIsSaving(true);
    try {
      await flashcardService.saveCard(
        {
          ...editingCard,
          setId: selectedSetId,
        },
        currentUser || null
      );
      setEditingCard(null);
      loadData();
      showToast('ফ্ল্যাশ কার্ড সফলভাবে সংরক্ষিত হয়েছে');
    } catch (e: any) {
      alert(e.message || 'কার্ড সংরক্ষণ ব্যর্থ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm('আপনি কি এই ফ্ল্যাশ কার্ডটি মুছে ফেলতে চান?')) return;
    try {
      await flashcardService.deleteCard(id, currentUser || null);
      loadData();
      showToast('কার্ড মুছে ফেলা হয়েছে');
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDuplicateCard = async (card: FlashcardItem) => {
    try {
      await flashcardService.saveCard(
        {
          setId: card.setId,
          subject: card.subject,
          question: `${card.question} (কপি)`,
          answer: card.answer,
          tip: card.tip,
          status: 'published',
        },
        currentUser || null
      );
      loadData();
      showToast('কার্ডটি কপি করা হয়েছে');
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleMoveCard = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= cards.length) return;

    const newCards = [...cards];
    const temp = newCards[index];
    newCards[index] = newCards[targetIdx];
    newCards[targetIdx] = temp;

    const orderedIds = newCards.map((c) => c.id);
    await flashcardService.reorderCards(selectedSetId, orderedIds, currentUser || null);
    loadData();
  };

  // Set operations
  const handleSaveSet = async () => {
    if (!editingSet?.titleBn?.trim()) {
      alert('সেটের শিরোনাম লিখুন');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await flashcardService.saveSet(editingSet, currentUser || null);
      setEditingSet(null);
      setSelectedSetId(saved.id);
      loadData();
      showToast('ফ্ল্যাশ কার্ড সেট সফলভাবে সংরক্ষিত হয়েছে');
    } catch (e: any) {
      alert(e.message || 'সেট সংরক্ষণ ব্যর্থ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSet = async (id: string) => {
    if (!confirm('এই সেট এবং এর ভেতরের সকল কার্ড মুছে ফেলা হবে। নিশ্চিত তো?')) return;
    try {
      await flashcardService.deleteSet(id, currentUser || null);
      loadData();
      showToast('সেট মুছে ফেলা হয়েছে');
    } catch (e: any) {
      alert(e.message);
    }
  };

  const selectedSet = sets.find((s) => s.id === selectedSetId);

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      title="ডিজিটাল ফ্ল্যাশ কার্ড অ্যাডমিন কন্ট্রোল"
      subtitle="সেট তৈরি, প্রশ্ন-উত্তর সম্পাদনা ও লাইভ সিঙ্ক"
      badge="অ্যাডমিন প্যানেল"
      themeColor="teal"
      maxWidth="xl"
      icon={<CreditCard className="w-5 h-5 text-teal-600 dark:text-teal-400" />}
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <span>পরিবর্তন স্বয়ংক্রিয়ভাবে শিক্ষার্থীদের ডিভাইসে পুশ হবে</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
          >
            বন্ধ করুন
          </button>
        </div>
      }
    >
      <div className="space-y-4 font-hind">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'cards'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            কার্ড সমূহ ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sets')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'sets'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            সেট তালিকা ({sets.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'preview'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            লাইভ প্রিভিউ
          </button>
        </div>

        {/* Set Selector Dropdown in Cards View */}
        {activeTab === 'cards' && (
          <div className="flex items-center justify-between gap-3 p-3 bg-teal-50/70 dark:bg-teal-950/30 rounded-xl border border-teal-200/80 dark:border-teal-800/60">
            <div className="flex-1 min-w-0">
              <label className="text-[11px] font-bold text-teal-900 dark:text-teal-200 block mb-1">
                বর্তমান ফ্ল্যাশ কার্ড সেট:
              </label>
              <AutoPositionSelect
                value={selectedSetId}
                onChange={(val) => setSelectedSetId(val)}
                options={sets.map((s) => ({
                  value: s.id,
                  label: `${s.titleBn} (${s.totalCards} টি কার্ড)`,
                }))}
                className="w-full text-xs font-bold bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 rounded-lg p-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-500"
                ariaLabel="বর্তমান ফ্ল্যাশ কার্ড সেট"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingCard({
                  setId: selectedSetId,
                  subject: selectedSet?.category || 'সাধারণ জ্ঞান',
                  question: '',
                  answer: '',
                  tip: '',
                  status: 'published',
                })
              }
              className="mt-4 shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন কার্ড</span>
            </button>
          </div>
        )}

        {/* ========================================================
            TAB 1: CARDS LIST & EDITOR
           ======================================================== */}
        {activeTab === 'cards' && (
          <div className="space-y-3">
            {/* Inline Card Editor Form */}
            {editingCard && (
              <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border-2 border-teal-500 shadow-md space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{editingCard.id ? 'ফ্ল্যাশ কার্ড সম্পাদনা' : 'নতুন ফ্ল্যাশ কার্ড যোগ করুন'}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingCard(null)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    বাতিল
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">বিষয়/ট্যাগ</label>
                    <input
                      type="text"
                      value={editingCard.subject || ''}
                      onChange={(e) => setEditingCard({ ...editingCard, subject: e.target.value })}
                      placeholder="যেমন: বাংলাদেশ বিষয়াবলি"
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">স্ট্যাটাস</label>
                    <AutoPositionSelect
                      value={editingCard.status || 'published'}
                      onChange={(val) => setEditingCard({ ...editingCard, status: val as any })}
                      options={[
                        { value: 'published', label: 'উন্মুক্ত (Published)' },
                        { value: 'draft', label: 'ড্রাফট (Draft)' },
                      ]}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      ariaLabel="কার্ড স্ট্যাটাস"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">প্রশ্ন (সামনের অংশ)</label>
                  <textarea
                    rows={2}
                    value={editingCard.question || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, question: e.target.value })}
                    placeholder="স্পষ্ট ও নির্ভুল প্রশ্ন লিখুন..."
                    className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">সঠিক উত্তর (পেছনের অংশ)</label>
                  <textarea
                    rows={2}
                    value={editingCard.answer || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, answer: e.target.value })}
                    placeholder="সঠিক উত্তর..."
                    className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">টিপ / অতিরিক্ত ব্যাখ্যা (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={editingCard.tip || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, tip: e.target.value })}
                    placeholder="মনে রাখার সহজ কৌশল বা গুরুত্বপূর্ণ সাল/তথ্য..."
                    className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingCard(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveCard}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* List of Cards */}
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {cards.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 font-semibold">এই সেটে কোনো ফ্ল্যাশ কার্ড নেই।</p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCard({
                        setId: selectedSetId,
                        subject: selectedSet?.category || 'সাধারণ জ্ঞান',
                        question: '',
                        answer: '',
                        tip: '',
                        status: 'published',
                      })
                    }
                    className="mt-2 text-xs text-teal-600 font-bold hover:underline cursor-pointer"
                  >
                    + প্রথম কার্ড যুক্ত করুন
                  </button>
                </div>
              ) : (
                cards.map((card, idx) => (
                  <div
                    key={card.id}
                    className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 hover:border-teal-400 transition-all space-y-2 group shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200/60">
                          {card.subject}
                        </span>
                        {card.status === 'draft' && (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            ড্রাফট
                          </span>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCard(idx, 'up')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          title="উপরে নিন"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === cards.length - 1}
                          onClick={() => handleMoveCard(idx, 'down')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          title="নিচে নিন"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateCard(card)}
                          className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                          title="কপি করুন"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCard(card)}
                          className="p-1 text-slate-400 hover:text-teal-600 cursor-pointer"
                          title="সম্পাদনা"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCard(card.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2">
                        <span className="text-teal-600 mr-1 font-extrabold">প্র:</span>
                        {card.question}
                      </p>
                      <p className="text-emerald-800 dark:text-emerald-300 font-medium line-clamp-2">
                        <span className="text-emerald-600 mr-1 font-bold">উ:</span>
                        {card.answer}
                      </p>
                      {card.tip && (
                        <p className="text-[11px] text-slate-500 italic line-clamp-1">
                          💡 {card.tip}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: SETS MANAGEMENT
           ======================================================== */}
        {activeTab === 'sets' && (
          <div className="space-y-3">
            {/* Set Edit/Create Form */}
            {editingSet && (
              <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border-2 border-teal-500 shadow-md space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-teal-800 dark:text-teal-300">
                    {editingSet.id ? 'সেট সম্পাদনা' : 'নতুন সেট তৈরি করুন'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingSet(null)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    বাতিল
                  </button>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5">সেটের শিরোনাম</label>
                  <input
                    type="text"
                    value={editingSet.titleBn || ''}
                    onChange={(e) => setEditingSet({ ...editingSet, titleBn: e.target.value })}
                    placeholder="যেমন: বিসিএস আন্তর্জাতিক বিষয়াবলি"
                    className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ক্যাটাগরি</label>
                    <input
                      type="text"
                      value={editingSet.category || ''}
                      onChange={(e) => setEditingSet({ ...editingSet, category: e.target.value })}
                      placeholder="যেমন: সাধারণ জ্ঞান"
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-0.5">স্ট্যাটাস</label>
                    <AutoPositionSelect
                      value={editingSet.status || 'published'}
                      onChange={(val) => setEditingSet({ ...editingSet, status: val as any })}
                      options={[
                        { value: 'published', label: 'উন্মুক্ত (Published)' },
                        { value: 'draft', label: 'ড্রাফট (Draft)' },
                      ]}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      ariaLabel="সেট স্ট্যাটাস"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingSet(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveSet}
                    className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setEditingSet({
                    titleBn: '',
                    category: 'সাধারণ প্রস্তুতি',
                    status: 'published',
                    isPremium: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ নতুন সেট তৈরি</span>
              </button>
            </div>

            {/* Sets List */}
            <div className="space-y-2">
              {sets.map((set) => (
                <div
                  key={set.id}
                  className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shadow-2xs hover:border-teal-400 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate">
                      {set.titleBn}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-teal-600">{set.category}</span>
                      <span>•</span>
                      <span>মোট {set.totalCards} টি কার্ড</span>
                      <span>•</span>
                      <span className={set.status === 'published' ? 'text-emerald-600' : 'text-amber-600'}>
                        {set.status === 'published' ? 'উন্মুক্ত' : 'ড্রাফট'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSetId(set.id);
                        setActiveTab('cards');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100"
                    >
                      কার্ড দেখুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSet(set)}
                      className="p-1.5 text-slate-400 hover:text-teal-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSet(set.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: LIVE PREVIEW (Flip Card Tester)
           ======================================================== */}
        {activeTab === 'preview' && (
          <div className="space-y-3">
            {cards.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">প্রিভিউ করার মতো কোনো কার্ড নেই</p>
            ) : (
              <div className="space-y-3">
                <div
                  onClick={() => setPreviewIsFlipped(!previewIsFlipped)}
                  className="w-full min-h-[200px] rounded-2xl p-5 border-2 border-dashed border-teal-300 dark:border-teal-700 bg-gradient-to-br from-teal-50/60 via-white to-emerald-50/60 dark:from-teal-950/20 dark:via-[#111A24] dark:to-emerald-950/20 cursor-pointer flex flex-col justify-between shadow-xs select-none"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                      {cards[previewCardIdx]?.subject}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      কার্ড {previewCardIdx + 1} / {cards.length}
                    </span>
                  </div>

                  <div className="py-3 text-center">
                    {!previewIsFlipped ? (
                      <div className="space-y-2">
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">প্রশ্ন</p>
                        <p className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white leading-snug">
                          {cards[previewCardIdx]?.question}
                        </p>
                        <p className="text-[10px] text-teal-600 font-medium flex items-center justify-center gap-1 mt-2">
                          <RotateCw className="w-3 h-3" /> উত্তর দেখতে ক্লিক করুন
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 animate-in zoom-in-95">
                        <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider">সঠিক উত্তর ও ব্যাখ্যা</p>
                        <p className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-200 leading-snug">
                          {cards[previewCardIdx]?.answer}
                        </p>
                        {cards[previewCardIdx]?.tip && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 bg-emerald-50/80 dark:bg-emerald-950/40 p-2 rounded-xl mt-2 border border-emerald-100">
                            💡 {cards[previewCardIdx]?.tip}
                          </div>
                        )}
                        <p className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1 mt-2">
                          <RotateCw className="w-3 h-3" /> প্রশ্ন দেখতে আবার ক্লিক করুন
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="text-center text-[10px] text-slate-400">
                    {selectedSet?.titleBn}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewCardIdx((prev) => (prev > 0 ? prev - 1 : cards.length - 1));
                      setPreviewIsFlipped(false);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    পূর্ববর্তী
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewIsFlipped(!previewIsFlipped)}
                    className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100"
                  >
                    {previewIsFlipped ? 'উত্তর লুকান' : 'উত্তর দেখুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewCardIdx((prev) => (prev < cards.length - 1 ? prev + 1 : 0));
                      setPreviewIsFlipped(false);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 shadow-xs"
                  >
                    পরবর্তী কার্ড
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </UniversalModal>
  );
};
