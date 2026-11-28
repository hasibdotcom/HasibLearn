import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface AdmissionCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const AdmissionCategoryScreen: React.FC<AdmissionCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="admission"
      sectionTitleBn="ভর্তি পরীক্ষা"
      headerSubtitleBn="বিশ্ববিদ্যালয়, মেডিকেল ও গুচ্ছ"
      iconType="admission"
      pageKey="admission"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
