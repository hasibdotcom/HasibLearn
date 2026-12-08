import React, { useState, useEffect } from 'react';
import {
  ListTree,
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FolderOpen,
  Layers,
  Check,
  X,
  Lock,
} from 'lucide-react';
import { Subject, Topic, Subtopic, UserProfile } from '../../types';
import { hierarchyService } from '../../services/hierarchyService';
import { questionBankService } from '../../services/questionBankService';
import { adminService } from '../../services/adminService';
import { teamPermissionService } from '../../services/teamPermissionService';
import { trashService } from '../../services/trashService';
import { PremiumSelect } from '../common/PremiumSelect';
import { AdaptiveModalPortal } from '../common/AdaptiveModalPortal';

interface AdminHierarchyTabProps {
  user: UserProfile | null;
}

export const AdminHierarchyTab: React.FC<AdminHierarchyTabProps> = ({ user }) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);

  // Subject Modal
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({
    nameBn: '',
    nameEn: '',
    descriptionBn: '',
    category: 'academic' as 'academic' | 'admission' | 'job' | 'skills' | 'other',
    color: 'bg-blue-600',
    popular: false,
    order: 1,
    isEnabled: true,
  });

  // Topic Modal
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [topicForm, setTopicForm] = useState({
    nameBn: '',
    nameEn: '',
    descriptionBn: '',
    order: 1,
    isEnabled: true,
  });

  // Subtopic Modal
  const [isSubtopicModalOpen, setIsSubtopicModalOpen] = useState(false);
  const [editingSubtopic, setEditingSubtopic] = useState<Subtopic | null>(null);
  const [subtopicForm, setSubtopicForm] = useState({
    nameBn: '',
    nameEn: '',
    descriptionBn: '',
    order: 1,
    isEnabled: true,
  });

  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  // Permissions
  const canAddSubject = teamPermissionService.hasPermission(user, 'subject_add');
  const canEditSubject = teamPermissionService.hasPermission(user, 'subject_edit');
  const canDeleteSubject = teamPermissionService.hasPermission(user, 'subject_delete');

  const canAddTopic = teamPermissionService.hasPermission(user, 'topic_add');
  const canEditTopic = teamPermissionService.hasPermission(user, 'topic_edit');
  const canDeleteTopic = teamPermissionService.hasPermission(user, 'topic_delete');

  const canAddSubtopic = teamPermissionService.hasPermission(user, 'subtopic_add');
  const canEditSubtopic = teamPermissionService.hasPermission(user, 'subtopic_edit');
  const canDeleteSubtopic = teamPermissionService.hasPermission(user, 'subtopic_delete');

  const loadData = () => {
    const subs = hierarchyService.getSubjects(undefined, false);
    setSubjects(subs);
    if (!selectedSubjectId && subs.length > 0) {
      setSelectedSubjectId(subs[0].id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = hierarchyService.subscribe(loadData);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selectedSubjectId) {
      setTopics([]);
      setSelectedTopicId('');
      return;
    }
    const topList = hierarchyService.getTopics(selectedSubjectId, false);
    setTopics(topList);
    if (topList.length > 0) {
      if (!topList.some((t) => t.id === selectedTopicId)) {
        setSelectedTopicId(topList[0].id);
      }
    } else {
      setSelectedTopicId('');
      setSubtopics([]);
    }
  }, [selectedSubjectId, subjects]);

  useEffect(() => {
    if (!selectedTopicId) {
      setSubtopics([]);
      return;
    }
    const subList = hierarchyService.getSubtopics(selectedTopicId, false);
    setSubtopics(subList);
  }, [selectedTopicId, topics]);

  // Subject Handlers
  const handleOpenSubjectModal = (sub?: Subject) => {
    if (sub) {
      setEditingSubject(sub);
      setSubjectForm({
        nameBn: sub.nameBn,
        nameEn: sub.nameEn,
        descriptionBn: sub.descriptionBn,
        category: sub.category,
        color: sub.color || 'bg-blue-600',
        popular: Boolean(sub.popular),
        order: sub.order || 1,
        isEnabled: sub.isEnabled !== false,
      });
    } else {
      setEditingSubject(null);
      setSubjectForm({
        nameBn: '',
        nameEn: '',
        descriptionBn: '',
        category: 'academic',
        color: 'bg-blue-600',
        popular: false,
        order: subjects.length + 1,
        isEnabled: true,
      });
    }
    setIsSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.nameBn.trim() || !user) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');

    try {
      if (editingSubject) {
        if (!canEditSubject) throw new Error('বিষয় সম্পাদনার অধিকার নেই।');
        await hierarchyService.updateSubjectAsync(editingSubject.id, subjectForm);
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          editingSubject.id,
          `বিষয় আপডেট করা হয়েছে: "${subjectForm.nameBn}"`,
          subjectForm.nameBn
        );
        setActionSuccess('বিষয় সফলভাবে আপডেট ও সংরক্ষণ হয়েছে।');
      } else {
        if (!canAddSubject) throw new Error('নতুন বিষয় যোগ করার অধিকার নেই।');
        const newSub = await hierarchyService.createSubjectAsync(subjectForm);
        setSelectedSubjectId(newSub.id);
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          newSub.id,
          `নতুন বিষয় যোগ করা হয়েছে: "${subjectForm.nameBn}"`,
          subjectForm.nameBn
        );
        setActionSuccess('নতুন বিষয় সফলভাবে যুক্ত ও সংরক্ষণ হয়েছে।');
      }
      setIsSubjectModalOpen(false);
    } catch (err: any) {
      setActionError(err?.message || 'বিষয় সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    if (!user) return;
    if (!canDeleteSubject) {
      setActionError('বিষয় মোছার অধিকার নেই।');
      return;
    }
    if (!window.confirm(`আপনি কি "${name}" বিষয়টি ট্র্যাশে স্থানান্তর করতে চান?`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const subObj = subjects.find((s) => s.id === id);
      if (subObj) {
        await trashService.moveToTrash('subject', id, name, subObj, user, 'Deleted from Hierarchy');
      }
      await hierarchyService.deleteSubjectAsync(id);
      setActionSuccess(`"${name}" বিষয় রিসাইকেল বিনে স্থানান্তর করা হয়েছে।`);
    } catch (err: any) {
      setActionError(err?.message || 'বিষয় মুছে ফেলা ব্যর্থ হয়েছে।');
    }
  };

  // Topic Handlers
  const handleOpenTopicModal = (top?: Topic) => {
    if (top) {
      setEditingTopic(top);
      setTopicForm({
        nameBn: top.nameBn,
        nameEn: top.nameEn,
        descriptionBn: top.descriptionBn || '',
        order: top.order || 1,
        isEnabled: top.isEnabled !== false,
      });
    } else {
      setEditingTopic(null);
      setTopicForm({
        nameBn: '',
        nameEn: '',
        descriptionBn: '',
        order: topics.length + 1,
        isEnabled: true,
      });
    }
    setIsTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicForm.nameBn.trim() || !selectedSubjectId || !user) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');

    try {
      if (editingTopic) {
        if (!canEditTopic) throw new Error('টপিক সম্পাদনার পারমিশন নেই।');
        await hierarchyService.updateTopicAsync(editingTopic.id, topicForm);
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          editingTopic.id,
          `টপিক আপডেট করা হয়েছে: "${topicForm.nameBn}"`,
          topicForm.nameBn
        );
        setActionSuccess('টপিক সফলভাবে আপডেট ও সংরক্ষণ হয়েছে।');
      } else {
        if (!canAddTopic) throw new Error('নতুন টপিক তৈরির পারমিশন নেই।');
        const newTop = await hierarchyService.createTopicAsync({
          ...topicForm,
          subjectId: selectedSubjectId,
        });
        setSelectedTopicId(newTop.id);
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          newTop.id,
          `নতুন টপিক যোগ করা হয়েছে: "${topicForm.nameBn}"`,
          topicForm.nameBn
        );
        setActionSuccess('নতুন টপিক সফলভাবে যুক্ত ও সংরক্ষণ হয়েছে।');
      }
      setIsTopicModalOpen(false);
    } catch (err: any) {
      setActionError(err?.message || 'টপিক সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTopic = async (id: string, name: string) => {
    if (!user) return;
    if (!canDeleteTopic) {
      setActionError('টপিক মোছার পারমিশন নেই।');
      return;
    }
    if (!window.confirm(`আপনি কি "${name}" টপিকটি ট্র্যাশে পাঠাতে চান?`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const topObj = topics.find((t) => t.id === id);
      if (topObj) {
        await trashService.moveToTrash('topic', id, name, topObj, user, 'Deleted from Topic Manager');
      }
      await hierarchyService.deleteTopicAsync(id);
      setActionSuccess(`"${name}" টপিক রিসাইকেল বিনে স্থানান্তর করা হয়েছে।`);
    } catch (err: any) {
      setActionError(err?.message || 'টপিক মুছে ফেলা ব্যর্থ হয়েছে।');
    }
  };

  // Subtopic Handlers
  const handleOpenSubtopicModal = (subtop?: Subtopic) => {
    if (subtop) {
      setEditingSubtopic(subtop);
      setSubtopicForm({
        nameBn: subtop.nameBn,
        nameEn: subtop.nameEn,
        descriptionBn: subtop.descriptionBn || '',
        order: subtop.order || 1,
        isEnabled: subtop.isEnabled !== false,
      });
    } else {
      setEditingSubtopic(null);
      setSubtopicForm({
        nameBn: '',
        nameEn: '',
        descriptionBn: '',
        order: subtopics.length + 1,
        isEnabled: true,
      });
    }
    setIsSubtopicModalOpen(true);
  };

  const handleSaveSubtopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtopicForm.nameBn.trim() || !selectedTopicId || !user) return;
    setSaving(true);
    setActionError('');
    setActionSuccess('');

    try {
      if (editingSubtopic) {
        if (!canEditSubtopic) throw new Error('সাবটপিক সম্পাদনার পারমিশন নেই।');
        await hierarchyService.updateSubtopicAsync(editingSubtopic.id, subtopicForm);
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          editingSubtopic.id,
          `সাবটপিক আপডেট করা হয়েছে: "${subtopicForm.nameBn}"`,
          subtopicForm.nameBn
        );
        setActionSuccess('সাবটপিক সফলভাবে আপডেট ও সংরক্ষণ হয়েছে।');
      } else {
        if (!canAddSubtopic) throw new Error('নতুন সাবটপিক তৈরির পারমিশন নেই।');
        await hierarchyService.createSubtopicAsync({
          ...subtopicForm,
          topicId: selectedTopicId,
        });
        adminService.logAction(
          user.id,
          user.name,
          'settings_updated',
          'settings',
          'new',
          `নতুন সাবটপিক যোগ করা হয়েছে: "${subtopicForm.nameBn}"`,
          subtopicForm.nameBn
        );
        setActionSuccess('নতুন সাবটপিক সফলভাবে যুক্ত ও সংরক্ষণ হয়েছে।');
      }
      setIsSubtopicModalOpen(false);
    } catch (err: any) {
      setActionError(err?.message || 'সাবটপিক সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubtopic = async (id: string, name: string) => {
    if (!user) return;
    if (!canDeleteSubtopic) {
      setActionError('সাবটপিক মোছার পারমিশন নেই।');
      return;
    }
    if (!window.confirm(`আপনি কি "${name}" সাবটপিকটি মুছে ফেলতে চান?`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const subObj = subtopics.find((s) => s.id === id);
      if (subObj) {
        await trashService.moveToTrash('subtopic', id, name, subObj, user, 'Deleted from Subtopic Manager');
      }
      await hierarchyService.deleteSubtopicAsync(id);
      setActionSuccess(`"${name}" সাবটপিক রিসাইকেল বিনে স্থানান্তর করা হয়েছে।`);
    } catch (err: any) {
      setActionError(err?.message || 'সাবটপিক মুছে ফেলা ব্যর্থ হয়েছে।');
    }
  };

  const activeSubjectObj = subjects.find((s) => s.id === selectedSubjectId);
  const activeTopicObj = topics.find((t) => t.id === selectedTopicId);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Controls Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
              <ListTree className="w-3.5 h-3.5 text-blue-600" />
              SYLLABUS & HIERARCHY
            </span>
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
            সিলেবাস হায়ারার্কি কন্ট্রোল সেন্টার
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
            বিষয় (Subject) ➔ টপিক (Topic) ➔ সাবটপিক (Subtopic) সম্পূর্ণ ক্রাড, রি-অর্ডারিং এবং কন্টেন্ট সংগঠন।
          </p>
        </div>

        {canAddSubject && (
          <button
            onClick={() => handleOpenSubjectModal()}
            className="w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন বিষয় যোগ করুন</span>
          </button>
        )}
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess('')} className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} className="text-rose-700 hover:text-rose-900 cursor-pointer p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3-Column Hierarchy Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* COLUMN 1: SUBJECTS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-800 dark:text-slate-200">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-bold">1</span>
              <span>বিষয়সমূহ (Subjects: {subjects.length})</span>
            </div>
            {canAddSubject && (
              <button
                onClick={() => handleOpenSubjectModal()}
                className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 p-1.5 rounded-lg cursor-pointer"
                title="নতুন বিষয় যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-[400px] sm:max-h-[500px] overflow-y-auto pr-1">
            {subjects.map((sub) => {
              const isSelected = selectedSubjectId === sub.id;
              const isEnabled = sub.isEnabled !== false;

              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 ring-1 ring-blue-500/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  } ${!isEnabled ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className={`w-3 h-3 rounded-full ${sub.color || 'bg-blue-600'} shrink-0 mt-0.5`} />
                      <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight break-words">{sub.nameBn}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {canEditSubject && (
                        <button
                          onClick={() => handleOpenSubjectModal(sub)}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
                          title="এডিট"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeleteSubject && (
                        <button
                          onClick={() => handleDeleteSubject(sub.id, sub.nameBn)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{sub.nameEn || 'Subject'}</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0 ml-2">
                      {hierarchyService.getTopics(sub.id, false).length}টি টপিক
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUMN 2: TOPICS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-800 dark:text-slate-200">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">2</span>
              <span>টপিক / অধ্যায় (Topics: {topics.length})</span>
            </div>
            {canAddTopic && (
              <button
                onClick={() => handleOpenTopicModal()}
                disabled={!selectedSubjectId}
                className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                title="নতুন টপিক যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {activeSubjectObj && (
            <div className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 rounded-lg truncate">
              বিষয়: {activeSubjectObj.nameBn}
            </div>
          )}

          <div className="space-y-2 max-h-[400px] sm:max-h-[500px] overflow-y-auto pr-1">
            {topics.map((top) => {
              const isSelected = selectedTopicId === top.id;
              const isEnabled = top.isEnabled !== false;
              const subtopCount = hierarchyService.getSubtopics(top.id, false).length;

              return (
                <div
                  key={top.id}
                  onClick={() => setSelectedTopicId(top.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 ring-1 ring-indigo-500/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  } ${!isEnabled ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight break-words flex-1">{top.nameBn}</span>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {canEditTopic && (
                        <button
                          onClick={() => handleOpenTopicModal(top)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded cursor-pointer"
                          title="এডিট"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeleteTopic && (
                        <button
                          onClick={() => handleDeleteTopic(top.id, top.nameBn)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{top.nameEn || 'Topic'}</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2">
                      {subtopCount}টি সাবটপিক
                    </span>
                  </div>
                </div>
              );
            })}

            {topics.length === 0 && (
              <div className="p-6 sm:p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                এই বিষয়ের কোনো টপিক নেই। '+' এ ক্লিক করে নতুন টপিক যোগ করুন।
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 3: SUBTOPICS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-800 dark:text-slate-200">
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white text-[10px] flex items-center justify-center font-bold">3</span>
              <span>সাবটপিকসমূহ (Subtopics: {subtopics.length})</span>
            </div>
            {canAddSubtopic && (
              <button
                onClick={() => handleOpenSubtopicModal()}
                disabled={!selectedTopicId}
                className="text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                title="নতুন সাবটপিক যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {activeTopicObj && (
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1.5 rounded-lg truncate">
              টপিক: {activeTopicObj.nameBn}
            </div>
          )}

          <div className="space-y-2 max-h-[400px] sm:max-h-[500px] overflow-y-auto pr-1">
            {subtopics.map((subtop) => {
              const isEnabled = subtop.isEnabled !== false;
              const qCount = questionBankService.getQuestions({ subtopicId: subtop.id, status: 'published' }).length;

              return (
                <div
                  key={subtop.id}
                  className={`p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 space-y-2 ${
                    !isEnabled ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight break-words flex-1">{subtop.nameBn}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {canEditSubtopic && (
                        <button
                          onClick={() => handleOpenSubtopicModal(subtop)}
                          className="p-1 text-slate-400 hover:text-amber-600 rounded cursor-pointer"
                          title="এডিট"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeleteSubtopic && (
                        <button
                          onClick={() => handleDeleteSubtopic(subtop.id, subtop.nameBn)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                      {qCount || subtop.questionsCount || 0}টি প্রশ্ন
                    </span>
                    <span className="truncate ml-2">{subtop.nameEn || 'Subtopic'}</span>
                  </div>
                </div>
              );
            })}

            {subtopics.length === 0 && (
              <div className="p-6 sm:p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                এই টপিকে কোনো সাবটপিক নেই। '+' এ ক্লিক করে সাবটপিক যোগ করুন।
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subject Modal */}
      <AdaptiveModalPortal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {editingSubject ? 'বিষয় সম্পাদনা' : 'নতুন বিষয় যোগ'}
            </h3>
            <form onSubmit={handleSaveSubject} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  বিষয়ের নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  value={subjectForm.nameBn}
                  onChange={(e) => setSubjectForm({ ...subjectForm, nameBn: e.target.value })}
                  required
                  placeholder="যেমন: উচ্চতর গণিত"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  বিষয়ের নাম (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  value={subjectForm.nameEn}
                  onChange={(e) => setSubjectForm({ ...subjectForm, nameEn: e.target.value })}
                  placeholder="Higher Mathematics"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <PremiumSelect
                  label="ক্যাটাগরি"
                  title="ক্যাটাগরি নির্বাচন করুন"
                  value={subjectForm.category}
                  onChange={(val) => setSubjectForm({ ...subjectForm, category: val as any })}
                  options={[
                    { value: 'academic', label: 'একাডেমিক (Academic)' },
                    { value: 'admission', label: 'ভর্তি পরীক্ষা (Admission)' },
                    { value: 'job', label: 'চাকরি প্রস্তুতি (Job Prep)' },
                    { value: 'skills', label: 'স্কিলস (Skills)' },
                  ]}
                  size="sm"
                  searchable={false}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubjectModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Topic Modal */}
      <AdaptiveModalPortal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {editingTopic ? 'টপিক সম্পাদনা' : 'নতুন টপিক / অধ্যায় যোগ'}
            </h3>
            <form onSubmit={handleSaveTopic} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  টপিকের নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  value={topicForm.nameBn}
                  onChange={(e) => setTopicForm({ ...topicForm, nameBn: e.target.value })}
                  required
                  placeholder="যেমন: গতিবিদ্যা"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  টপিকের নাম (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  value={topicForm.nameEn}
                  onChange={(e) => setTopicForm({ ...topicForm, nameEn: e.target.value })}
                  placeholder="Dynamics / Kinematics"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>

      {/* Subtopic Modal */}
      <AdaptiveModalPortal
        isOpen={isSubtopicModalOpen}
        onClose={() => setIsSubtopicModalOpen(false)}
        baseZIndex={70}
        bottomSheetOnMobile
        backdropClassName="bg-black/60 backdrop-blur-xs"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl space-y-4 max-h-full overflow-y-auto overscroll-contain">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {editingSubtopic ? 'সাবটপিক সম্পাদনা' : 'নতুন সাবটপিক যোগ'}
            </h3>
            <form onSubmit={handleSaveSubtopic} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  সাবটপিকের নাম (বাংলায়) *
                </label>
                <input
                  type="text"
                  value={subtopicForm.nameBn}
                  onChange={(e) => setSubtopicForm({ ...subtopicForm, nameBn: e.target.value })}
                  required
                  placeholder="যেমন: প্রাসের গতি (Projectile Motion)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  সাবটপিকের নাম (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  value={subtopicForm.nameEn}
                  onChange={(e) => setSubtopicForm({ ...subtopicForm, nameEn: e.target.value })}
                  placeholder="Projectile Motion"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubtopicModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
      </AdaptiveModalPortal>
    </div>
  );
};
