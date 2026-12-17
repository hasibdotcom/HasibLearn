import React, { useEffect, useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Phone, Mail, Clock, MessageCircle, X } from 'lucide-react';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';
import { StudentAdminChatModal } from '../../common/StudentAdminChatModal';
import { settingsService, AppGlobalConfig } from '../../../services/settingsService';

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFeedback?: () => void;
}

const FAQS = [
  {
    q: 'স্থায়ী রোল নম্বর কি পরিবর্তন করা সম্ভব?',
    a: 'না, প্রতিটি শিক্ষার্থীর স্থায়ী রোল নম্বর (Permanent Roll) সিস্টেম দ্বারা এককভাবে নির্ধারিত হয় এবং এটি অপরিবর্তনযোগ্য। পরীক্ষার রেকর্ড ও মেরিট লিস্টের বিশ্বস্ততা বজায় রাখতে রোল নম্বর সুরক্ষিত রাখা হয়।',
  },
  {
    q: 'পাসওয়ার্ড ভুলে গেলে কীভাবে পুনরায় লগইন করব?',
    a: 'লগইন স্ক্রিনের "পাসওয়ার্ড ভুলে গেছেন?" অপশনে ক্লিক করে আপনার নিবন্ধিত ইমেইল দিলে ৬ সংখ্যার গোপন ওটিপি কোড পাঠানো হবে। ওটিপি ভেরিফাই করে নতুন পাসওয়ার্ড সেট করতে পারবেন।',
  },
  {
    q: 'অফলাইনে কীভাবে হ্যান্ডনোট ও প্রশ্ন পড়া যায়?',
    a: 'নোটস ও পিডিএফ সেকশন থেকে যেকোনো ডকুমেন্টে "ডাউনলোড" বাটনে চাপলে সেটি অফলাইনে সংরক্ষিত হয়। সেটিংসের "ডাউনলোডকৃত ফাইলসমূহ" থেকে ইন্টারনেট ছাড়াই তা পড়া যায়।',
  },
  {
    q: 'Wi-Fi ছাড়া PDF ডাউনলোড হচ্ছে না কেন?',
    a: 'আপনার সেটিংসে "শুধুমাত্র Wi-Fi তে PDF ডাউনলোড" অন থাকলে মোবাইল ডাটা খরচ বাঁচাতে সেলুলার নেটওয়ার্কে ডাউনলোড ব্লক থাকে। সেটিংস থেকে এই অপশনটি অফ করলে মোবাইল ডাটাতেও ডাউনলোড হবে।',
  },
  {
    q: 'মডেল টেস্টের ফলাফল এবং মেরিট পজিশন কীভাবে দেখব?',
    a: 'পরীক্ষা শেষ হওয়ামাত্রই স্বয়ংক্রিয় এনালাইটিক্স স্ক্রিনে সঠিক, ভুল ও স্কিপ করা প্রশ্নের বিশদ ব্যাখ্যা ও স্কোরবোর্ড দেখতে পারবেন।',
  },
];

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({ isOpen, onClose, onOpenFeedback }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [globalConfig, setGlobalConfig] = useState<AppGlobalConfig>(() =>
    settingsService.getAppGlobalConfigSync()
  );

  useEffect(() => {
    const unsub = settingsService.subscribeAppGlobalConfig(setGlobalConfig);
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  return (
    <AdaptiveModalPortal
      isOpen={isOpen}
      onClose={onClose}
      baseZIndex={100}
      bottomSheetOnMobile
      backdropClassName="bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[90vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">সাহায্য ও সাপোর্ট সেন্টার</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">সচরাচর জিজ্ঞাসিত প্রশ্ন ও সরাসরি সহায়তা</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
          {/* Hotline & Quick Contact (Admin Editable via Settings Studio & CMS) */}
          <EditableElement
            elementKey="help_support_hotline_card"
            titleBn="সাপোর্ট হটলাইন ও স্টুডেন্ট কেয়ার বক্স"
            type="card"
            initialData={{
              elementKey: 'help_support_hotline_card',
              titleBn: 'জরুরি হটলাইন ও স্টুডেন্ট কেয়ার',
              subtitleBn: `${globalConfig.supportPhone} • ${globalConfig.supportEmail}`,
            }}
          >
            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 rounded-2xl border border-blue-200/60 dark:border-blue-900/40 space-y-2.5">
              <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                জরুরি হটলাইন ও স্টুডেন্ট কেয়ার
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="font-mono font-bold">{globalConfig.supportPhone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Mail className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="font-mono truncate">{globalConfig.supportEmail}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 sm:col-span-2 text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{globalConfig.supportHoursBn}</span>
                </div>
              </div>
            </div>
          </EditableElement>

          {/* FAQs Accordion */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              সচরাচর জিজ্ঞাসিত প্রশ্নাবলি (FAQ)
            </h4>
            <div className="space-y-2">
              {FAQS.map((faq, idx) => {
                const isOpenAccordion = openIndex === idx;
                return (
                  <div
                    key={idx}
                    className="border border-slate-200 dark:border-[#27354F] rounded-xl overflow-hidden bg-slate-50/50 dark:bg-[#182238]/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpenAccordion ? null : idx)}
                      className="w-full p-3 text-left flex items-center justify-between gap-2 hover:bg-slate-100/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {faq.q}
                      </span>
                      {isOpenAccordion ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpenAccordion && (
                      <div className="px-3 pb-3 pt-1 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-[#27354F] leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-[#27354F] bg-slate-50/50 dark:bg-[#182238]/50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>অ্যাডমিনের সাথে সরাসরি চ্যাট</span>
          </button>
          {onOpenFeedback && (
            <button
              onClick={() => {
                onClose();
                onOpenFeedback();
              }}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              ফিডব্যাক বা প্রশ্ন পাঠান
            </button>
          )}
        </div>
      </div>

      <StudentAdminChatModal isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </AdaptiveModalPortal>
  );
};
