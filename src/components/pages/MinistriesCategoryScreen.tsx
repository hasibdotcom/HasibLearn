import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface MinistriesCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const MinistriesCategoryScreen: React.FC<MinistriesCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="ministries"
      sectionTitleBn="বিভিন্ন মন্ত্রণালয়"
      headerSubtitleBn="মন্ত্রণালয়, অধিদপ্তর ও নন-ক্যাডার"
      iconType="ministries"
      pageKey="ministries"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
