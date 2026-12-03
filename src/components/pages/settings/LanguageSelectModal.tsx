import React, { useState, useMemo } from 'react';
import { Globe, Search, X, Check, Sparkles } from 'lucide-react';
import { ALL_WORLD_LANGUAGES, POPULAR_LANGUAGES, LanguageItem } from '../../../utils/languagesData';
import { EditableElement } from '../../cms/EditableElement';
import { AdaptiveModalPortal } from '../../common/AdaptiveModalPortal';

interface LanguageSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: string;
  onSelectLanguage: (code: string) => void;
}

export const LanguageSelectModal: React.FC<LanguageSelectModalProps> = ({
  isOpen,
  onClose,
  currentLanguage,
  onSelectLanguage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_WORLD_LANGUAGES;
    return ALL_WORLD_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const handleSelect = (code: string) => {
    onSelectLanguage(code);
    onClose();
  };

  const activeLangObj = ALL_WORLD_LANGUAGES.find((l) => l.code === currentLanguage) || {
    code: currentLanguage,
    name: 'Bengali',
    nativeName: 'বাংলা',
    flag: '🇧🇩',
  };

  return (
    <AdaptiveModalPortal isOpen={isOpen} onClose={onClose} baseZIndex={110} bottomSheetOnMobile backdropClassName="bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#131C31] w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-[#27354F] shadow-2xl overflow-hidden max-h-full sm:max-h-[85vh] flex flex-col min-h-0 transition-colors animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#27354F] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                ভাষা নির্বাচন করুন (Select Language)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ১০০+ বিশ্ব ভাষা থেকে আপনার পছন্দের ভাষা নির্বাচন করুন
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Active Language Banner */}
        <div className="px-5 py-2.5 bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900/40 flex items-center justify-between text-xs">
          <span className="text-slate-600 dark:text-slate-300 font-medium">বর্তমান সক্রিয় ভাষা:</span>
          <div className="flex items-center gap-1.5 font-bold text-blue-700 dark:text-blue-300 bg-white dark:bg-[#182238] px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800 shadow-xs">
            <span className="text-sm">{activeLangObj.flag}</span>
            <span>{activeLangObj.nativeName} ({activeLangObj.name})</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-[#27354F]/80">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 100+ languages (e.g. Bangla, English, हिन्दी, Arabic)..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-[#27354F] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Popular Pills */}
          {!searchQuery && (
            <EditableElement
              elementKey="language_select_popular_pills"
              titleBn="জনপ্রিয় ভাষা নির্বাচন বাটনসমূহ"
              type="card"
            >
              <div className="mt-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1.5">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>জনপ্রিয় ভাষাসমূহ (Popular Languages)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_LANGUAGES.slice(0, 6).map((lang) => {
                    const isSelected = currentLanguage === lang.code;
                    return (
                      <button
                        key={lang.code}
                        onClick={() => handleSelect(lang.code)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#27354F] hover:border-blue-300 dark:hover:border-blue-700'
                        }`}
                      >
                        <span>{lang.flag}</span>
                        <span>{lang.nativeName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </EditableElement>
          )}
        </div>

        {/* Language List */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 divide-y divide-slate-100 dark:divide-[#27354F]/50">
          {filteredLanguages.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              কোনো ভাষা খুঁজে পাওয়া যায়নি।
            </div>
          ) : (
            filteredLanguages.map((lang) => {
              const isSelected = currentLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  onClick={() => handleSelect(lang.code)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-all text-left cursor-pointer group ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl p-1 bg-white dark:bg-[#182238] rounded-lg border border-slate-200/60 dark:border-[#27354F] shadow-2xs">
                      {lang.flag}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {lang.nativeName}
                        </span>
                        {lang.nativeName !== lang.name && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            ({lang.name})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase">
                        Code: {lang.code}
                      </span>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-[#182238] border-t border-slate-100 dark:border-[#27354F] text-[11px] text-slate-400 flex items-center justify-between shrink-0">
          <span>মোট ভাষা: {ALL_WORLD_LANGUAGES.length}+</span>
          <span>স্বয়ংক্রিয় ফলব্যাক সক্রিয়</span>
        </div>
      </div>
    </AdaptiveModalPortal>
  );
};
