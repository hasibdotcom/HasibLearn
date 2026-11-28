import { Subject, Chapter, Topic, Subtopic, MCQQuestion } from '../types';
import { hierarchyService } from './hierarchyService';
import { questionBankService } from './questionBankService';

export interface ISubjectService {
  getAllSubjects(category?: string, enabledOnly?: boolean): Promise<Subject[]>;
  getSubjectById(id: string): Promise<Subject | undefined>;
  getTopicsBySubjectId(subjectId: string, enabledOnly?: boolean): Promise<Topic[]>;
  getSubtopicsByTopicId(topicId: string, enabledOnly?: boolean): Promise<Subtopic[]>;
  getQuestionsBySubtopicId(subtopicId: string): Promise<MCQQuestion[]>;
  searchHierarchy(query: string): Promise<{ subjects: Subject[]; topics: Topic[]; subtopics: Subtopic[] }>;
}

class SubjectService implements ISubjectService {
  async getAllSubjects(category?: string, enabledOnly: boolean = true): Promise<Subject[]> {
    return hierarchyService.getSubjects(category, enabledOnly);
  }

  async getSubjectById(id: string): Promise<Subject | undefined> {
    return hierarchyService.getSubjectById(id);
  }

  async getTopicsBySubjectId(subjectId: string, enabledOnly: boolean = true): Promise<Topic[]> {
    return hierarchyService.getTopics(subjectId, enabledOnly);
  }

  async getSubtopicsByTopicId(topicId: string, enabledOnly: boolean = true): Promise<Subtopic[]> {
    return hierarchyService.getSubtopics(topicId, enabledOnly);
  }

  async getQuestionsBySubtopicId(subtopicId: string): Promise<MCQQuestion[]> {
    return questionBankService.getQuestions({ subtopicId, status: 'published' });
  }

  async searchHierarchy(query: string): Promise<{ subjects: Subject[]; topics: Topic[]; subtopics: Subtopic[] }> {
    const q = query.trim().toLowerCase();
    if (!q) return { subjects: [], topics: [], subtopics: [] };

    const allSubjects = hierarchyService.getSubjects();
    const allTopics = hierarchyService.getTopics();
    const allSubtopics = hierarchyService.getSubtopics();

    const matchedSubjects = allSubjects.filter(
      (s) => s.nameBn.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q) || s.descriptionBn.toLowerCase().includes(q)
    );

    const matchedTopics = allTopics.filter(
      (t) => t.nameBn.toLowerCase().includes(q) || (t.nameEn && t.nameEn.toLowerCase().includes(q))
    );

    const matchedSubtopics = allSubtopics.filter(
      (st) => st.nameBn.toLowerCase().includes(q) || (st.nameEn && st.nameEn.toLowerCase().includes(q)) || (st.descriptionBn && st.descriptionBn.toLowerCase().includes(q))
    );

    return {
      subjects: matchedSubjects,
      topics: matchedTopics,
      subtopics: matchedSubtopics,
    };
  }
}

export const subjectService = new SubjectService();
