import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface JudicialServiceCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const JudicialServiceCategoryScreen: React.FC<JudicialServiceCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="judicial"
      sectionTitleBn="জুডিসিয়াল সার্ভিস"
      headerSubtitleBn="এডভোকেটশিপ ও BJS পরীক্ষা"
      iconType="judicial"
      pageKey="judicial"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
