import React, { useState, useEffect } from 'react';
import { BookOpen, Search, ChevronRight, Layers, HelpCircle, Users, CheckCircle2, BookmarkCheck, ListTree } from 'lucide-react';
import { Subject, ScreenType } from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { SearchBar } from '../common/SearchBar';
import { useEditablePage } from '../../hooks/useEditablePage';
import { EditableElement } from '../cms/EditableElement';
import { cmsService } from '../../services/cmsService';
import { DynamicCmsIcon } from '../cms/DynamicCmsIcon';
import { FormatAdminManageButton } from '../admin/universal/FormatAdminManageButton';

interface SubjectsScreenProps {
  onSelectSubject: (subject: Subject) => void;
  onNavigate: (screen: ScreenType) => void;
}

export const SubjectsScreen: React.FC<SubjectsScreenProps> = ({ onSelectSubject, onNavigate }) => {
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
    itemMapper: (elem) => ({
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
    <div className="flex-1 bg-slate-50 pb-8 space-y-4">
      {/* Header Banner */}
      <div className="bg-white border-b border-slate-200/80 p-4 space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              হায়ারার্কিক্যাল এডুকেশন
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">বিষয় ➔ টপিক ➔ সাবটপিক</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            বিষয় নির্বাচন করে টপিক ও সাবটপিকভিত্তিক MCQ, নোটস ও কুইজে অংশ নিন
          </p>
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholderBn="বিষয় বা টপিকের নাম দিয়ে খুঁজুন..."
        />

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="px-4 space-y-3">
        {filtered.map((subject) => {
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
              <div
                onClick={() => onSelectSubject(subject)}
                className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl ${subject.color || 'bg-blue-600'} text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0 group-hover:scale-105 transition-transform overflow-hidden`}
                    >
                      {subject.iconUrl ? (
                        <img src={subject.iconUrl} alt={subject.nameBn} className="w-7 h-7 object-contain" />
                      ) : (
                        <DynamicCmsIcon iconName={subject.icon} defaultIcon={BookOpen} className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {subject.nameBn}
                        </h3>
                        {subject.popular && (
                          <span className="text-[10px] bg-amber-50 text-amber-700 font-extrabold px-2 py-0.5 rounded-full border border-amber-200">
                            জনপ্রিয়
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-english font-medium">
                        {subject.nameEn}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                        {subject.descriptionBn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <FormatAdminManageButton formatId={subject.id} variant="icon" />
                    <div className="p-2 text-slate-400 group-hover:text-blue-600 transition-colors">
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>

                {/* Stats Footer */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <Layers className="w-3.5 h-3.5 text-blue-600" />
                      {topicCount || subject.topicsCount || subject.chaptersCount || 0} টি টপিক
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <ListTree className="w-3.5 h-3.5 text-indigo-600" />
                      {subtopics.length} সাবটপিক
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                      {subject.questionsCount || 0}+ MCQ
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {((subject.totalStudents || 1200) / 1000).toFixed(1)}k শিক্ষার্থী
                  </span>
                </div>
              </div>
            </EditableElement>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 my-4">
            <p className="text-sm font-semibold text-slate-600">কোনো বিষয় খুঁজে পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400 mt-1">অন্য কোনো কি-ওয়ার্ড দিয়ে অনুসন্ধান করুন</p>
          </div>
        )}
      </div>
    </div>
  );
};
