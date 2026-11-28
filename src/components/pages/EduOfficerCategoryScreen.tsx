import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface EduOfficerCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const EduOfficerCategoryScreen: React.FC<EduOfficerCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="edu_officer"
      sectionTitleBn="শিক্ষা অফিসার"
      headerSubtitleBn="উপজেলা/থানা, সহকারী ও পিটিআই"
      iconType="edu_officer"
      pageKey="edu_officer"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
