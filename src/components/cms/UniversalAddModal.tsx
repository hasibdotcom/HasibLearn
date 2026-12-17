import React, { useState } from 'react';
import {
  Plus,
  BookOpen,
  Award,
  Layers,
  FileText,
  Calendar,
  Clock,
  Sparkles,
  School,
  Sliders,
  CheckCircle2,
  FolderPlus,
  HelpCircle,
  Video,
} from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { UniversalModal } from '../common/UniversalModal';
import { CmsElementConfig, CmsContentType } from '../../types/cms';

interface AddOption {
  id: string;
  titleBn: string;
  descriptionBn: string;
  icon: any;
  type: CmsContentType;
  defaultTitleBn: string;
  defaultSubtitleBn?: string;
}

export const UniversalAddModal: React.FC = () => {
  const {
    isAddModalOpen,
    closeAddModal,
    currentPageContext,
    openEditor,
  } = useAdminEdit();

  if (!isAddModalOpen) return null;

  // Context-aware options based on currentPageContext.pageType
  const getOptionsForContext = (): AddOption[] => {
    const pageType = currentPageContext.pageType;

    if (pageType === 'home') {
      return [
        {
          id: 'add_category',
          titleBn: 'নতুন হোম ক্যাটাগরি',
          descriptionBn: 'হোম পেজে নতুন স্টাডি ক্যাটাগরি যুক্ত করুন',
          icon: Layers,
          type: 'structure',
          defaultTitleBn: 'নতুন প্রস্তুতি ক্যাটাগরি',
          defaultSubtitleBn: 'বিস্তারিত তথ্য ও প্রস্তুতি',
        },
        {
          id: 'add_banner',
          titleBn: 'ঘোষণা বা ব্যানার',
          descriptionBn: 'শিক্ষার্থীদের জন্য আকর্ষণীয় ব্যানার বা বিশেষ নোটিশ',
          icon: Sparkles,
          type: 'ui_config',
          defaultTitleBn: 'বিশেষ ঘোষণা',
          defaultSubtitleBn: 'আজকের লাইভ ক্লাস ও পরীক্ষা সংক্রান্ত তথ্য',
        },
        {
          id: 'add_feature_card',
          titleBn: 'ফিচার কার্ড',
          descriptionBn: 'শর্টকাট ফিচার বা গুরুত্বপূর্ণ লিঙ্ক কার্ড',
          icon: BookOpen,
          type: 'structure',
          defaultTitleBn: 'নতুন ফিচার',
          defaultSubtitleBn: 'ক্লিক করে বিস্তারিত দেখুন',
        },
      ];
    }

    if (pageType === 'job_solution' || pageType === 'category_hub' || pageType === 'bcs_preli' || pageType === 'teacher_recruitment') {
      return [
        {
          id: 'add_exam',
          titleBn: 'নতুন পরীক্ষা (Exam Paper)',
          descriptionBn: 'বিগত সাল বা পদের নতুন প্রশ্নপত্র বা পরীক্ষা যোগ করুন',
          icon: Award,
          type: 'exam_content',
          defaultTitleBn: 'নতুন নিয়োগ পরীক্ষা',
          defaultSubtitleBn: 'মোট প্রশ্ন: ১০০ টি | সময়: ১ ঘণ্টা',
        },
        {
          id: 'add_year',
          titleBn: 'নতুন সাল (Year Container)',
          descriptionBn: 'সাল ভিত্তিক ক্যাটাগরির জন্য নতুন বছর যোগ করুন',
          icon: Calendar,
          type: 'exam_content',
          defaultTitleBn: '২০২৬ সালের পরীক্ষা',
          defaultSubtitleBn: 'সকল পদের বিগত প্রশ্ন',
        },
        {
          id: 'add_topic_chapter',
          titleBn: 'নতুন বিষয় / অধ্যায়',
          descriptionBn: 'পরীক্ষা প্রস্তুতির জন্য বিষয় বা অধ্যায় যোগ করুন',
          icon: BookOpen,
          type: 'structure',
          defaultTitleBn: 'নতুন বিষয়',
          defaultSubtitleBn: 'অধ্যায় ভিত্তিক প্রশ্ন ও সলিউশন',
        },
        {
          id: 'add_format',
          titleBn: 'নতুন প্রশ্ন ফরম্যাট',
          descriptionBn: 'মডেল টেস্ট, স্পেশাল টেস্ট বা কুইজ ফরম্যাট',
          icon: Sliders,
          type: 'format',
          defaultTitleBn: 'স্পেশাল মডেল টেস্ট',
          defaultSubtitleBn: 'নেগেটিভ মার্কিং সহ রিয়েল-টাইম টেস্ট',
        },
      ];
    }

    if (pageType === 'subjects' || pageType === 'chapters') {
      return [
        {
          id: 'add_chapter',
          titleBn: 'নতুন অধ্যায় (Chapter)',
          descriptionBn: 'বিষয়ের অন্তর্ভুক্ত নতুন অধ্যায় তৈরি করুন',
          icon: BookOpen,
          type: 'structure',
          defaultTitleBn: 'নতুন অধ্যায়',
          defaultSubtitleBn: 'গুরুত্বপূর্ণ টপিক ও প্রশ্নমালা',
        },
        {
          id: 'add_topic',
          titleBn: 'নতুন টপিক (Topic)',
          descriptionBn: 'অধ্যায়ের অধীনে নির্দিষ্ট টপিক বা সাব-টপিক যোগ করুন',
          icon: FolderPlus,
          type: 'structure',
          defaultTitleBn: 'নতুন টপিক',
          defaultSubtitleBn: 'অনুশীলন ও থিওরি',
        },
        {
          id: 'add_question',
          titleBn: 'নতুন প্রশ্ন (MCQ/Written)',
          descriptionBn: 'অধ্যায়ের জন্য নতুন প্রশ্ন ও ব্যাখ্যা অন্তর্ভুক্ত করুন',
          icon: HelpCircle,
          type: 'exam_content',
          defaultTitleBn: 'নতুন প্রশ্ন',
          defaultSubtitleBn: 'সঠিক উত্তর ও বিশদ ব্যাখ্যা',
        },
      ];
    }

    if (pageType === 'notes') {
      return [
        {
          id: 'add_note',
          titleBn: 'নতুন হ্যান্ডনোট / PDF',
          descriptionBn: 'লেকচার শিট বা সাজেশনের পিডিএফ লিঙ্ক যোগ করুন',
          icon: FileText,
          type: 'document',
          defaultTitleBn: 'নতুন লেকচার হ্যান্ডনোট',
          defaultSubtitleBn: 'পিডিএফ ডাউনলোড ও সরাসরি পড়ার সুবিধা',
        },
        {
          id: 'add_note_category',
          titleBn: 'নোট ক্যাটাগরি',
          descriptionBn: 'নোট ফিল্টারের জন্য নতুন ক্যাটাগরি বা বিষয় যোগ করুন',
          icon: Layers,
          type: 'structure',
          defaultTitleBn: 'নতুন ক্যাটাগরি',
          defaultSubtitleBn: 'সংশ্লিষ্ট হ্যান্ডনোট সংকলন',
        },
      ];
    }

    // Default Universal Fallback Options
    return [
      {
        id: 'add_custom_card',
        titleBn: 'নতুন কার্ড বা সেকশন',
        descriptionBn: 'এই পেজে যেকোনো কাস্টম কার্ড বা কনটেইনার যোগ করুন',
        icon: Layers,
        type: 'structure',
        defaultTitleBn: 'নতুন সেকশন',
        defaultSubtitleBn: 'কন্টেন্ট বিবরণ',
      },
      {
        id: 'add_custom_exam',
        titleBn: 'নতুন পরীক্ষা বা কুইজ',
        descriptionBn: 'নতুন টেস্ট বা অনুশীলন মডিউল তৈরি করুন',
        icon: Award,
        type: 'exam_content',
        defaultTitleBn: 'নতুন প্র্যাকটিস সেট',
        defaultSubtitleBn: 'অনুশীলন ও মূল্যায়ন',
      },
      {
        id: 'add_custom_text',
        titleBn: 'টেক্সট / ব্যানার উপাদান',
        descriptionBn: 'নির্দেশনা বা তথ্যমূলক টেক্সট ব্লক যোগ করুন',
        icon: Sparkles,
        type: 'text',
        defaultTitleBn: 'নতুন তথ্য ব্লক',
        defaultSubtitleBn: 'শিক্ষার্থীদের জন্য নির্দেশনা',
      },
    ];
  };

  const options = getOptionsForContext();

  const handleSelectOption = (opt: AddOption) => {
    closeAddModal();
    const newElementDraft: Partial<CmsElementConfig> = {
      id: `elem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      pageKey: currentPageContext.pageKey,
      elementKey: `${opt.id}_${Date.now()}`,
      type: opt.type,
      titleBn: opt.defaultTitleBn,
      subtitleBn: opt.defaultSubtitleBn,
      visibility: true,
      order: 99,
      status: 'published',
    };
    openEditor(newElementDraft);
  };

  return (
    <UniversalModal
      isOpen={isAddModalOpen}
      onClose={closeAddModal}
      title="+ নতুন উপাদান যুক্ত করুন"
      subtitle={`বর্তমান পেজ: ${currentPageContext.pageTitleBn}`}
      maxWidth="md"
    >
      <div className="space-y-2.5">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          এই পেজের জন্য উপযুক্ত যেকোনো একটি ফরম্যাট নির্বাচন করুন:
        </p>

        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <div
              key={opt.id}
              onClick={() => handleSelectOption(opt)}
              className="p-3.5 bg-white dark:bg-[#131C31] hover:bg-blue-50/75 dark:hover:bg-[#1A2642] border border-slate-200/90 dark:border-[#27354F] hover:border-blue-400/70 dark:hover:border-blue-500/60 rounded-2xl flex items-center gap-3 cursor-pointer transition-all active:scale-99 group shadow-2xs"
            >
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl group-hover:scale-105 transition-transform shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition-colors">
                  {opt.titleBn}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {opt.descriptionBn}
                </p>
              </div>
              <Plus className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" />
            </div>
          );
        })}
      </div>
    </UniversalModal>
  );
};
