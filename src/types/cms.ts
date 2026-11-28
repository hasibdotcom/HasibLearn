/**
 * HasibLearn Global CMS & Admin Edit Mode Type Definitions
 * Universal Content & Format Architecture
 */

export type CmsContentType =
  | 'text'          // Plain text, headings, paragraphs, descriptions
  | 'media'         // Images, icons, thumbnails, attachments
  | 'structure'     // Sections, cards, tabs, categories, containers
  | 'exam_content'  // Years, exams, chapters, questions, options, answers, explanations
  | 'document'      // PDFs, hand notes, lecture sheets, study materials
  | 'ui_config'     // Buttons, badges, filters, search placeholders, visibility, order
  | 'format'        // Dynamic content format definition
  | 'header'        // Page headers, titles, banners
  | 'card'          // Content cards, feature boxes, info cards
  | 'section'       // Content sections, major modules
  | 'grid'          // Grid layouts, item groups
  | 'banner';       // Promotional and status banners

export type CmsContentStatus = 'draft' | 'published' | 'hidden' | 'archived';

export interface CmsElementConfig {
  id: string;
  pageKey: string;
  elementKey: string;
  type: CmsContentType;
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  descriptionBn?: string;
  value?: any;
  icon?: string;
  badgeText?: string;
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'gold' | 'neutral';
  actionUrl?: string;
  actionScreen?: string;
  actionPayload?: Record<string, any>;
  visibility: boolean;
  order: number;
  metadata?: Record<string, any>;
  status?: CmsContentStatus;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CmsDynamicFormat {
  id: string;
  nameBn: string;
  nameEn?: string;
  type: string; // e.g. 'daily_quiz', 'model_test', 'live_exam', 'written_exam', 'viva', 'flash_card', 'short_note', 'video_lesson', 'pdf', 'practice_set', 'custom'
  icon: string;
  descriptionBn?: string;
  parentId?: string;
  order: number;
  visibility: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface CmsPageConfig {
  pageKey: string;
  pageTitleBn: string;
  pageType: string;
  descriptionBn?: string;
  elements: CmsElementConfig[];
  overrides: Record<string, any>;
  dynamicFormats: CmsDynamicFormat[];
  deletedElementIds?: string[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface CmsAuditLogEntry {
  id: string;
  adminUid: string;
  adminEmail?: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'REORDER' | 'VISIBILITY' | 'RESTORE' | 'PUBLISH';
  entityType: string;
  entityId: string;
  pageContext: string;
  details?: string;
  before?: any;
  after?: any;
  timestamp: string;
}

export interface CmsVersionHistory {
  id: string;
  pageKey: string;
  versionNumber: number;
  summary: string;
  snapshot: {
    pageKey: string;
    elements: CmsElementConfig[];
    overrides: Record<string, any>;
    dynamicFormats: CmsDynamicFormat[];
  };
  adminUid: string;
  adminEmail?: string;
  createdAt: string;
}

export interface PageContext {
  pageKey: string;
  pageTitleBn: string;
  pageType: string;
  categoryId?: string;
  subjectId?: string;
  chapterId?: string;
  examId?: string;
  noteId?: string;
  metadata?: Record<string, any>;
}

export interface ImpactAssessment {
  entityTitle: string;
  entityType: string;
  childCounts: {
    chapters?: number;
    questions?: number;
    notes?: number;
    exams?: number;
    subItems?: number;
  };
  hasChildren: boolean;
  warningMessage?: string;
}
