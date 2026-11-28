import React from 'react';
import { SubjectPrepIconKey } from '../../data/subjectPrepSeed';

interface SubjectPrepBadgeIconProps {
  iconKey?: SubjectPrepIconKey | string;
  className?: string;
}

export const SubjectPrepBadgeIcon: React.FC<SubjectPrepBadgeIconProps> = ({
  iconKey = 'bcs',
  className = 'w-12 h-12',
}) => {
  switch (iconKey) {
    case 'teacher':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M11 19C11 11 19 6 29 7C39 8 47 13 48 22C49 32 45 45 35 48C23 51 11 45 9 34C7.5 26.5 11 22 11 19Z"
            fill="#E3F5E9"
          />
          <rect x="14" y="16" width="24" height="16" rx="3" fill="#1E7B4F" stroke="#134E32" strokeWidth="1.5" />
          <rect x="16.5" y="18.5" width="19" height="11" rx="1.5" fill="#2A9D68" />
          <path d="M20 22H31M20 26H27" stroke="#E8FFF1" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="38" cy="31" r="4.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.3" />
          <path d="M31.5 42C31.5 38.2 34.4 35.8 38 35.8C41.6 35.8 44.5 38.2 44.5 42" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M27 32L32 27" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'bank':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M10 21C10 12 18 7 28 7C39 7 47 13 47 23C47 34 42 46 31 48C19 50 10 43 9 32C8.5 27 10 24 10 21Z"
            fill="#E2F5EB"
          />
          <path d="M28 12L42 20H14L28 12Z" fill="#0F766E" stroke="#115E59" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="15" y="20" width="26" height="3" rx="1" fill="#14B8A6" />
          <rect x="17.5" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="26.25" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="35" y="23.5" width="3.5" height="13.5" rx="0.8" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="14" y="37" width="28" height="4" rx="1.2" fill="#0F766E" />
          <circle cx="28" cy="16.5" r="1.6" fill="#FDE68A" />
        </svg>
      );

    case 'ministry':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M9 22C9 12 18 6 28 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9 43 8.5 32C8.2 27 9 25 9 22Z"
            fill="#E3F4EA"
          />
          <path d="M28 10V15" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28 10.5H35L33.5 13H28V10.5Z" fill="#DC2626" />
          <path d="M21 20C21 16.5 24 14.5 28 14.5C32 14.5 35 16.5 35 20H21Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.3" />
          <rect x="14" y="20" width="28" height="18" rx="2" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.4" />
          <rect x="18" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="26" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="34" y="24" width="4" height="5" rx="0.8" fill="#99F6E4" stroke="#0F766E" strokeWidth="1" />
          <rect x="25.5" y="31.5" width="5" height="6.5" rx="0.8" fill="#0F766E" />
          <rect x="12" y="38" width="32" height="3.2" rx="1.2" fill="#115E59" />
        </svg>
      );

    case 'edu_officer':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M11 19C12 10 21 6 30 7C40 8 47 15 47 25C47 36 41 46 30 48C19 50 10 42 9 32C8.5 26 10.5 22 11 19Z"
            fill="#E4F5EC"
          />
          <path
            d="M28 12L40 16.5V27C40 34.5 34.8 40.5 28 43C21.2 40.5 16 34.5 16 27V16.5L28 12Z"
            fill="#FFFFFF"
            stroke="#15803D"
            strokeWidth="1.6"
          />
          <path
            d="M20 22.5C22.8 21 25.5 21 28 22.8C30.5 21 33.2 21 36 22.5V33C33.2 31.6 30.5 31.6 28 33.2C25.5 31.6 22.8 31.6 20 33V22.5Z"
            fill="#DCFCE7"
            stroke="#16A34A"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M28 22.8V33.2" stroke="#16A34A" strokeWidth="1.3" />
          <circle cx="28" cy="17.5" r="2" fill="#F59E0B" />
        </svg>
      );

    case 'judicial':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M10 20C11 11 19 6 29 6.5C39 7 47 14 47 24C47 35 42 46 31 48C19 50 10 43 9 32C8.5 26 9.5 23 10 20Z"
            fill="#E3F4EA"
          />
          <path d="M28 13V38" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 38H36" stroke="#1E3A8A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 18H40" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 18L12.5 28H19.5L16 18Z" stroke="#B45309" strokeWidth="1.2" fill="none" />
          <path d="M12 28C12 30.2 13.8 32 16 32C18.2 32 20 30.2 20 28H12Z" fill="#F59E0B" />
          <path d="M40 18L36.5 28H43.5L40 18Z" stroke="#B45309" strokeWidth="1.2" fill="none" />
          <path d="M36 28C36 30.2 37.8 32 40 32C42.2 32 44 30.2 44 28H36Z" fill="#F59E0B" />
          <circle cx="28" cy="13" r="2.2" fill="#F59E0B" />
        </svg>
      );

    case 'admission':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M11 20C11 11 19 6 29 7C39 8 47 14 47 24C47 35 42 46 31 48C19 50 10 42 9.5 32C9 26 11 23 11 20Z"
            fill="#E4F5EB"
          />
          <path d="M28 12L42 18.5L28 25L14 18.5L28 12Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 22V29.5C20 32.5 23.6 34.5 28 34.5C32.4 34.5 36 32.5 36 29.5V22" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.3" />
          <path d="M40 19.5V29" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="40" cy="30.5" r="2" fill="#F59E0B" />
          <rect x="20" y="36.5" width="16" height="4.5" rx="1.2" fill="#10B981" />
        </svg>
      );

    case 'books':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M10 21C10 12 18 7 28 7C39 7 47 13 47 23C47 34 42 46 31 48C19 50 10 43 9 32C8.5 27 10 24 10 21Z"
            fill="#E5F6EC"
          />
          {/* Bottom book - Blue */}
          <rect x="14" y="32" width="27" height="8" rx="2" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.2" />
          <rect x="17" y="34" width="21" height="4" rx="1" fill="#EFF6FF" />
          {/* Middle book - Emerald */}
          <rect x="16" y="23.5" width="26" height="8" rx="2" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
          <rect x="19" y="25.5" width="20" height="4" rx="1" fill="#F0FDF4" />
          {/* Top book - Amber/Coral */}
          <rect x="13" y="15" width="26" height="8" rx="2" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <rect x="16" y="17" width="20" height="4" rx="1" fill="#FFFBEB" />
          {/* Bookmark ribbon */}
          <path d="M33 15V26L35 24.5L37 26V15H33Z" fill="#EF4444" />
        </svg>
      );

    case 'bcs':
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path
            d="M10 20C10 11 19 6 29 6.5C39 7 47 14 47 24C47 35 42 46 30 48.5C18 51 9.5 43 9 32C8.7 26.5 10 23 10 20Z"
            fill="#E2F5EA"
          />
          {/* Diploma / Certificate Scroll */}
          <rect x="16" y="24" width="24" height="15" rx="2.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
          <path d="M20 29H31M20 33.5H27" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="34.5" cy="32.5" r="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
          {/* Mortarboard Cap */}
          <path d="M28 11L41 16.5L28 22L15 16.5L28 11Z" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M38.5 18V25" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="38.5" cy="25.5" r="1.4" fill="#F59E0B" />
        </svg>
      );
  }
};
