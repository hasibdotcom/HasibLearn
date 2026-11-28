import React from 'react';
import { ScreenType } from '../../types';
import { JobSolutionSectionScreen } from '../job/JobSolutionSectionScreen';

interface TeacherRecruitmentCategoryScreenProps {
  onNavigate: (screen: ScreenType) => void;
  onBack?: () => void;
}

export const TeacherRecruitmentCategoryScreen: React.FC<TeacherRecruitmentCategoryScreenProps> = ({
  onNavigate,
  onBack,
}) => {
  return (
    <JobSolutionSectionScreen
      section="teacher_recruitment"
      sectionTitleBn="শিক্ষক নিয়োগ"
      headerSubtitleBn="প্রাইমারি, মাধ্যমিক ও এনটিআরসিএ"
      iconType="teacher"
      pageKey="teacher_recruitment"
      onNavigate={onNavigate}
      onBack={onBack}
    />
  );
};
