import React, { useState } from 'react';
import { MessageSquare, Star, X, CheckCircle, AlertCircle, Send } from 'lucide-react';
import { Button } from '../../common/Button';
import { settingsService } from '../../../services/settingsService';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { usePersistentDraft } from '../../../hooks/usePersistentDraft';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, userEmail }) => {
  const [category, setCategory, clearCategory] = usePersistentDraft<
    'suggestion' | 'bug' | 'content' | 'general'
  >('feedback_category', 'suggestion');
  const [rating, setRating, clearRating] = usePersistentDraft<number>('feedback_rating', 5);
  const [subject, setSubject, clearSubject] = usePersistentDraft<string>('feedback_subject', '');
  const [message, setMessage, clearMessage] = usePersistentDraft<string>('feedback_message', '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!subject.trim()) {
      setError('মতামতের বিষয় লিখুন');
      return;
    }
    if (!message.trim()) {
      setError('আপনার বিস্তারিত মতামত বা অভিজ্ঞতার বিবরণ লিখুন');
      return;
    }

    try {
      setIsSubmitting(true);
      await settingsService.saveFeedback({
        category,
        rating,
        subject: subject.trim(),
        message: message.trim(),
        userEmail,
      });

      setSuccess('আপনার মূল্যবান মতামত সফলভাবে গৃহীত হয়েছে! ধন্যবাদ।');
      clearCategory('suggestion');
      clearRating(5);
      clearSubject('');
      clearMessage('');
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'মতামত পাঠাতে সমস্যা হয়েছে');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={100} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-md max-h-full rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">মতামত ও ফিডব্যাক</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Hasib Learn-কে আরও উন্নত করতে মতামত দিন</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Category */}
          <EditableElement
            elementKey="feedback_modal_controls"
            titleBn="ফিডব্যাক ক্যাটাগরি ও রেটিং অপশন"
            type="card"
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  মতামতের ধরন
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'suggestion', label: '💡 নতুন ফিচার পরামর্শ' },
                    { id: 'bug', label: '🐛 বাগ / সমস্যা রিপোর্ট' },
                    { id: 'content', label: '📚 কন্টেন্ট / প্রশ্ন ত্রুটি' },
                    { id: 'general', label: '💬 সাধারণ অভিজ্ঞতা' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id as any)}
                      className={`p-2 text-left rounded-xl text-xs font-medium border transition-all ${
                        category === item.id
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-bold'
                          : 'border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rating */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  অ্যাপ রেটিং
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </EditableElement>

          {/* Subject */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              বিষয়
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="সংক্ষেপে বিষয়ের শিরোনাম লিখুন"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          {/* Message */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              বিস্তারিত বিবরণ
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="আপনার অভিজ্ঞতা বা পরামর্শ বিস্তারিত তুলে ধরুন..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#27354F] bg-slate-50 dark:bg-[#182238] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              required
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth
              onClick={onClose}
              disabled={isSubmitting}
              className="text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F]"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              fullWidth
              isLoading={isSubmitting}
              icon={Send}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              পাঠিয়ে দিন
            </Button>
          </div>
        </form>
      </div>
    </AdaptiveModalPortal>
  );
};
