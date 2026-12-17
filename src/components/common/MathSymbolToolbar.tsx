import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Languages,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import { MathMarkdownRenderer } from './MathMarkdownRenderer';

export interface MathTargetField {
  id: string;
  label: string;
  value: string;
  onChange: (nextVal: string) => void;
  elementRef?: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
}

export type SubjectToolbarMode = 'math' | 'english' | 'bangla' | 'science_ict';

interface SymbolItem {
  label: string;
  insert: string;
  title: string;
  cursorOffset?: number;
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
      { label: '!', insert: '!', title: 'ফ্যাক্টরিয়াল (!)' },
      { label: '✓', insert: '✓', title: 'সঠিক চিহ্ন (✓)' },
      { label: '✗', insert: '✗', title: 'ভুল চিহ্ন (✗)' },
    ],
  },
  {
    id: 'currency_brackets',
    labelBn: 'মুদ্রা ও ব্র্যাকেট',
    items: [
      { label: '৳', insert: '৳', title: 'টাকা (৳)' },
      { label: '$', insert: '$', title: 'ডলার / গণিত ডিলিমিটার ($)' },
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
      { label: '°', insert: '°', title: 'ডিগ্রি (°)' },
      { label: '′', insert: '′', title: 'মিনিট / প্রাইম (′)' },
      { label: '″', insert: '″', title: 'সেকেন্ড / ডাবল প্রাইম (″)' },
    ],
  },
  {
    id: 'geometry_greek',
    labelBn: 'জ্যামিতি ও গ্রিক',
    items: [
      { label: '∆', insert: '∆', title: 'ডেল্টা (∆)' },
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
    labelBn: 'ফর্মুলা ও টেমপ্লেট',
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

const ENGLISH_ITEMS: SymbolItem[] = [
  { label: '_____', insert: ' _____ ', title: 'শূন্যস্থান (Blank)', isWide: true },
  { label: '[ ___ ]', insert: ' [ _____ ] ', title: 'বদ্ধ শূন্যস্থান', isWide: true },
  { label: '→', insert: ' → ', title: 'Transformation arrow (→)' },
  { label: '↔', insert: ' ↔ ', title: 'Antonym / Interchangeable (↔)' },
  { label: '≠', insert: ' ≠ ', title: 'Not equal (≠)' },
  { label: '—', insert: ' — ', title: 'Em dash (—)' },
  { label: '“ ”', insert: '“”', title: 'Double quotation marks', cursorOffset: 1 },
  { label: '‘ ’', insert: '‘’', title: 'Single quotation marks', cursorOffset: 1 },
  { label: '...', insert: '...', title: 'Ellipsis (...)' },
  { label: '/', insert: '/', title: 'Slash / Alternative' },
  { label: 'ˈ', insert: 'ˈ', title: 'IPA Primary stress' },
  { label: 'ə', insert: 'ə', title: 'IPA Schwa (ə)' },
  { label: 'ɪ', insert: 'ɪ', title: 'IPA Short i (ɪ)' },
  { label: 'iː', insert: 'iː', title: 'IPA Long i (iː)' },
  { label: 'æ', insert: 'æ', title: 'IPA Ash (æ)' },
  { label: 'ʌ', insert: 'ʌ', title: 'IPA Caret (ʌ)' },
  { label: 'ɑː', insert: 'ɑː', title: 'IPA Long a (ɑː)' },
  { label: 'ɔː', insert: 'ɔː', title: 'IPA Long o (ɔː)' },
  { label: 'ʊ', insert: 'ʊ', title: 'IPA Short u (ʊ)' },
  { label: 'uː', insert: 'uː', title: 'IPA Long u (uː)' },
  { label: 'θ', insert: 'θ', title: 'IPA Voiceless th (θ)' },
  { label: 'ð', insert: 'ð', title: 'IPA Voiced th (ð)' },
  { label: 'ʃ', insert: 'ʃ', title: 'IPA sh (ʃ)' },
  { label: 'ʒ', insert: 'ʒ', title: 'IPA zh (ʒ)' },
  { label: 'tʃ', insert: 'tʃ', title: 'IPA ch (tʃ)' },
  { label: 'dʒ', insert: 'dʒ', title: 'IPA j (dʒ)' },
  { label: 'ŋ', insert: 'ŋ', title: 'IPA ng (ŋ)' },
  { label: 'Sub + Verb', insert: 'Subject + Verb + Object', title: 'Sentence Structure', isWide: true },
  { label: '✓ Correct', insert: '✓ ', title: 'Correct tag', isWide: true },
];

const BANGLA_ITEMS: SymbolItem[] = [
  { label: '।', insert: '।', title: 'দাঁড়ি (।)' },
  { label: '√ (ধাতু)', insert: '√', title: 'ধাতু চিহ্ন (√)', isWide: true },
  { label: '+ (সন্ধি)', insert: ' + ', title: 'সন্ধি বিভাজন (+)', isWide: true },
  { label: '= (সমাস)', insert: ' = ', title: 'ব্যাসবাক্য / সমাস (=)', isWide: true },
  { label: '→', insert: ' → ', title: 'পরিবর্তিত রূপ (→)' },
  { label: 'ং', insert: 'ং', title: 'অনুস্বার (ং)' },
  { label: 'ঃ', insert: 'ঃ', title: 'বিসর্গ (ঃ)' },
  { label: 'ঁ', insert: 'ঁ', title: 'চন্দ্রবিন্দু (ঁ)' },
  { label: 'ৎ', insert: 'ৎ', title: 'খণ্ড ত (ৎ)' },
  { label: '্ (হসন্ত)', insert: '্', title: 'হসন্ত (্)', isWide: true },
  { label: '—', insert: ' — ', title: 'ড্যাশ (—)' },
  { label: ';', insert: '; ', title: 'সেমিকোলন (;)' },
  { label: ':', insert: ': ', title: 'কোলন (:)' },
  { label: '“ ”', insert: '“”', title: 'উদ্ধৃতি চিহ্ন', cursorOffset: 1 },
  { label: '‘ ’', insert: '‘’', title: 'একক উদ্ধৃতি চিহ্ন', cursorOffset: 1 },
  { label: '_____', insert: ' _____ ', title: 'শূন্যস্থান', isWide: true },
  { label: 'প্রত্যয়', insert: '√ + ', title: 'ধাতু ও প্রত্যয় ফরম্যাট', isWide: true },
  { label: 'উপসর্গ', insert: 'উপসর্গ + মূল শব্দ', title: 'উপসর্গ টেমপ্লেট', isWide: true },
  { label: 'কারক-বিভক্তি', insert: 'কারক ও বিভক্তি: ', title: 'কারক ও বিভক্তি ট্যাগ', isWide: true },
];

const SCIENCE_ICT_ITEMS: SymbolItem[] = [
  { label: '⇌', insert: ' ⇌ ', title: 'উভমুখী বিক্রিয়া (⇌)' },
  { label: '→', insert: ' → ', title: 'সম্মুখমুখী বিক্রিয়া (→)' },
  { label: '↑', insert: '↑', title: 'গ্যাস নির্গমন (↑)' },
  { label: '↓', insert: '↓', title: 'অধঃক্ষেপ (↓)' },
  { label: '∆ (তাপ)', insert: '∆', title: 'তাপ পরিবর্তন (∆)', isWide: true },
  { label: '°C', insert: '°C', title: 'ডিগ্রি সেলসিয়াস (°C)' },
  { label: '°F', insert: '°F', title: 'ডিগ্রি ফারেনহাইট (°F)' },
  { label: 'Ω', insert: 'Ω', title: 'ওহম (Ω)' },
  { label: 'µ', insert: 'µ', title: 'মাইক্রো (µ)' },
  { label: 'λ', insert: 'λ', title: 'তরঙ্গদৈর্ঘ্য (λ)' },
  { label: '₀', insert: '₀', title: 'সাবস্ক্রিপ্ট ০' },
  { label: '₁', insert: '₁', title: 'সাবস্ক্রিপ্ট ১' },
  { label: '₂', insert: '₂', title: 'সাবস্ক্রিপ্ট ২' },
  { label: '₃', insert: '₃', title: 'সাবস্ক্রিপ্ট ৩' },
  { label: '₄', insert: '₄', title: 'সাবস্ক্রিপ্ট ৪' },
  { label: '⁺', insert: '⁺', title: 'ধনাত্মক আয়ন (+)' },
  { label: '⁻', insert: '⁻', title: 'ঋণাত্মক আয়ন (-)' },
  { label: '²⁺', insert: '²⁺', title: 'দ্বি-ধনাত্মক আয়ন' },
  { label: '²⁻', insert: '²⁻', title: 'দ্বি-ঋণাত্মক আয়ন' },
  { label: '⊕', insert: '⊕', title: 'XOR গেট (⊕)' },
  { label: '⊙', insert: '⊙', title: 'XNOR গেট (⊙)' },
  { label: '∧', insert: '∧', title: 'লজিক্যাল AND (∧)' },
  { label: '∨', insert: '∨', title: 'লজিক্যাল OR (∨)' },
  { label: '¬', insert: '¬', title: 'লজিক্যাল NOT (¬)' },
  { label: 'A̅', insert: 'A̅', title: 'পূরক A-bar (A̅)' },
  { label: 'B̅', insert: 'B̅', title: 'পূরক B-bar (B̅)' },
  { label: '( )₂', insert: '()₂', title: 'বাইনারি ভিত্তি (₂)', cursorOffset: 2 },
  { label: '( )₈', insert: '()₈', title: 'অক্টাল ভিত্তি (₈)', cursorOffset: 2 },
  { label: '( )₁₆', insert: '()₁₆', title: 'হেক্সাডেসিমেল ভিত্তি (₁₆)', cursorOffset: 3 },
  { label: 'H₂O', insert: 'H₂O', title: 'পানি (H₂O)', isWide: true },
  { label: 'CO₂', insert: 'CO₂', title: 'কার্বন ডাই-অক্সাইড (CO₂)', isWide: true },
  { label: '×10⁸', insert: '×10⁸', title: 'বৈজ্ঞানিক ঘাত', isWide: true },
];

type NestedTemplateId =
  | 'frac_pow'
  | 'sqrt_frac'
  | 'pow_frac'
  | 'mixed_frac'
  | 'root_sum_frac'
  | 'matrix_2x2';

const NESTED_TEMPLATES: Array<{
  id: NestedTemplateId;
  labelBn: string;
  previewFormula: string;
  build: (a: string, b: string, c: string, n: string) => string;
  showC?: boolean;
  showN?: boolean;
}> = [
  {
    id: 'frac_pow',
    labelBn: 'ভগ্নাংশের পাওয়ার (A/B)ⁿ',
    previewFormula: '$\\left(\\frac{A}{B}\\right)^{n}$',
    build: (a, b, _c, n) => `$\\left(\\frac{${a || 'a'}}{${b || 'b'}}\\right)^{${n || 'n'}}$`,
    showN: true,
  },
  {
    id: 'sqrt_frac',
    labelBn: 'রুটের ভেতর ভগ্নাংশ √(A/B)',
    previewFormula: '$\\sqrt{\\frac{A}{B}}$',
    build: (a, b) => `$\\sqrt{\\frac{${a || 'a'}}{${b || 'b'}}}$`,
  },
  {
    id: 'pow_frac',
    labelBn: 'ভগ্নাংশের ভেতর পাওয়ার (Aⁿ ± Bⁿ)/C',
    previewFormula: '$\\frac{A^{n} + B^{n}}{C}$',
    build: (a, b, c, n) => `$\\frac{${a || 'a'}^{${n || '2'}} + ${b || 'b'}^{${n || '2'}}}{${c || 'c'}}$`,
    showC: true,
    showN: true,
  },
  {
    id: 'mixed_frac',
    labelBn: 'মিশ্র ভগ্নাংশ A(B/C)',
    previewFormula: '$A\\frac{B}{C}$',
    build: (a, b, c) => `$${a || '1'}\\frac{${b || '2'}}{${c || '3'}}$`,
    showC: true,
  },
  {
    id: 'root_sum_frac',
    labelBn: 'রুট ভগ্নাংশ (√A ± √B)/C',
    previewFormula: '$\\frac{\\sqrt{A} + \\sqrt{B}}{C}$',
    build: (a, b, c) => `$\\frac{\\sqrt{${a || 'a'}} + \\sqrt{${b || 'b'}}}{${c || 'c'}}$`,
    showC: true,
  },
  {
    id: 'matrix_2x2',
    labelBn: '২×২ ম্যাট্রিক্স [A B; C D]',
    previewFormula: '$\\begin{pmatrix} A & B \\\\ C & D \\end{pmatrix}$',
    build: (a, b, c, n) => `$\\begin{pmatrix} ${a || 'a'} & ${b || 'b'} \\\\ ${c || 'c'} & ${n || 'd'} \\end{pmatrix}$`,
    showC: true,
    showN: true,
  },
];

interface MathSymbolToolbarProps {
  targets: MathTargetField[];
  activeTargetId?: string;
  onSelectTargetId?: (id: string) => void;
  defaultOpen?: boolean;
  defaultSubjectMode?: SubjectToolbarMode;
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
      } catch {
        // ignore focus errors
      }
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
  defaultSubjectMode = 'math',
  compact = false,
  title = 'বিষয়ভিত্তিক সিম্বল ও সূত্র স্টুডিও (Symbol & Formula Studio)',
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [subjectMode, setSubjectMode] = useState<SubjectToolbarMode>(defaultSubjectMode);
  const [activeCategory, setActiveCategory] = useState<string>('basic');
  const [showNestedBuilder, setShowNestedBuilder] = useState<boolean>(false);
  const [showPreview, setShowPreview] = useState(false);
  const [internalTargetId, setInternalTargetId] = useState<string>(targets[0]?.id || '');

  // Interactive Nested Formula Builder state
  const [nestedTpl, setNestedTpl] = useState<NestedTemplateId>('frac_pow');
  const [slotA, setSlotA] = useState('x');
  const [slotB, setSlotB] = useState('y');
  const [slotC, setSlotC] = useState('z');
  const [slotN, setSlotN] = useState('2');

  const currentTargetId = activeTargetId || internalTargetId || targets[0]?.id || '';
  const activeField = targets.find((t) => t.id === currentTargetId) || targets[0];
  const currentCategory =
    MATH_SYMBOL_CATEGORIES.find((c) => c.id === activeCategory) || MATH_SYMBOL_CATEGORIES[0];

  const activeNestedTemplate =
    NESTED_TEMPLATES.find((t) => t.id === nestedTpl) || NESTED_TEMPLATES[0];
  const builtNestedLatex = useMemo(
    () => activeNestedTemplate.build(slotA.trim(), slotB.trim(), slotC.trim(), slotN.trim()),
    [activeNestedTemplate, slotA, slotB, slotC, slotN]
  );

  const handleSelectTarget = (id: string) => {
    setInternalTargetId(id);
    onSelectTargetId?.(id);
  };

  if (!targets.length) return null;

  const subjectModes: Array<{ id: SubjectToolbarMode; labelBn: string; icon: React.ReactNode }> = [
    { id: 'math', labelBn: 'গণিত ও সূত্র', icon: <Calculator className="w-3 h-3" /> },
    { id: 'english', labelBn: 'ইংরেজি', icon: <Languages className="w-3 h-3" /> },
    { id: 'bangla', labelBn: 'বাংলা ব্যাকরণ', icon: <BookOpen className="w-3 h-3" /> },
    { id: 'science_ict', labelBn: 'বিজ্ঞান ও ICT', icon: <Atom className="w-3 h-3" /> },
  ];

  const activeSymbolList: SymbolItem[] =
    subjectMode === 'english'
      ? ENGLISH_ITEMS
      : subjectMode === 'bangla'
      ? BANGLA_ITEMS
      : subjectMode === 'science_ict'
      ? SCIENCE_ICT_ITEMS
      : currentCategory.items;

  return (
    <div className="rounded-2xl border border-indigo-200/90 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-[#111A2E] overflow-hidden transition-colors">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-indigo-100/75 dark:bg-indigo-950/60 border-b border-indigo-200/80 dark:border-indigo-900/50">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950 dark:text-indigo-100 cursor-pointer"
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
          {subjectMode === 'math' && isOpen && (
            <button
              type="button"
              onClick={() => setShowNestedBuilder((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                showNestedBuilder
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>জটিল সূত্র নির্মাতা</span>
            </button>
          )}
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
              <span>{showPreview ? 'প্রিভিউ বন্ধ' : 'লাইভ প্রিভিউ'}</span>
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className={`${compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'}`}>
          {/* Subject Mode Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-800">
            {subjectModes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSubjectMode(m.id);
                  if (m.id !== 'math') setShowNestedBuilder(false);
                }}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  subjectMode === m.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800'
                }`}
              >
                {m.icon}
                <span className="truncate">{m.labelBn}</span>
              </button>
            ))}
          </div>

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

          {/* Nested Formula Builder (Math mode) */}
          {subjectMode === 'math' && showNestedBuilder && (
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#0B1120] border border-indigo-200 dark:border-indigo-800/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>জটিল ভগ্নাংশ, রুট ও পাওয়ার নির্মাতা</span>
                </span>
                <div className="flex flex-wrap gap-1">
                  {NESTED_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setNestedTpl(tpl.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                        nestedTpl === tpl.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {tpl.labelBn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    মান A
                  </label>
                  <input
                    type="text"
                    value={slotA}
                    onChange={(e) => setSlotA(e.target.value)}
                    placeholder="যেমন: x+1"
                    className="font-math w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                    মান B
                  </label>
                  <input
                    type="text"
                    value={slotB}
                    onChange={(e) => setSlotB(e.target.value)}
                    placeholder="যেমন: 2"
                    className="font-math w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                  />
                </div>
                {activeNestedTemplate.showC && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                      মান C
                    </label>
                    <input
                      type="text"
                      value={slotC}
                      onChange={(e) => setSlotC(e.target.value)}
                      placeholder="যেমন: 3"
                      className="font-math w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                )}
                {activeNestedTemplate.showN && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                      {nestedTpl === 'matrix_2x2' ? 'মান D' : 'পাওয়ার / সূচক n'}
                    </label>
                    <input
                      type="text"
                      value={slotN}
                      onChange={(e) => setSlotN(e.target.value)}
                      placeholder="যেমন: 2"
                      className="font-math w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400/35 dark:placeholder:text-slate-500/30"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                    প্রিভিউ:
                  </span>
                  <div className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white">
                    <MathMarkdownRenderer content={builtNestedLatex} inline />
                  </div>
                </div>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (!activeField) return;
                    insertSymbolAtCursor(activeField, builtNestedLatex, 0);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{activeField?.label || 'টেক্সটে'}-এ বসান</span>
                </button>
              </div>
            </div>
          )}

          {/* Math Sub-Category Tabs */}
          {subjectMode === 'math' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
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
          )}

          {/* Clickable Symbols Grid */}
          <div className="flex flex-wrap gap-1.5">
            {activeSymbolList.map((item, idx) => (
              <button
                key={`${subjectMode}-${activeCategory}-${idx}-${item.label}`}
                type="button"
                title={item.title}
                onMouseDown={(e) => {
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
                <p className="text-[11px] text-slate-400/70 italic">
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
