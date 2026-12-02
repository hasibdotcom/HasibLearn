import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, Eye, EyeOff, Sparkles } from 'lucide-react';
import { MathMarkdownRenderer } from './MathMarkdownRenderer';

export interface MathTargetField {
  id: string;
  label: string;
  value: string;
  onChange: (nextVal: string) => void;
  elementRef?: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
}

interface SymbolItem {
  label: string;
  insert: string;
  title: string;
  cursorOffset?: number; // move cursor left from end of inserted text
  isWide?: boolean;
}

interface SymbolCategory {
  id: string;
  labelBn: string;
  items: SymbolItem[];
}

const MATH_SYMBOL_CATEGORIES: SymbolCategory[] = [
  {
    id: 'basic',
    labelBn: 'মৌলিক ও চিহ্ন',
    items: [
      { label: '+', insert: '+', title: 'যোগ (+)' },
      { label: '−', insert: '-', title: 'বিয়োগ (-)' },
      { label: '×', insert: '×', title: 'গুণ (×)' },
      { label: '÷', insert: '÷', title: 'ভাগ (÷)' },
      { label: '±', insert: '±', title: 'প্লাস-মাইনাস (±)' },
      { label: '√', insert: '√', title: 'বর্গমূল / রুট (√)' },
      { label: '∛', insert: '∛', title: 'ঘনমূল (∛)' },
      { label: '∜', insert: '∜', title: 'চতুর্থ মূল (∜)' },
      { label: '=', insert: '=', title: 'সমান (=)' },
      { label: '≠', insert: '≠', title: 'সমান নয় (≠)' },
      { label: '≈', insert: '≈', title: 'প্রায় সমান (≈)' },
      { label: '≡', insert: '≡', title: 'সর্বসম / অভেদ (≡)' },
      { label: '²', insert: '²', title: 'বর্গ (²)' },
      { label: '³', insert: '³', title: 'ঘন (³)' },
      { label: 'ⁿ', insert: 'ⁿ', title: 'ঘাত n (ⁿ)' },
      { label: '^', insert: '^', title: 'পাওয়ার (^)' },
      { label: '%', insert: '%', title: 'শতকরা (%)' },
      { label: '‰', insert: '‰', title: 'প্রতি হাজারে (‰)' },
      { label: '!', insert: '!', title: 'ফ্যাক্টরিয়াল / বিস্ময়বোধক (!)' },
      { label: '✓', insert: '✓', title: 'সঠিক চিহ্ন (✓)' },
      { label: '✗', insert: '✗', title: 'ভুল চিহ্ন (✗)' },
      { label: '™', insert: '™', title: 'ট্রেডমার্ক (™)' },
    ],
  },
  {
    id: 'currency_brackets',
    labelBn: 'মুদ্রা ও ব্র্যাকেট',
    items: [
      { label: '৳', insert: '৳', title: 'টাকা (৳)' },
      { label: '$', insert: '$', title: 'ডলার / গণিত ডিলিমিটার ($)' },
      { label: '£', insert: '£', title: 'পাউন্ড (£)' },
      { label: '€', insert: '€', title: 'ইউরো (€)' },
      { label: '₹', insert: '₹', title: 'রুপি (₹)' },
      { label: '(', insert: '(', title: 'প্রথম বন্ধনী শুরু (' },
      { label: ')', insert: ')', title: 'প্রথম বন্ধনী শেষ )' },
      { label: '{', insert: '{', title: 'দ্বিতীয় বন্ধনী শুরু {' },
      { label: '}', insert: '}', title: 'দ্বিতীয় বন্ধনী শেষ }' },
      { label: '[', insert: '[', title: 'তৃতীয় বন্ধনী শুরু [' },
      { label: ']', insert: ']', title: 'তৃতীয় বন্ধনী শেষ ]' },
      { label: '|', insert: '|', title: 'পরমমান / বিভাজক (|)' },
      { label: '{ }', insert: '{}', title: 'সেট বন্ধনী { }', cursorOffset: 1 },
      { label: '|x|', insert: '|x|', title: 'পরম মান |x|', cursorOffset: 1 },
      { label: '⟨ ⟩', insert: '⟨⟩', title: 'অ্যাঙ্গেল ব্র্যাকেট', cursorOffset: 1 },
      { label: '&', insert: '&', title: 'অ্যাম্পারস্যান্ড (&)' },
      { label: '?', insert: '?', title: 'প্রশ্নবোধক চিহ্ন (?)' },
      { label: '°', insert: '°', title: 'ডিগ্রি (°)' },
      { label: '′', insert: '′', title: 'মিনিট / প্রাইম (′)' },
      { label: '″', insert: '″', title: 'সেকেন্ড / ডাবল প্রাইম (″)' },
    ],
  },
  {
    id: 'geometry_greek',
    labelBn: 'জ্যামিতি ও গ্রিক',
    items: [
      { label: '∆', insert: '∆', title: 'ডেল্টা / পরিবর্তন (∆)' },
      { label: '△', insert: '△', title: 'ত্রিভুজ (△)' },
      { label: '□', insert: '□', title: 'চতুর্ভুজ / বর্গ (□)' },
      { label: '○', insert: '○', title: 'বৃত্ত (○)' },
      { label: '∠', insert: '∠', title: 'কোণ (∠)' },
      { label: '⊥', insert: '⊥', title: 'লম্ব (⊥)' },
      { label: '∥', insert: '∥', title: 'সমান্তরাল (∥)' },
      { label: '≅', insert: '≅', title: 'সর্বসম (≅)' },
      { label: '∼', insert: '∼', title: 'সদৃশ (∼)' },
      { label: 'π', insert: 'π', title: 'পাই (π)' },
      { label: 'θ', insert: 'θ', title: 'থিটা (θ)' },
      { label: 'α', insert: 'α', title: 'আলফা (α)' },
      { label: 'β', insert: 'β', title: 'বিটা (β)' },
      { label: 'γ', insert: 'γ', title: 'গামা (γ)' },
      { label: 'λ', insert: 'λ', title: 'ল্যাম্বডা (λ)' },
      { label: 'μ', insert: 'μ', title: 'মিউ (μ)' },
      { label: 'σ', insert: 'σ', title: 'সিগমা (σ)' },
      { label: 'φ', insert: 'φ', title: 'ফাই (φ)' },
      { label: 'ω', insert: 'ω', title: 'ওমেগা ছোট (ω)' },
      { label: 'Ω', insert: 'Ω', title: 'ওহম / ওমেগা (Ω)' },
    ],
  },
  {
    id: 'relations_sets',
    labelBn: 'তুলনা, সেট ও ক্যালকুলাস',
    items: [
      { label: '<', insert: '<', title: 'ছোট (<)' },
      { label: '>', insert: '>', title: 'বড় (>)' },
      { label: '≤', insert: '≤', title: 'ছোট বা সমান (≤)' },
      { label: '≥', insert: '≥', title: 'বড় বা সমান (≥)' },
      { label: '∝', insert: '∝', title: 'সমানুপাতিক (∝)' },
      { label: '∞', insert: '∞', title: 'অসীম (∞)' },
      { label: '∴', insert: '∴', title: 'অতএব (∴)' },
      { label: '∵', insert: '∵', title: 'যেহেতু (∵)' },
      { label: '⇒', insert: '⇒', title: 'অতএব নির্দেশক (⇒)' },
      { label: '⇔', insert: '⇔', title: 'উভয়মুখী শর্ত (⇔)' },
      { label: '→', insert: '→', title: 'তীর চিহ্ন (→)' },
      { label: '∈', insert: '∈', title: 'সদস্য (∈)' },
      { label: '∉', insert: '∉', title: 'সদস্য নয় (∉)' },
      { label: '⊂', insert: '⊂', title: 'উপসেট (⊂)' },
      { label: '⊆', insert: '⊆', title: 'উপসেট বা সমান (⊆)' },
      { label: '∪', insert: '∪', title: 'সংযোগ সেট (∪)' },
      { label: '∩', insert: '∩', title: 'ছেদ সেট (∩)' },
      { label: '∅', insert: '∅', title: 'ফাঁকা সেট (∅)' },
      { label: '∑', insert: '∑', title: 'সমষ্টি (∑)' },
      { label: '∏', insert: '∏', title: 'গুণফল (∏)' },
      { label: '∫', insert: '∫', title: 'সমাকলন (∫)' },
      { label: '∂', insert: '∂', title: 'আংশিক অন্তরক (∂)' },
      { label: '∇', insert: '∇', title: 'নাবলা / গ্রেডিয়েন্ট (∇)' },
    ],
  },
  {
    id: 'latex',
    labelBn: 'ফর্মুলা ও সমাধান টেমপ্লেট',
    items: [
      { label: '$...$', insert: '$$', title: 'ইনলাইন গণিত ফর্মুলা ($...$)', cursorOffset: 1, isWide: true },
      { label: 'ভগ্নাংশ (a/b)', insert: '$\\frac{a}{b}$', title: 'ভগ্নাংশ লিখুন', cursorOffset: 4, isWide: true },
      { label: 'বর্গমূল √x', insert: '$\\sqrt{x}$', title: 'বর্গমূল ফর্মুলা', cursorOffset: 2, isWide: true },
      { label: 'n-তম মূল ⁿ√x', insert: '$\\sqrt[n]{x}$', title: 'n-তম মূল', cursorOffset: 2, isWide: true },
      { label: 'ঘাত xⁿ', insert: '$x^{2}$', title: 'সূচক / পাওয়ার', cursorOffset: 2, isWide: true },
      { label: 'সাবস্ক্রিপ্ট xₙ', insert: '$x_{1}$', title: 'নিচের সূচক', cursorOffset: 2, isWide: true },
      { label: 'লগ logₐb', insert: '$\\log_{a}{b}$', title: 'লগারিদম', cursorOffset: 2, isWide: true },
      { label: 'sin θ', insert: '$\\sin\\theta$', title: 'সাইন থিটা', isWide: true },
      { label: 'cos θ', insert: '$\\cos\\theta$', title: 'কস থিটা', isWide: true },
      { label: 'tan θ', insert: '$\\tan\\theta$', title: 'ট্যান থিটা', isWide: true },
      { label: 'লিমিট lim', insert: '$\\lim_{x \\to 0}$', title: 'লিমিট', cursorOffset: 2, isWide: true },
      { label: 'সমাকলন ∫ₐᵇ', insert: '$\\int_{a}^{b} f(x)\\,dx$', title: 'নির্দিষ্ট সমাকলন', isWide: true },
      { label: 'সমষ্টি ∑', insert: '$\\sum_{i=1}^{n} x_{i}$', title: 'ধারা সমষ্টি', isWide: true },
      { label: 'ম্যাট্রিক্স', insert: '$$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$$', title: '২×২ ম্যাট্রিক্স', isWide: true },
      { label: 'ধাপ সমাধান', insert: 'ধাপ ১: দেওয়া আছে, \nধাপ ২: সূত্র অনুযায়ী, \n∴ নির্ণেয় মান = ', title: 'সমাধান লেখার ধাপ টেমপ্লেট', isWide: true },
    ],
  },
];

interface MathSymbolToolbarProps {
  targets: MathTargetField[];
  activeTargetId?: string;
  onSelectTargetId?: (id: string) => void;
  defaultOpen?: boolean;
  compact?: boolean;
  title?: string;
}

export function insertSymbolAtCursor(
  field: MathTargetField,
  insertText: string,
  cursorOffset = 0
) {
  const el = field.elementRef?.current;
  if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const current = field.value || '';
    const next = current.slice(0, start) + insertText + current.slice(end);
    field.onChange(next);
    const nextCursor = Math.max(0, start + insertText.length - cursorOffset);
    requestAnimationFrame(() => {
      try {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      } catch {}
    });
    return;
  }
  field.onChange((field.value || '') + insertText);
}

export const MathSymbolToolbar: React.FC<MathSymbolToolbarProps> = ({
  targets,
  activeTargetId,
  onSelectTargetId,
  defaultOpen = true,
  compact = false,
  title = 'গণিত ও বিশেষ চিহ্ন প্যালেট (Math & Symbol Palette)',
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeCategory, setActiveCategory] = useState<string>('basic');
  const [showPreview, setShowPreview] = useState(false);
  const [internalTargetId, setInternalTargetId] = useState<string>(targets[0]?.id || '');

  const currentTargetId = activeTargetId || internalTargetId || targets[0]?.id || '';
  const activeField = targets.find((t) => t.id === currentTargetId) || targets[0];
  const currentCategory =
    MATH_SYMBOL_CATEGORIES.find((c) => c.id === activeCategory) || MATH_SYMBOL_CATEGORIES[0];

  const handleSelectTarget = (id: string) => {
    setInternalTargetId(id);
    onSelectTargetId?.(id);
  };

  if (!targets.length) return null;

  return (
    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 overflow-hidden transition-colors">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-indigo-100/70 dark:bg-indigo-950/60 border-b border-indigo-200/80 dark:border-indigo-900/50">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900 dark:text-indigo-200 cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>{title}</span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          )}
        </button>

        <div className="flex items-center gap-1.5">
          {activeField && (
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                showPreview
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
              }`}
            >
              {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showPreview ? 'প্রিভিউ বন্ধ' : 'গণিত প্রিভিউ'}</span>
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className={`${compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}>
          {/* Target Field Selector (when multiple inputs exist) */}
          {targets.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-0.5">
                কোথায় বসবে:
              </span>
              {targets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTarget(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    t.id === activeField?.id
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* Symbol Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {MATH_SYMBOL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  activeCategory === cat.id
                    ? 'bg-slate-900 dark:bg-indigo-500 text-white shadow-2xs'
                    : 'bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-white'
                }`}
              >
                {cat.labelBn}
              </button>
            ))}
          </div>

          {/* Clickable Math & Special Symbols Grid */}
          <div className="flex flex-wrap gap-1.5">
            {currentCategory.items.map((item, idx) => (
              <button
                key={`${currentCategory.id}-${idx}-${item.label}`}
                type="button"
                title={item.title}
                onMouseDown={(e) => {
                  // Prevent losing selection range inside the active input/textarea
                  e.preventDefault();
                }}
                onClick={() => {
                  if (!activeField) return;
                  insertSymbolAtCursor(activeField, item.insert, item.cursorOffset || 0);
                }}
                className={`${
                  item.isWide ? 'px-2.5 py-1.5 text-[11px]' : 'min-w-[34px] h-8 px-2 text-sm'
                } font-math font-bold rounded-lg bg-white dark:bg-slate-800 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xs active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Live KaTeX Preview Box */}
          {showPreview && activeField && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>লাইভ প্রিভিউ — {activeField.label}</span>
                </span>
              </div>
              {activeField.value?.trim() ? (
                <div className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 pt-1">
                  <MathMarkdownRenderer content={activeField.value} />
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">
                  টেক্সট বা গণিত সূত্র লিখলে এখানে লাইভ প্রিভিউ দেখা যাবে।
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
