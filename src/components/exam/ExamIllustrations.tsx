import React from 'react';

interface IllustrationProps {
  className?: string;
}

/**
 * Section A1 Banner Illustration: Student studying at desk with books & tablet
 */
export const BannerFavFolderIllustration: React.FC<IllustrationProps> = ({
  className = 'w-16 h-14',
}) => (
  <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
    <path
      d="M18 52C12 31 28 12 56 12C84 12 108 26 108 50C108 72 86 84 58 84C30 84 24 72 18 52Z"
      fill="#E5F4EA"
    />
    {/* Desk */}
    <rect x="20" y="58" width="66" height="5" rx="2.5" fill="#1F5135" />
    <rect x="26" y="63" width="4" height="20" rx="1.5" fill="#14532D" />
    <rect x="76" y="63" width="4" height="20" rx="1.5" fill="#14532D" />
    {/* Books & Paper on Desk */}
    <rect x="28" y="51" width="18" height="7" rx="1.5" fill="#86EFAC" stroke="#166534" strokeWidth="1.5" />
    <rect x="50" y="47" width="14" height="11" rx="2" fill="#FFFFFF" stroke="#166534" strokeWidth="1.5" />
    <line x1="53" y1="51" x2="61" y2="51" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="53" y1="54" x2="59" y2="54" stroke="#86EFAC" strokeWidth="1.5" strokeLinecap="round" />
    {/* Chair */}
    <rect x="81" y="45" width="14" height="20" rx="4" fill="#16A34A" />
    <rect x="86" y="65" width="4" height="17" rx="1.5" fill="#14532D" />
    {/* Student */}
    <circle cx="80" cy="27" r="7.5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.5" />
    <path d="M73 25C73 20 80 18 85 20C88 21 88 25 87 27C83 25 78 24 73 25Z" fill="#14532D" />
    <path d="M71 36C71 34 86 34 88 41L90 56H74L68 48L71 36Z" fill="#15803D" />
    {/* Arm leaning toward desk */}
    <path d="M74 41L62 49" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="61" cy="50" r="2.2" fill="#FDE6D8" />
    {/* Legs */}
    <path d="M76 56L70 79" stroke="#14532D" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M84 56L82 79" stroke="#166534" strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

/**
 * Section A2 Banner Illustration: Student with large checklist & lightbulb
 */
export const BannerCustomTestIllustration: React.FC<IllustrationProps> = ({
  className = 'w-16 h-14',
}) => (
  <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
    <path
      d="M14 54C10 30 30 10 60 12C90 14 110 32 106 54C102 76 80 86 52 84C24 82 18 76 14 54Z"
      fill="#E5F4EA"
    />
    {/* Checklist Board */}
    <rect x="50" y="16" width="44" height="58" rx="6" fill="#FFFFFF" stroke="#15803D" strokeWidth="2.5" />
    <rect x="64" y="12" width="16" height="7" rx="2.5" fill="#16A34A" />
    {[27, 41, 55].map((y, idx) => (
      <g key={idx}>
        <rect x="57" y={y} width="9" height="9" rx="2" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
        <path
          d={`M59 ${y + 4.5} L61 ${y + 6.5} L64 ${y + 2.5}`}
          stroke="#15803D"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="71" y1={y + 3} x2="87" y2={y + 3} stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="71" y1={y + 7} x2="82" y2={y + 7} stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
      </g>
    ))}
    {/* Lightbulb accent */}
    <circle cx="34" cy="22" r="8" fill="#BBF7D0" />
    <path d="M34 17C31.5 17 29.5 19 29.5 21.5C29.5 23 30.5 24 31.5 25V27H36.5V25C37.5 24 38.5 23 38.5 21.5C38.5 19 36.5 17 34 17Z" fill="#22C55E" />
    {/* Seated Person */}
    <circle cx="33" cy="40" r="6" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.5" />
    <path d="M27 38C28 34 36 33 39 37C36 37 30 37 27 38Z" fill="#14532D" />
    <rect x="26" y="47" width="14" height="18" rx="4" fill="#16A34A" />
    <path d="M39 50L50 43" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
    <rect x="22" y="64" width="18" height="16" rx="2" fill="#14532D" />
  </svg>
);

/**
 * Section E Bottom Banner Illustration: Student planning custom model test
 */
export const BannerBottomCreateIllustration: React.FC<IllustrationProps> = ({
  className = 'w-16 h-14',
}) => (
  <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 50C12 28 32 12 60 12C88 12 108 30 106 54C104 76 82 86 54 84C26 82 20 72 16 50Z"
      fill="#E5F4EA"
    />
    {/* Open Workbook */}
    <path d="M26 24H66V74H26C23 74 21 72 21 69V29C21 26 23 24 26 24Z" fill="#FFFFFF" stroke="#15803D" strokeWidth="2.2" />
    <circle cx="34" cy="36" r="4.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
    <path d="M32 36L33.5 37.5L36.5 34.5" stroke="#15803D" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="43" y1="36" x2="59" y2="36" stroke="#86EFAC" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="34" cy="49" r="4.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
    <path d="M32 49L33.5 50.5L36.5 47.5" stroke="#15803D" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="43" y1="49" x2="57" y2="49" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="34" cy="62" r="4.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
    <line x1="43" y1="62" x2="55" y2="62" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
    {/* Floating Check Badge & Pencil */}
    <circle cx="84" cy="34" r="14" fill="#16A34A" />
    <path d="M78 34L82 38L91 29" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M74 68L94 50L99 55L79 73L72 75L74 68Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
  </svg>
);

export const CategoryCardIllustration: React.FC<{
  illustrationKey: string;
  className?: string;
}> = ({ illustrationKey, className = 'w-16 h-12 sm:w-20 sm:h-14' }) => {
  switch (illustrationKey) {
    case 'subj_bangla':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Literary silhouette */}
          <circle cx="34" cy="34" r="10" fill="#A7F3D0" stroke="#166534" strokeWidth="1.4" />
          <path d="M27 32C27 27 33 25 38 27C37 31 32 32 27 32Z" fill="#14532D" />
          {/* Slanted Green Books */}
          <g transform="rotate(-12 68 42)">
            <rect x="46" y="18" width="16" height="44" rx="2.5" fill="#15803D" />
            <rect x="64" y="14" width="20" height="48" rx="3" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
            <rect x="68" y="22" width="12" height="16" rx="1.5" fill="#DCFCE7" />
            <text x="74" y="34" textAnchor="middle" fill="#14532D" fontSize="8" fontWeight="bold">অ</text>
          </g>
        </svg>
      );

    case 'subj_english':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          <circle cx="55" cy="24" r="9" fill="#14532D" />
          <circle cx="55" cy="26" r="6" fill="#FDE6D8" />
          <rect x="33" y="32" width="44" height="32" rx="4" fill="#16A34A" stroke="#14532D" strokeWidth="1.8" />
          <rect x="37" y="36" width="17" height="24" rx="2" fill="#ECFDF5" />
          <text x="45.5" y="46" textAnchor="middle" fill="#15803D" fontSize="5.2" fontWeight="bold">ENG</text>
          <rect x="64" y="41" width="18" height="18" rx="3" fill="#14532D" />
          <text x="73" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="bold">Aᵃ</text>
        </svg>
      );

    case 'subj_math':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Set square triangle */}
          <path d="M22 38L44 16V38H22Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.6" />
          <path d="M31 33L39 25V33H31Z" fill="#E3F4EA" />
          {/* Notebook & Calculator */}
          <rect x="44" y="24" width="24" height="32" rx="3" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.6" />
          <circle cx="56" cy="40" r="6" fill="#86EFAC" />
          <rect x="58" y="44" width="20" height="24" rx="3" fill="#14532D" />
          <rect x="61" y="47" width="14" height="5" rx="1" fill="#BBF7D0" />
          {/* Math symbols */}
          <text x="64" y="26" fill="#15803D" fontSize="10" fontWeight="bold">×</text>
          <text x="78" y="34" fill="#16A34A" fontSize="11" fontWeight="bold">+</text>
          <text x="34" y="58" fill="#15803D" fontSize="10" fontWeight="bold">π</text>
        </svg>
      );

    case 'subj_bd_affairs':
    case 'subj_current_affairs':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Stylized Green Bangladesh Map */}
          <path
            d="M44 14L53 16L60 24L67 27L65 38L72 47L68 62L62 63L59 50L50 56L43 52L40 38L34 31L40 21L44 14Z"
            fill="#15803D"
            stroke="#14532D"
            strokeWidth="1.4"
          />
          <circle cx="53" cy="36" r="7" fill="#DC2626" />
          {/* Waterlily & Palm accents */}
          <ellipse cx="76" cy="58" rx="9" ry="3.5" fill="#4ADE80" />
          <path d="M72 56L76 48L80 56H72Z" fill="#FB7185" />
          <circle cx="80" cy="24" r="5" fill="#F59E0B" />
        </svg>
      );

    case 'subj_intl_affairs':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Half Globe */}
          <path d="M30 44C30 59 41 68 55 68C69 68 80 59 80 44H30Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.6" />
          <path d="M38 45C42 52 49 55 56 54C63 53 69 49 72 45H38Z" fill="#86EFAC" />
          {/* Landmarks */}
          <rect x="42" y="20" width="5" height="24" rx="1" fill="#15803D" />
          <path d="M55 15L58 44H52L55 15Z" fill="#14532D" />
          <rect x="64" y="24" width="6" height="20" rx="1" fill="#22C55E" />
          <path d="M73 31C76 28 80 30 82 35C79 39 74 39 73 31Z" fill="#86EFAC" />
        </svg>
      );

    case 'subj_science':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Scientist */}
          <circle cx="42" cy="22" r="6" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.4" />
          <rect x="35" y="29" width="14" height="24" rx="3" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
          <path d="M38 53V66M46 53V66" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
          {/* Flask */}
          <path d="M26 24H31V30L34 36H23L26 30V24Z" fill="#86EFAC" stroke="#15803D" strokeWidth="1.4" />
          {/* Rocket */}
          <path d="M76 20C82 26 83 38 80 48H72C69 38 70 26 76 20Z" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.6" />
          <circle cx="76" cy="33" r="3" fill="#22C55E" />
          <path d="M72 48L76 58L80 48H72Z" fill="#EF4444" />
        </svg>
      );

    case 'subj_ict':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Monitor */}
          <rect x="54" y="22" width="32" height="22" rx="3" fill="#14532D" />
          <rect x="57" y="25" width="26" height="15" rx="1.5" fill="#86EFAC" />
          <rect x="66" y="44" width="8" height="6" fill="#15803D" />
          {/* Happy learner */}
          <circle cx="38" cy="29" r="6.5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.4" />
          <path d="M28 21L33 28M48 21L43 28" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="31" y="36" width="14" height="17" rx="3" fill="#16A34A" />
          <circle cx="38" cy="59" r="9" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.5" />
        </svg>
      );

    case 'subj_ethics':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Puzzle pieces */}
          <rect x="38" y="20" width="16" height="16" rx="2" fill="#86EFAC" stroke="#15803D" strokeWidth="1.4" />
          <rect x="54" y="20" width="16" height="16" rx="2" fill="#22C55E" stroke="#14532D" strokeWidth="1.4" />
          <rect x="38" y="36" width="16" height="16" rx="2" fill="#15803D" />
          <rect x="54" y="36" width="16" height="16" rx="2" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.4" />
          {/* Two figures collaborating */}
          <circle cx="28" cy="30" r="5" fill="#14532D" />
          <path d="M23 36H33L34 62H22L23 36Z" fill="#16A34A" />
          <circle cx="80" cy="30" r="5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.3" />
          <path d="M75 36H85L86 62H74L75 36Z" fill="#14532D" />
        </svg>
      );

    case 'subj_geography':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Rolling green hills & river */}
          <path d="M16 52C30 40 48 42 64 50C76 56 88 50 96 46V64C86 70 68 74 52 74C32 74 20 66 16 52Z" fill="#16A34A" />
          <path d="M22 58C38 52 54 62 72 56C82 52 90 54 94 58C86 68 70 74 52 74C36 74 26 68 22 58Z" fill="#14532D" />
          {/* Trees & Planet */}
          <path d="M28 50L34 32L40 50H28Z" fill="#14532D" />
          <path d="M38 52L43 36L48 52H38Z" fill="#15803D" />
          <circle cx="76" cy="26" r="7" fill="#86EFAC" />
          <ellipse cx="76" cy="26" rx="12" ry="3" stroke="#15803D" strokeWidth="1.3" transform="rotate(-18 76 26)" />
        </svg>
      );

    case 'subj_gk':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Stack of giant books */}
          <rect x="26" y="48" width="54" height="10" rx="2.5" fill="#15803D" />
          <rect x="30" y="58" width="50" height="9" rx="2.5" fill="#4ADE80" stroke="#14532D" strokeWidth="1.2" />
          {/* Learner with laptop */}
          <circle cx="52" cy="24" r="6" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.4" />
          <path d="M44 31H60L62 47H42L44 31Z" fill="#16A34A" />
          <rect x="46" y="38" width="16" height="10" rx="1.5" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.3" />
          {/* Giant pencil */}
          <path d="M68 62L82 34L87 37L73 65L68 62Z" fill="#F59E0B" stroke="#14532D" strokeWidth="1.2" />
        </svg>
      );

    case 'subj_mental_ability':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Big Bulb */}
          <circle cx="56" cy="30" r="15" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
          <rect x="49" y="45" width="14" height="10" rx="2" fill="#14532D" />
          <circle cx="56" cy="30" r="6" fill="#FFFFFF" />
          {/* Thinker & Gears */}
          <circle cx="30" cy="32" r="5.5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.3" />
          <rect x="25" y="38" width="10" height="22" rx="3" fill="#14532D" />
          <circle cx="78" cy="50" r="8" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.6" />
          <circle cx="78" cy="50" r="3" fill="#16A34A" />
        </svg>
      );

    case 'subj_law':
    case 'rec_judicial':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Balance Scale */}
          <rect x="52" y="18" width="4" height="44" rx="1.5" fill="#14532D" />
          <rect x="40" y="60" width="28" height="5" rx="2" fill="#15803D" />
          <line x1="28" y1="26" x2="80" y2="26" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
          {/* Left & Right Pans */}
          <path d="M28 26L20 44H36L28 26Z" stroke="#16A34A" strokeWidth="1.5" fill="none" />
          <path d="M18 44C20 50 36 50 38 44H18Z" fill="#22C55E" />
          <path d="M80 26L72 44H88L80 26Z" stroke="#16A34A" strokeWidth="1.5" fill="none" />
          <path d="M70 44C72 50 88 50 90 44H70Z" fill="#22C55E" />
          {/* Law Books */}
          <rect x="22" y="54" width="20" height="7" rx="1.5" fill="#15803D" />
          <rect x="24" y="48" width="18" height="6" rx="1.5" fill="#86EFAC" stroke="#14532D" strokeWidth="1" />
        </svg>
      );

    case 'rec_bcs':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          <rect x="24" y="20" width="62" height="36" rx="5" fill="#FFFFFF" stroke="#15803D" strokeWidth="2" />
          <rect x="28" y="25" width="54" height="24" rx="2.5" fill="#DCFCE7" />
          <text x="55" y="40" textAnchor="middle" fill="#14532D" fontSize="10" fontWeight="bold">BCS</text>
          <rect x="24" y="54" width="62" height="7" rx="2" fill="#16A34A" />
          <path d="M40 61V72L44 68L48 72V61H40Z" fill="#EF4444" />
        </svg>
      );

    case 'rec_teacher':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Chalkboard */}
          <rect x="24" y="18" width="52" height="32" rx="3" fill="#15803D" stroke="#14532D" strokeWidth="2" />
          <path d="M32 38L40 28L48 38" stroke="#86EFAC" strokeWidth="1.8" fill="none" />
          <line x1="54" y1="28" x2="68" y2="28" stroke="#DCFCE7" strokeWidth="2" />
          <line x1="54" y1="34" x2="64" y2="34" stroke="#86EFAC" strokeWidth="2" />
          {/* Teacher */}
          <circle cx="80" cy="24" r="6" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.4" />
          <path d="M74 31H86L88 64H72L74 31Z" fill="#14532D" />
          <path d="M74 36L56 32" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'rec_bank':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Bank Building */}
          <path d="M26 30L55 16L84 30H26Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.5" />
          <rect x="30" y="30" width="50" height="30" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
          {[36, 46, 56, 66].map((x) => (
            <rect key={x} x={x} y="34" width="5" height="22" rx="1" fill="#86EFAC" stroke="#15803D" strokeWidth="1" />
          ))}
          <rect x="26" y="58" width="58" height="5" rx="1.5" fill="#14532D" />
          {/* Coin accent */}
          <circle cx="28" cy="54" r="8" fill="#F59E0B" stroke="#14532D" strokeWidth="1.3" />
          <text x="28" y="57.5" textAnchor="middle" fill="#14532D" fontSize="9" fontWeight="bold">৳</text>
        </svg>
      );

    case 'rec_ministry':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Flag */}
          <line x1="55" y1="10" x2="55" y2="24" stroke="#14532D" strokeWidth="1.8" />
          <rect x="55" y="10" width="14" height="9" fill="#15803D" />
          <circle cx="62" cy="14.5" r="2.5" fill="#DC2626" />
          {/* Ministry Architecture */}
          <rect x="22" y="34" width="66" height="28" rx="2" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.6" />
          <rect x="42" y="24" width="26" height="38" rx="2" fill="#DCFCE7" stroke="#14532D" strokeWidth="1.6" />
          <rect x="50" y="48" width="10" height="14" rx="1.5" fill="#15803D" />
          {[28, 34, 71, 77].map((x) => (
            <rect key={x} x={x} y="40" width="4" height="6" rx="0.8" fill="#22C55E" />
          ))}
        </svg>
      );

    case 'rec_edu_officer':
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Screen with presenter */}
          <rect x="34" y="16" width="42" height="28" rx="4" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.8" />
          <circle cx="55" cy="25" r="4.5" fill="#15803D" />
          <path d="M46 39C46 33 64 33 64 39H46Z" fill="#22C55E" />
          {/* Desk books */}
          <rect x="42" y="48" width="26" height="14" rx="2" fill="#16A34A" />
          <circle cx="27" cy="54" r="5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.3" />
          <circle cx="83" cy="54" r="5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.3" />
        </svg>
      );

    case 'rec_admission':
    default:
      return (
        <svg viewBox="0 0 110 80" fill="none" className={className} aria-hidden="true">
          <path d="M12 45C10 22 30 8 56 10C82 12 100 24 98 46C96 66 76 74 52 74C28 74 14 66 12 45Z" fill="#E3F4EA" />
          {/* Trophy */}
          <path d="M24 22H36L34 34H26L24 22Z" fill="#F59E0B" stroke="#14532D" strokeWidth="1.3" />
          <rect x="28" y="34" width="4" height="6" fill="#14532D" />
          {/* Desk & Monitor */}
          <rect x="36" y="44" width="44" height="4" rx="2" fill="#14532D" />
          <rect x="46" y="25" width="22" height="16" rx="2" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.6" />
          <rect x="49" y="28" width="16" height="10" rx="1" fill="#86EFAC" />
          {/* Student */}
          <circle cx="76" cy="26" r="5.5" fill="#FDE6D8" stroke="#14532D" strokeWidth="1.3" />
          <rect x="70" y="33" width="12" height="19" rx="3" fill="#16A34A" />
          <rect x="72" y="52" width="4" height="14" rx="1.5" fill="#14532D" />
        </svg>
      );
  }
};
