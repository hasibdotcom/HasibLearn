import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  ChevronRight,
  Layers,
  HelpCircle,
  Users,
  ListTree,
  Sparkles,
  Edit2,
  Plus,
} from 'lucide-react';
import { Subject, ScreenType } from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { SearchBar } from '../common/SearchBar';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { AdminQuickEditToggle } from '../cms/AdminQuickEditToggle';
import { cmsService } from '../../services/cmsService';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';
import { useAdminEdit } from '../../context/AdminEditContext';

interface SubjectsScreenProps {
  onSelectSubject: (subject: Subject) => void;
  onNavigate: (screen: ScreenType) => void;
}

export const SubjectsScreen: React.FC<SubjectsScreenProps> = ({ onSelectSubject }) => {
  const { isAdmin, openEditor, openAddModal } = useAdminEdit();
  const { isEditModeActive } = useEditablePage(
    {
      pageKey: 'subjects_prep',
      pageTitleBn: 'বিষয়ভিত্তিক প্রস্তুতি',
      pageType: 'subjects',
    },
    {
      pageTitleBn: 'বিষয়ভিত্তিক প্রস্তুতি',
      pageType: 'subjects',
    }
  );

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [activeCategory, setActiveCategory] = useState<'all' | 'academic' | 'admission' | 'job'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const load = () => {
      const list = hierarchyService.getSubjects(undefined, true);
      setSubjects(list);
    };

    load();
    const unsub = hierarchyService.subscribe(load);
    return () => unsub();
  }, []);

  const mergedSubjects = cmsService.mergeContentList('subjects_prep', subjects, {
    isAdmin: isEditModeActive,
    itemMapper: (elem) =>
      ({
        id: elem.id,
        nameBn: elem.titleBn,
        nameEn: elem.titleEn || elem.titleBn,
        descriptionBn: elem.descriptionBn || '',
        icon: elem.icon || 'BookOpen',
        category: 'academic',
        order: elem.order,
        popular: false,
      } as Subject),
  });

  const categories = [
    { id: 'all', label: 'সকল বিষয়' },
    { id: 'academic', label: 'একাডেমিক (SSC/HSC)' },
    { id: 'admission', label: 'ভর্তি পরীক্ষা' },
    { id: 'job', label: 'চাকরি ও বিসিএস' },
  ];

  const filtered = mergedSubjects.filter((sub) => {
    const matchesCat = activeCategory === 'all' || sub.category === activeCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      sub.nameBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sub.nameEn && sub.nameEn.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (sub.descriptionBn && sub.descriptionBn.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="flex-1 min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] pb-12 space-y-4 transition-colors">
      {/* Header Banner */}
      <EditableElement
        elementKey="subjects_header_banner"
        titleBn="বিষয়ভিত্তিক প্রস্তুতি হেডার"
        type="header"
        disableDirectClick
      >
        <div className="bg-white/95 dark:bg-[#111A2E]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#27354F] px-4 pt-4 pb-3.5 space-y-3.5 shadow-2xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-wide text-blue-600 dark:text-blue-400 uppercase mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>হায়ারার্কিক্যাল এডুকেশন স্ট্রাকচার</span>
              </p>
              <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight text-balance">
                বিষয় · টপিক · সাবটপিক
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                বিষয় নির্বাচন করে টপিক ও সাবটপিকভিত্তিক MCQ, নোটস ও কুইজে অংশ নিন
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAddModal({ defaultType: 'structure' })}
                  className="h-8 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs cursor-pointer"
                  title="নতুন বিষয় যোগ করুন"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>বিষয়</span>
                </button>
              )}
              <FormatAdminManageButton
                formatKeyOrId="subjects_prep"
                formatTitle="বিষয়ভিত্তিক প্রস্তুতি"
                variant="icon"
              />
              <AdminQuickEditToggle tone="light" compact />
            </div>
          </div>

          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholderBn="যেমন: গণিত, বাংলা বা ইংরেজি খুঁজুন..."
          />

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20'
                      : 'bg-slate-100 dark:bg-[#19243B] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-[#22304D]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </EditableElement>

      {/* Subjects List */}
      <div className="px-4 space-y-3 max-w-4xl mx-auto">
        {filtered.map((subject, idx) => {
          const topicCount = hierarchyService.getTopics(subject.id, true).length;
          const subtopics = hierarchyService.getSubtopicsBySubject(subject.id, true);

          return (
            <EditableElement
              key={subject.id}
              elementKey={subject.id}
              titleBn={subject.nameBn}
              type="structure"
              initialData={{
                id: subject.id,
                titleBn: subject.nameBn,
                titleEn: subject.nameEn,
                descriptionBn: subject.descriptionBn,
                icon: subject.icon || 'BookOpen',
                visibility: !(subject as any)._isHidden,
              }}
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.24) }}
                onClick={() => onSelectSubject(subject)}
                className="p-4 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200/85 dark:border-[#27354F] hover:border-blue-400/70 dark:hover:border-blue-500/60 shadow-2xs hover:shadow-md dark:hover:shadow-blue-950/30 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl ${
                        subject.color || 'bg-gradient-to-br from-blue-600 to-indigo-600'
                      } text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 group-hover:scale-105 transition-transform overflow-hidden`}
                    >
                      {subject.iconUrl ? (
                        <img src={subject.iconUrl} alt={subject.nameBn} className="w-7 h-7 object-contain" />
                      ) : (
                        <DynamicCmsIcon iconName={subject.icon} defaultIcon={BookOpen} className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {subject.nameBn}
                        </h3>
                        {subject.popular && (
                          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            · জনপ্রিয়
                          </span>
                        )}
                      </div>
                      {subject.nameEn && (
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-english font-medium">
                          {subject.nameEn}
                        </p>
                      )}
                      {subject.descriptionBn && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {subject.descriptionBn}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          openEditor({
                            id: subject.id,
                            pageKey: 'subjects_prep',
                            elementKey: subject.id,
                            type: 'structure',
                            titleBn: subject.nameBn,
                            titleEn: subject.nameEn,
                            descriptionBn: subject.descriptionBn,
                            icon: subject.icon || 'BookOpen',
                            visibility: !(subject as any)._isHidden,
                          })
                        }
                        className="p-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-700/70 hover:bg-blue-50 cursor-pointer"
                        title="বিষয় এডিট করুন"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <FormatAdminManageButton formatId={subject.id} formatTitle={subject.nameBn} variant="icon" />
                    <div
                      onClick={() => onSelectSubject(subject)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>

                {/* Unboxed Stats Footer */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-[#212D46] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                      <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      {topicCount || subject.topicsCount || subject.chaptersCount || 0} টি টপিক
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                      <ListTree className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      {subtopics.length} সাবটপিক
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                      <HelpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {subject.questionsCount || 0} MCQ
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {subject.totalStudents || 0} শিক্ষার্থী
                  </span>
                </div>
              </motion.div>
            </EditableElement>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200 dark:border-[#27354F] my-4">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">কোনো বিষয় খুঁজে পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              অন্য কোনো কি-ওয়ার্ড দিয়ে অনুসন্ধান করুন
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
