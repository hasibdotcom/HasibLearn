import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface BankJobsCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const BankJobsCategoryScreen: React.FC<BankJobsCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="bank_jobs"
      sectionTitleBn="ব্যাংক জবস"
      headerSubtitleBn="বাংলাদেশ ব্যাংক ও সমন্বিত ব্যাংক"
      iconType="bank"
      pageKey="bank_jobs"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
