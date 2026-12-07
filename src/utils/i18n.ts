/**
 * UI Internationalization & Localization Architecture
 * 
 * Scalable architecture supporting 100+ languages with automatic fallback:
 * Selected Language -> English ('en') -> Bengali ('bn')
 */

import { ALL_WORLD_LANGUAGES, POPULAR_LANGUAGES, LanguageItem } from './languagesData';

export type TranslationKey = 
  | 'nav_home'
  | 'nav_qbank'
  | 'nav_classes'
  | 'nav_exam'
  | 'nav_learn'
  | 'nav_profile'
  | 'nav_live_badge'
  | 'app_tagline'
  | 'premium_badge'
  | 'back'
  | 'settings_title'
  | 'settings_subtitle'
  | 'sec_display'
  | 'sec_notifications_data'
  | 'sec_account_security'
  | 'sec_study_preferences'
  | 'sec_privacy_settings'
  | 'sec_profile'
  | 'sec_storage'
  | 'sec_downloads'
  | 'sec_about'
  | 'sec_feedback'
  | 'dark_mode'
  | 'dark_mode_sub'
  | 'language'
  | 'language_sub'
  | 'font_size'
  | 'font_size_sub'
  | 'font_small'
  | 'font_normal'
  | 'font_large'
  | 'daily_quiz_reminder'
  | 'daily_quiz_sub'
  | 'notification_settings_btn'
  | 'notification_settings_desc'
  | 'study_pref_btn'
  | 'study_pref_desc'
  | 'privacy_settings_btn'
  | 'privacy_settings_desc'
  | 'wifi_only_pdf'
  | 'wifi_only_sub'
  | 'downloads_btn'
  | 'downloads_desc'
  | 'storage_cache'
  | 'clear_cache_btn'
  | 'clear_cache_desc'
  | 'profile_edit_btn'
  | 'profile_edit_desc'
  | 'change_password_btn'
  | 'change_password_desc'
  | 'account_security_info'
  | 'permanent_roll_label'
  | 'login_id_label'
  | 'app_version'
  | 'check_update_btn'
  | 'privacy_policy'
  | 'help_support'
  | 'about_hasiblearn'
  | 'logout_btn'
  | 'logout_confirm_title'
  | 'logout_confirm_msg'
  | 'logout_confirm_yes'
  | 'cancel'
  | 'save'
  | 'saved'
  | 'close'
  | 'reset_settings_btn'
  | 'reset_settings_desc';

export const translations: Record<string, Partial<Record<TranslationKey, string>>> = {
  bn: {
    nav_home: 'হোম',
    nav_qbank: 'প্রশ্নব্যাংক',
    nav_classes: 'ক্লাস/কোর্স',
    nav_exam: 'মডেল টেস্ট',
    nav_learn: 'পড়ালেখা',
    nav_profile: 'প্রোফাইল',
    nav_live_badge: 'লাইভ',
    app_tagline: 'অনলাইন লার্নিং প্ল্যাটফর্ম',
    premium_badge: 'প্রিমিয়াম',
    back: 'পেছনে যান',
    settings_title: 'অ্যাপ সেটিংস ও একাউন্ট সেন্টার',
    settings_subtitle: 'আপনার পছন্দমতো অ্যাপ ইন্টারফেস, স্থায়ী রোল নম্বর, নিরাপত্তা ও নোটিফিকেশন কনফিগার করুন',
    sec_display: 'ইন্টারফেস ও ডিসপ্লে',
    sec_notifications_data: 'বিজ্ঞপ্তি ও অ্যালার্ট',
    sec_account_security: 'অ্যাকাউন্ট ও নিরাপত্তা',
    sec_study_preferences: 'পড়াশোনা ও প্রস্তুতি পছন্দ',
    sec_privacy_settings: 'প্রাইভেসি ও গোপনীয়তা',
    sec_profile: 'প্রোফাইল সেটিংস',
    sec_storage: 'স্টোরেজ, ক্যাশ ও ডাটা',
    sec_downloads: 'অফলাইন ডাউনলোড সেটিংস',
    sec_about: 'অ্যাপ সম্পর্কিত ও সাপোর্ট',
    sec_feedback: 'মতামত ও ফিডব্যাক',
    dark_mode: 'ডার্ক মোড (Dark Theme)',
    dark_mode_sub: 'রাতের বেলায় চোখের স্বস্তির জন্য প্রিমিয়াম ডার্ক থিম',
    language: 'ভাষা (Language)',
    language_sub: '১০০+ বিশ্ব ভাষা থেকে ইন্টারফেসের ভাষা নির্বাচন করুন',
    font_size: 'লেখার সাইজ (Font Size)',
    font_size_sub: 'পড়ার সুবিধার জন্য লেখার মাপ পরিবর্তন করুন',
    font_small: 'ছোট',
    font_normal: 'স্বাভাবিক',
    font_large: 'বড়',
    daily_quiz_reminder: 'প্রতিদিনের লাইভ কুইজ রিমাইন্ডার',
    daily_quiz_sub: 'সকাল ৯টা ও রাত ৮টায় কুইজ খেলার জন্য রিমাইন্ডার',
    notification_settings_btn: 'বিস্তারিত নোটিফিকেশন সেন্টার',
    notification_settings_desc: 'ক্লাস, পরীক্ষা, কুইজ ও গুরুত্বপূর্ণ অ্যালার্ট কন্ট্রোল',
    study_pref_btn: 'স্টাডি ও পরীক্ষার পছন্দসমূহ',
    study_pref_desc: 'টার্গেট পরীক্ষা, বিষয় ও দৈনিক পড়ার লক্ষ্যমাত্রা',
    privacy_settings_btn: 'প্রাইভেসি সেটিংস',
    privacy_settings_desc: 'প্রোফাইল, লিডারবোর্ড র‍্যাংক ও স্ট্রিক দৃশ্যমানতা',
    wifi_only_pdf: 'শুধুমাত্র Wi-Fi তে PDF ডাউনলোড',
    wifi_only_sub: 'মোবাইল ডাটা সাশ্রয় করার জন্য ওয়াইফাই ছাড়া ডাউনলোড ব্লক রাখুন',
    downloads_btn: 'ডাউনলোডকৃত ফাইলসমূহ',
    downloads_desc: 'অফলাইনে পড়া হ্যান্ডনোট ও স্টাডি মেটেরিয়ালস',
    storage_cache: 'ক্যাশ মেমোরি ব্যবহার',
    clear_cache_btn: 'ক্যাশ ক্লিয়ার করুন',
    clear_cache_desc: 'অস্থায়ী ফাইল সাফ করে স্টোরেজ খালি করুন',
    profile_edit_btn: 'প্রোফাইল তথ্য পরিবর্তন',
    profile_edit_desc: 'নাম, ছবি, শ্রেণি ও টার্গেট পরীক্ষা আপডেট করুন',
    change_password_btn: 'পাসওয়ার্ড পরিবর্তন করুন',
    change_password_desc: 'অ্যাকাউন্টের নিরাপত্তা নিশ্চিত করতে নতুন পাসওয়ার্ড সেট করুন',
    account_security_info: 'স্থায়ী রোল ও লগইন নিরাপত্তা',
    permanent_roll_label: 'স্থায়ী রোল নম্বর',
    login_id_label: 'নিবন্ধিত পরিচিতি / লগইন আইডি',
    app_version: 'অ্যাপ ভার্সন',
    check_update_btn: 'নতুন আপডেট চেক করুন',
    privacy_policy: 'গোপনীয়তা ও নিরাপত্তা নীতি',
    help_support: 'সাহায্য ও সাপোর্ট সেন্টার (FAQ)',
    about_hasiblearn: 'Hasib Learn সম্পর্কে',
    logout_btn: 'অ্যাকাউন্ট থেকে লগআউট করুন',
    logout_confirm_title: 'লগআউট নিশ্চিতকরণ',
    logout_confirm_msg: 'আপনি কি নিশ্চিত যে Hasib Learn অ্যাকাউন্ট থেকে লগআউট করতে চান?',
    logout_confirm_yes: 'হ্যাঁ, লগআউট করুন',
    cancel: 'বাতিল করুন',
    save: 'সংরক্ষণ করুন',
    saved: 'সংরক্ষিত হয়েছে',
    close: 'বন্ধ করুন',
    reset_settings_btn: 'ডিফল্ট সেটিংসে রিসেট করুন',
    reset_settings_desc: 'অ্যাপের UI পছন্দসমূহ ডিফল্ট অবস্থায় ফিরিয়ে নিন',
  },
  en: {
    nav_home: 'Home',
    nav_qbank: 'Q-Bank',
    nav_classes: 'Classes',
    nav_exam: 'Exams',
    nav_learn: 'Study',
    nav_profile: 'Profile',
    nav_live_badge: 'LIVE',
    app_tagline: 'Online Learning Platform',
    premium_badge: 'PRO',
    back: 'Go Back',
    settings_title: 'Settings & Control Center',
    settings_subtitle: 'Configure your app interface, permanent roll, security and notifications',
    sec_display: 'Interface & Display',
    sec_notifications_data: 'Notifications & Alerts',
    sec_account_security: 'Account & Security',
    sec_study_preferences: 'Study & Exam Preferences',
    sec_privacy_settings: 'Privacy & Visibility',
    sec_profile: 'Profile Settings',
    sec_storage: 'Storage, Cache & Data',
    sec_downloads: 'Offline Download Settings',
    sec_about: 'About App & Support',
    sec_feedback: 'Feedback & Support',
    dark_mode: 'Dark Mode (Dark Theme)',
    dark_mode_sub: 'Eye-friendly deep navy dark atmosphere for night reading',
    language: 'Language',
    language_sub: 'Choose interface language from 100+ global languages',
    font_size: 'Font Size',
    font_size_sub: 'Scale text size for comfortable reading',
    font_small: 'Small',
    font_normal: 'Medium',
    font_large: 'Large',
    daily_quiz_reminder: 'Daily Live Quiz Reminder',
    daily_quiz_sub: 'Notifications at 9:00 AM & 8:00 PM',
    notification_settings_btn: 'Notification Center',
    notification_settings_desc: 'Manage class, exam, quiz and announcement alerts',
    study_pref_btn: 'Study & Exam Preferences',
    study_pref_desc: 'Target exam, focus subjects and daily study goals',
    privacy_settings_btn: 'Privacy Settings',
    privacy_settings_desc: 'Profile, leaderboard rank and streak visibility',
    wifi_only_pdf: 'Download PDF via Wi-Fi Only',
    wifi_only_sub: 'Save mobile cellular data by restricting heavy downloads',
    downloads_btn: 'Downloaded Files',
    downloads_desc: 'Offline lecture notes & study materials',
    storage_cache: 'Cache Storage Used',
    clear_cache_btn: 'Clear Cache',
    clear_cache_desc: 'Free up local temporary cache safely',
    profile_edit_btn: 'Edit Profile Information',
    profile_edit_desc: 'Update name, avatar, class and target exam',
    change_password_btn: 'Change Account Password',
    change_password_desc: 'Set a new password for account protection',
    account_security_info: 'Permanent Roll & Session Security',
    permanent_roll_label: 'Permanent Roll Number',
    login_id_label: 'Registered Identifier / Login ID',
    app_version: 'App Version',
    check_update_btn: 'Check for Updates',
    privacy_policy: 'Privacy & Security Policy',
    help_support: 'Help & Support Center (FAQ)',
    about_hasiblearn: 'About Hasib Learn',
    logout_btn: 'Log Out of Account',
    logout_confirm_title: 'Confirm Logout',
    logout_confirm_msg: 'Are you sure you want to log out of your Hasib Learn account?',
    logout_confirm_yes: 'Yes, Log Out',
    cancel: 'Cancel',
    save: 'Save Changes',
    saved: 'Saved Successfully',
    close: 'Close',
    reset_settings_btn: 'Reset Preferences to Default',
    reset_settings_desc: 'Restore default UI/UX settings without altering account data',
  },
  hi: {
    nav_home: 'होम',
    nav_qbank: 'प्रश्न बैंक',
    nav_classes: 'कक्षाएं',
    nav_exam: 'परीक्षाएं',
    nav_profile: 'प्रोफ़ाइल',
    settings_title: 'ऐप सेटिंग्स',
    settings_subtitle: 'इंटरफ़ेस, सुरक्षा और सूचनाएं प्रबंधित करें',
    dark_mode: 'डार्क मोड',
    language: 'भाषा',
    font_size: 'फ़ॉन्ट का आकार',
    font_small: 'छोटा',
    font_normal: 'मध्यम',
    font_large: 'बड़ा',
    permanent_roll_label: 'स्थायी रोल नंबर',
    save: 'सुरक्षित करें',
    cancel: 'रद्द करें',
  },
  ar: {
    nav_home: 'الرئيسية',
    nav_qbank: 'بنك الأسئلة',
    nav_classes: 'الدروس',
    nav_exam: 'الامتحانات',
    nav_profile: 'الملف الشخصي',
    settings_title: 'إعدادات التطبيق',
    settings_subtitle: 'إدارة الواجهة والأمان والإشعارات',
    dark_mode: 'الوضع الليلي',
    language: 'اللغة',
    font_size: 'حجم الخط',
    font_small: 'صغير',
    font_normal: 'متوسط',
    font_large: 'كبير',
    permanent_roll_label: 'رقم القيد الدائم',
    save: 'حفظ',
    cancel: 'إلغاء',
  },
  es: {
    nav_home: 'Inicio',
    nav_qbank: 'Banco de Preguntas',
    nav_classes: 'Clases',
    nav_exam: 'Exámenes',
    nav_profile: 'Perfil',
    settings_title: 'Ajustes de la Aplicación',
    dark_mode: 'Modo Oscuro',
    language: 'Idioma',
    font_size: 'Tamaño de Fuente',
    save: 'Guardar',
    cancel: 'Cancelar',
  },
  fr: {
    nav_home: 'Accueil',
    nav_qbank: 'Banque de Questions',
    nav_classes: 'Cours',
    nav_exam: 'Examens',
    nav_profile: 'Profil',
    settings_title: 'Paramètres',
    dark_mode: 'Mode Sombre',
    language: 'Langue',
    font_size: 'Taille du texte',
    save: 'Enregistrer',
    cancel: 'Annuler',
  },
  ur: {
    nav_home: 'ہوم',
    nav_qbank: 'سوالات کا بینک',
    nav_classes: 'کلاسز',
    nav_exam: 'امتحانات',
    nav_profile: 'پروفائل',
    settings_title: 'ایپ سیٹنگز',
    dark_mode: 'ڈارک موڈ',
    language: 'زبان',
    font_size: 'فونٹ سائز',
    permanent_roll_label: 'مستقل رول نمبر',
    save: 'محفوظ کریں',
    cancel: 'منسوخ کریں',
  },
};

/**
 * Extensible translator with two-level fallback:
 * Selected Lang -> English ('en') -> Bengali ('bn')
 */
export function getTranslation(key: TranslationKey, lang: string = 'bn'): string {
  const currentLang = translations[lang];
  if (currentLang && currentLang[key]) {
    return currentLang[key]!;
  }
  const enLang = translations.en;
  if (enLang && enLang[key]) {
    return enLang[key]!;
  }
  return translations.bn?.[key] || key;
}

export function useTranslation(lang: string = 'bn') {
  return {
    t: (key: TranslationKey): string => getTranslation(key, lang),
    lang,
    languages: ALL_WORLD_LANGUAGES,
    popularLanguages: POPULAR_LANGUAGES,
  };
}
