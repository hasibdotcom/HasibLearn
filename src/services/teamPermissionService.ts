import { TeamMember, TeamPermissionKey, TeamPermissionGroup, UserProfile } from '../types';
import { auth, db, isFirebaseConfigured, doc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from './firebase';
import { adminService } from './adminService';
import { authService, isAdminEmail } from './authService';
import { safeApiFetch } from './apiConfig';

export const ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
export const OWNER_EMAIL = 'hasibdotcom2025@gmail.com';

export const TEAM_PERMISSION_GROUPS: TeamPermissionGroup[] = [
  {
    id: 'question',
    titleBn: 'প্রশ্ন ব্যাংক ব্যবস্থাপনা (Question)',
    titleEn: 'Question Bank Management',
    descriptionBn: 'প্রশ্ন তৈরি, সম্পাদনা, মুছে ফেলা, উত্তর ও ব্যাখ্যা নিয়ন্ত্রণ এবং প্রকাশনা অধিকার।',
    iconName: 'HelpCircle',
    permissions: [
      { key: 'question_view', labelBn: 'প্রশ্ন দেখা (View)', labelEn: 'View Questions', descriptionBn: 'প্রশ্ন ব্যাংকের সব প্রশ্ন তালিকা দেখতে পারবেন।' },
      { key: 'question_add', labelBn: 'প্রশ্ন যুক্ত করা (Add)', labelEn: 'Add Question', descriptionBn: 'নতুন প্রশ্ন যোগ করতে পারবেন (Publish অনুমতি না থাকলে ড্রাফট হিসেবে জমা হবে)।' },
      { key: 'question_edit', labelBn: 'প্রশ্ন সম্পাদনা (Edit)', labelEn: 'Edit Question', descriptionBn: 'বিদ্যমান প্রশ্নের বিষয়বস্তু সম্পাদনা করতে পারবেন।' },
      { key: 'question_delete', labelBn: 'প্রশ্ন মোছা (Delete to Trash)', labelEn: 'Delete Question', descriptionBn: 'প্রশ্ন ট্র্যাশে স্থানান্তর করতে পারবেন।' },
      { key: 'answer_edit', labelBn: 'সঠিক উত্তর সম্পাদনা (Answer Edit)', labelEn: 'Edit Answer Option', descriptionBn: 'প্রশ্নের সঠিক অপশন পরিবর্তন করতে পারবেন।' },
      { key: 'explanation_add', labelBn: 'ব্যাখ্যা যুক্ত করা (Explanation Add)', labelEn: 'Add Explanation', descriptionBn: 'প্রশ্নের বিস্তারিত ব্যাখ্যা ও KaTeX যুক্ত করতে পারবেন।' },
      { key: 'explanation_edit', labelBn: 'ব্যাখ্যা সম্পাদনা (Explanation Edit)', labelEn: 'Edit Explanation', descriptionBn: 'বিদ্যমান ব্যাখ্যা পরিমার্জন করতে পারবেন।' },
      { key: 'question_publish', labelBn: 'সরাসরি প্রকাশ (Publish)', labelEn: 'Publish Question Directly', descriptionBn: 'প্রশ্ন সরাসরি শিক্ষার্থীদের জন্য লাইভ প্রকাশ করতে পারবেন।' },
      { key: 'question_unpublish', labelBn: 'অপ্রকাশিত করা (Unpublish)', labelEn: 'Unpublish Question', descriptionBn: 'প্রকাশিত প্রশ্ন ড্রাফটে ফিরিয়ে নিতে পারবেন।' },
      { key: 'question_review', labelBn: 'প্রশ্ন রিভিউ ও অনুমোদন (Review Queue)', labelEn: 'Review & Approve Questions', descriptionBn: 'অন্যান্য সদস্যদের পেন্ডিং প্রশ্ন রিভিউ ও অনুমোদন করতে পারবেন।' },
    ],
  },
  {
    id: 'video',
    titleBn: 'ভিডিও ও ক্লাস ব্যবস্থাপনা (Video & Class)',
    titleEn: 'Video & Class Management',
    descriptionBn: 'ভিডিও লেকচার, লাইভ ক্লাস লিংক এবং রেকর্ডিং কন্ট্রোল।',
    iconName: 'PlayCircle',
    permissions: [
      { key: 'video_view', labelBn: 'ভিডিও দেখা (View)', labelEn: 'View Videos', descriptionBn: 'সকল ভিডিও লেকচার ও ক্লাসের তথ্য দেখতে পারবেন।' },
      { key: 'video_add', labelBn: 'ভিডিও যুক্ত করা (Add)', labelEn: 'Add Video', descriptionBn: 'নতুন ভিডিও ক্লাস যোগ করতে পারবেন।' },
      { key: 'video_edit', labelBn: 'ভিডিও সম্পাদনা (Edit)', labelEn: 'Edit Video', descriptionBn: 'ভিডিও টাইটেল, লিংক বা বিস্তারিত পরিবর্তন করতে পারবেন।' },
      { key: 'video_delete', labelBn: 'ভিডিও মোছা (Delete)', labelEn: 'Delete Video', descriptionBn: 'ভিডিও ট্র্যাশে পাঠাতে পারবেন।' },
      { key: 'video_publish', labelBn: 'ভিডিও প্রকাশ (Publish)', labelEn: 'Publish Video', descriptionBn: 'ভিডিও সরাসরি লাইভ করতে পারবেন।' },
      { key: 'video_unpublish', labelBn: 'ভিডিও অপ্রকাশিত করা (Unpublish)', labelEn: 'Unpublish Video', descriptionBn: 'ভিডিও শিক্ষার্থীদের থেকে লুকিয়ে রাখতে পারবেন।' },
    ],
  },
  {
    id: 'note',
    titleBn: 'নোট ও শিট ব্যবস্থাপনা (Notes & PDF)',
    titleEn: 'Notes & PDF Management',
    descriptionBn: 'পিডিএফ লেকচার শিট, হ্যান্ডনোট ও সারাংশ প্রকাশনা।',
    iconName: 'FileText',
    permissions: [
      { key: 'note_add', labelBn: 'নোট যুক্ত করা (Add)', labelEn: 'Add Note', descriptionBn: 'নতুন স্টাডি নোট বা পিডিএফ আপলোড করতে পারবেন।' },
      { key: 'note_edit', labelBn: 'নোট সম্পাদনা (Edit)', labelEn: 'Edit Note', descriptionBn: 'নোটের বিবরণ ও ফাইল লিংক আপডেট করতে পারবেন।' },
      { key: 'note_delete', labelBn: 'নোট মোছা (Delete)', labelEn: 'Delete Note', descriptionBn: 'নোট ট্র্যাশে স্থানান্তর করতে পারবেন।' },
      { key: 'note_publish', labelBn: 'নোট প্রকাশ (Publish)', labelEn: 'Publish Note', descriptionBn: 'নোট সরাসরি শিক্ষার্থীদের ডাউনলোডের জন্য উন্মুক্ত করতে পারবেন।' },
    ],
  },
  {
    id: 'subject',
    titleBn: 'বিষয় ব্যবস্থাপনা (Subject)',
    titleEn: 'Subject Management',
    descriptionBn: 'পাঠ্যক্রমের মূল বিষয়সমূহ পরিচালনা।',
    iconName: 'BookOpen',
    permissions: [
      { key: 'subject_add', labelBn: 'বিষয় তৈরি (Add)', labelEn: 'Add Subject', descriptionBn: 'নতুন বিষয় তৈরি করতে পারবেন।' },
      { key: 'subject_edit', labelBn: 'বিষয় সম্পাদনা (Edit)', labelEn: 'Edit Subject', descriptionBn: 'বিষয়ের নাম, বিবরণ ও ক্যাটাগরি আপডেট করতে পারবেন।' },
      { key: 'subject_delete', labelBn: 'বিষয় মোছা (Delete)', labelEn: 'Delete Subject', descriptionBn: 'বিষয় ট্র্যাশে পাঠাতে পারবেন।' },
    ],
  },
  {
    id: 'topic',
    titleBn: 'টপিক ব্যবস্থাপনা (Topic)',
    titleEn: 'Topic Management',
    descriptionBn: 'অধ্যায় বা বিষয়ের অন্তর্গত মূল টপিক পরিচালনা।',
    iconName: 'Layers',
    permissions: [
      { key: 'topic_add', labelBn: 'টপিক তৈরি (Add)', labelEn: 'Add Topic', descriptionBn: 'নতুন টপিক যোগ করতে পারবেন।' },
      { key: 'topic_edit', labelBn: 'টপিক সম্পাদনা (Edit)', labelEn: 'Edit Topic', descriptionBn: 'টপিকের নাম ও ক্রম পরিবর্তন করতে পারবেন।' },
      { key: 'topic_delete', labelBn: 'টপিক মোছা (Delete)', labelEn: 'Delete Topic', descriptionBn: 'টপিক ট্র্যাশে পাঠাতে পারবেন।' },
    ],
  },
  {
    id: 'subtopic',
    titleBn: 'সাবটপিক ব্যবস্থাপনা (Subtopic)',
    titleEn: 'Subtopic Management',
    descriptionBn: 'টপিকের অন্তর্গত মাইক্রো সাবটপিক পরিচালনা।',
    iconName: 'ListTree',
    permissions: [
      { key: 'subtopic_add', labelBn: 'সাবটপিক তৈরি (Add)', labelEn: 'Add Subtopic', descriptionBn: 'নতুন সাবটপিক যোগ করতে পারবেন।' },
      { key: 'subtopic_edit', labelBn: 'সাবটপিক সম্পাদনা (Edit)', labelEn: 'Edit Subtopic', descriptionBn: 'সাবটপিক সম্পাদনা করতে পারবেন।' },
      { key: 'subtopic_delete', labelBn: 'সাবটপিক মোছা (Delete)', labelEn: 'Delete Subtopic', descriptionBn: 'সাবটপিক ট্র্যাশে পাঠাতে পারবেন।' },
    ],
  },
  {
    id: 'syllabus',
    titleBn: 'সিলেবাস ও প্রোগ্রাম ব্যবস্থাপনা (Syllabus)',
    titleEn: 'Syllabus & Hierarchy Management',
    descriptionBn: 'এডুকেশন লেভেল, প্রোগ্রাম ও গ্রুপ কাঠামো পরিচালনা।',
    iconName: 'GraduationCap',
    permissions: [
      { key: 'syllabus_add', labelBn: 'সিলেবাস লেভেল তৈরি (Add)', labelEn: 'Add Syllabus Level', descriptionBn: 'নতুন শিক্ষাস্তর বা প্রোগ্রাম যুক্ত করতে পারবেন।' },
      { key: 'syllabus_edit', labelBn: 'সিলেবাস সম্পাদনা (Edit)', labelEn: 'Edit Syllabus Level', descriptionBn: 'প্রোগ্রাম বা শিক্ষাস্তর সম্পাদনা করতে পারবেন।' },
      { key: 'syllabus_delete', labelBn: 'সিলেবাস মোছা (Delete)', labelEn: 'Delete Syllabus Level', descriptionBn: 'সিলেবাস কাঠামো অপসারণ করতে পারবেন।' },
    ],
  },
  {
    id: 'exam',
    titleBn: 'পরীক্ষা ব্যবস্থাপনা (Exam & Model Test)',
    titleEn: 'Exam Management',
    descriptionBn: 'মডেল টেস্ট, কুইজ ও পরীক্ষার প্রশ্ন সেট তৈরি এবং ফলাফল নিরীক্ষণ।',
    iconName: 'Award',
    permissions: [
      { key: 'exam_create', labelBn: 'পরীক্ষা তৈরি (Create)', labelEn: 'Create Exam', descriptionBn: 'নতুন মডেল টেস্ট বা কুইজ তৈরি করতে পারবেন।' },
      { key: 'exam_edit', labelBn: 'পরীক্ষা সম্পাদনা (Edit)', labelEn: 'Edit Exam', descriptionBn: 'পরীক্ষার প্রশ্ন, সময় ও নিয়ম সম্পাদনা করতে পারবেন।' },
      { key: 'exam_delete', labelBn: 'পরীক্ষা মোছা (Delete)', labelEn: 'Delete Exam', descriptionBn: 'পরীক্ষা ট্র্যাশে পাঠাতে পারবেন।' },
      { key: 'exam_publish', labelBn: 'পরীক্ষা প্রকাশ (Publish)', labelEn: 'Publish Exam', descriptionBn: 'পরীক্ষা শিক্ষার্থীদের জন্য উন্মুক্ত করতে পারবেন।' },
      { key: 'exam_unpublish', labelBn: 'পরীক্ষা স্থগিত (Unpublish)', labelEn: 'Unpublish Exam', descriptionBn: 'পরীক্ষা সাময়িক স্থগিত করতে পারবেন।' },
      { key: 'exam_results_view', labelBn: 'ফলাফল বিশ্লেষণ (View Results)', labelEn: 'View Submissions & Leaderboard', descriptionBn: 'শিক্ষার্থীদের প্রাপ্ত নম্বর ও র‍্যাংকিং বিশ্লেষণ দেখতে পারবেন।' },
    ],
  },
  {
    id: 'report',
    titleBn: 'অভিযোগ ও রিপোর্ট ব্যবস্থাপনা (Report Center)',
    titleEn: 'Content Reports Management',
    descriptionBn: 'ভুল প্রশ্ন বা কন্টেন্ট সংক্রান্ত রিপোর্ট পর্যালোচনা ও সমাধান।',
    iconName: 'AlertTriangle',
    permissions: [
      { key: 'report_view', labelBn: 'রিপোর্ট দেখা (View)', labelEn: 'View Reports', descriptionBn: 'শিক্ষার্থীদের জমা দেওয়া সব রিপোর্ট দেখতে পারবেন।' },
      { key: 'report_review', labelBn: 'রিপোর্ট নিরীক্ষণ (Review)', labelEn: 'Review Report', descriptionBn: 'রিপোর্টের স্ট্যাটাস আন্ডার-রিভিউ করতে পারবেন।' },
      { key: 'report_resolve', labelBn: 'রিপোর্ট সমাধান (Resolve)', labelEn: 'Resolve / Reject Report', descriptionBn: 'রিপোর্ট সমাধান বা প্রত্যাখ্যান করে নোট প্রদান করতে পারবেন।' },
    ],
  },
];

const STORAGE_KEY = 'hasiblearn_team_members_v1';

class TeamPermissionService {
  private members: TeamMember[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadInitial();
  }

  private loadInitial() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.members = Array.isArray(parsed) ? parsed.filter((m: any) => m?.id !== 'tm_sample_1') : [];
      } else {
        this.members = [];
        this.persist();
      }
    } catch {
      this.members = [];
    }

    // Sync from backend RBAC + Firestore if live
    this.syncFromBackend().catch(() => {});
    if (isFirebaseConfigured && db) {
      this.syncFromFirestore();
    }
  }

  public async syncFromBackend() {
    try {
      const currentUser = authService.getCurrentUserSync();
      if (!currentUser) return;
      const { ok, data } = await safeApiFetch('/api/admin/rbac/members');
      if (ok && data?.success && Array.isArray(data.members)) {
        this.members = data.members;
        this.persist();
      }
    } catch {}
  }

  private async syncFromFirestore() {
    if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
    try {
      const currentUser = authService.getCurrentUserSync();
      if (!currentUser) return;
      const isAdm = currentUser.role === 'admin' || authService.isSuperAdmin(currentUser.uid, currentUser.email);
      const colRef = collection(db, 'teamMembers');

      // Rule compliance: Admin can read all; team members read their own entry
      const snap = isAdm
        ? await getDocs(colRef)
        : await getDocs(query(colRef, where('userId', '==', currentUser.uid)));

      if (!snap.empty) {
        const firestoreList: TeamMember[] = [];
        snap.forEach((docSnap) => {
          firestoreList.push({ id: docSnap.id, ...docSnap.data() } as TeamMember);
        });
        if (firestoreList.length > 0) {
          if (isAdm) {
            this.members = firestoreList;
          } else {
            const others = this.members.filter((m) => m.userId !== currentUser.uid);
            this.members = [...others, ...firestoreList];
          }
          this.persist();
          this.notify();
        }
      }
    } catch (e: any) {
      const code = e?.code || '';
      const msg = String(e?.message || '');
      if (code === 'permission-denied' || code === 'resource-exhausted' || msg.includes('Missing or insufficient permissions')) {
        return;
      }
      console.warn('Firestore teamMembers sync note:', e);
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.members));
    } catch {}
    this.notify();
  }

  public isOwner(userOrEmail?: UserProfile | string | null): boolean {
    if (!userOrEmail) return false;
    if (typeof userOrEmail === 'string') {
      const clean = userOrEmail.trim().toLowerCase();
      return clean === OWNER_EMAIL.toLowerCase() || userOrEmail === ADMIN_UID;
    }
    const email = (userOrEmail.email || '').trim().toLowerCase();
    const uid = userOrEmail.uid || userOrEmail.id;
    return uid === ADMIN_UID || email === OWNER_EMAIL.toLowerCase();
  }

  public hasPermission(user: UserProfile | null | undefined, permission: TeamPermissionKey): boolean {
    if (!user) return false;
    if (this.isOwner(user) || isAdminEmail(user.email)) return true;

    const email = (user.email || '').trim().toLowerCase();
    const uid = user.uid || user.id;

    const member = this.members.find(
      (m) => (m.userId === uid || m.email.toLowerCase() === email) && m.status === 'active'
    );

    if (!member) return false;
    return member.permissions.includes(permission);
  }

  public getTeamMembers(): TeamMember[] {
    return [...this.members].sort(
      (a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
    );
  }

  public getTeamMemberByEmail(email: string): TeamMember | undefined {
    const clean = (email || '').trim().toLowerCase();
    return this.members.find((m) => m.email.toLowerCase() === clean);
  }

  public getTeamMemberById(id: string): TeamMember | undefined {
    return this.members.find((m) => m.id === id || m.userId === id);
  }

  /**
   * Search registered user in Firestore or local database by Email
   */
  public async findRegisteredUserByEmail(
    email: string
  ): Promise<{ user: Partial<UserProfile> | null; message?: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { user: null, message: 'সঠিক ইমেইল এড্রেস প্রদান করুন।' };
    }

    if (cleanEmail === OWNER_EMAIL.toLowerCase()) {
      return {
        user: null,
        message: 'Owner Account ইতিমধ্যে সর্বোচ্চ অ্যাডমিন ক্ষমতার অধিকারী। এটি টিম মেম্বার হিসেবে যুক্ত করার প্রয়োজন নেই।',
      };
    }

    // Check if already in Team Members
    const existing = this.getTeamMemberByEmail(cleanEmail);
    if (existing) {
      return {
        user: {
          id: existing.userId,
          name: existing.name,
          email: existing.email,
          avatarUrl: existing.avatarUrl,
          phone: existing.phoneNumber,
        },
        message: 'এই ইউজার ইতিমধ্যে টিম মেম্বার তালিকায় অন্তর্ভুক্ত রয়েছে। আপনি এর পারমিশন সম্পাদনা করতে পারেন।',
      };
    }

    // 1. Try Firestore users collection
    if (isFirebaseConfigured && db) {
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', cleanEmail));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docData = snap.docs[0].data() as UserProfile;
          return {
            user: {
              id: snap.docs[0].id,
              uid: snap.docs[0].id,
              name: docData.name || 'শিক্ষার্থী',
              email: docData.email,
              avatarUrl: docData.avatarUrl || docData.photoURL || '',
              phone: docData.phone || docData.phoneNumber || '',
              classLevel: docData.classLevel,
              role: docData.role,
            },
          };
        }
      } catch (e) {
        console.warn('Firestore user search fallback:', e);
      }
    }

    // 2. Look up from synced backend users in adminService (no hardcoded sampleStudentsList)
    const syncedUsers = await adminService.syncUsersFromBackend().catch(() => adminService.getAllStudents());
    const foundInSynced = syncedUsers.find(
      (s) => (s.email || '').toLowerCase() === cleanEmail
    );
    if (foundInSynced) {
      return {
        user: {
          id: foundInSynced.uid || foundInSynced.id,
          uid: foundInSynced.uid || foundInSynced.id,
          name: foundInSynced.name,
          email: foundInSynced.email,
          avatarUrl: foundInSynced.avatarUrl,
          phone: foundInSynced.phone,
          classLevel: foundInSynced.classLevel,
          role: foundInSynced.role,
        },
      };
    }

    // 3. User not found
    return {
      user: null,
      message: 'এই Email-এর কোনো নিবন্ধিত একাউন্ট পাওয়া যায়নি। মেম্বার যুক্ত করার আগে ব্যবহারকারীকে অ্যাপে একাউন্ট তৈরি করতে হবে।',
    };
  }

  /**
   * Add new Team Member with Granular Permissions (Owner Only)
   */
  public async addTeamMember(
    candidate: Partial<UserProfile>,
    permissions: TeamPermissionKey[],
    ownerUser: UserProfile
  ): Promise<TeamMember> {
    if (!this.isOwner(ownerUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: শুধুমাত্র Owner টিম মেম্বার যুক্ত করতে পারবেন।');
    }

    const email = (candidate.email || '').trim().toLowerCase();
    if (!email) throw new Error('সঠিক ইমেইল এড্রেস আবশ্যক।');

    const newMember: TeamMember = {
      id: candidate.id || `tm_${Date.now()}`,
      userId: candidate.id || `usr_${Date.now()}`,
      email,
      name: candidate.name || 'টিম মেম্বার',
      avatarUrl: candidate.avatarUrl || candidate.photoURL || '',
      phoneNumber: candidate.phone || candidate.phoneNumber || '',
      status: 'active',
      permissions,
      addedAt: new Date().toISOString(),
      addedBy: ownerUser.email || OWNER_EMAIL,
      lastActivityAt: new Date().toISOString(),
      lastAction: 'Team access granted by Owner',
      isVerified: true,
    };

    // Remove existing if any
    this.members = this.members.filter((m) => m.email.toLowerCase() !== email);
    this.members.unshift(newMember);
    this.persist();

    // Sync to Firestore if live
    if (isFirebaseConfigured && db) {
      try {
        await setDoc(doc(db, 'teamMembers', newMember.id), newMember);
      } catch (e) {
        console.warn('Firestore teamMember write note:', e);
      }
    }

    // Log in Admin Audit
    adminService.logAction(
      ownerUser.id,
      ownerUser.name,
      'settings_updated',
      'user',
      newMember.id,
      `নতুন টিম মেম্বার যুক্ত করা হয়েছে: ${newMember.name} (${newMember.email}) | মোট পারমিশন: ${permissions.length}টি`,
      newMember.name
    );

    return newMember;
  }

  /**
   * Update Permissions for a Team Member (Owner Only)
   */
  public async updateMemberPermissions(
    memberId: string,
    permissions: TeamPermissionKey[],
    ownerUser: UserProfile
  ): Promise<TeamMember> {
    if (!this.isOwner(ownerUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: শুধুমাত্র Owner পারমিশন পরিবর্তন করতে পারবেন।');
    }

    const idx = this.members.findIndex((m) => m.id === memberId || m.userId === memberId);
    if (idx === -1) throw new Error('টিম মেম্বার পাওয়া যায়নি।');

    this.members[idx].permissions = permissions;
    this.members[idx].lastActivityAt = new Date().toISOString();
    this.members[idx].lastAction = `Permissions updated (${permissions.length} active)`;
    this.persist();

    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, 'teamMembers', this.members[idx].id), {
          permissions,
          lastActivityAt: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('Firestore updateMemberPermissions note:', e);
      }
    }

    adminService.logAction(
      ownerUser.id,
      ownerUser.name,
      'settings_updated',
      'user',
      memberId,
      `টিম মেম্বার পারমিশন আপডেট করা হয়েছে: ${this.members[idx].name} | নতুন পারমিশন সংখ্যা: ${permissions.length}টি`,
      this.members[idx].name
    );

    return this.members[idx];
  }

  /**
   * Toggle Active / Disabled Status (Owner Only)
   */
  public async toggleMemberStatus(memberId: string, ownerUser: UserProfile): Promise<TeamMember> {
    if (!this.isOwner(ownerUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: শুধুমাত্র Owner মেম্বার স্ট্যাটাস পরিবর্তন করতে পারবেন।');
    }

    const idx = this.members.findIndex((m) => m.id === memberId || m.userId === memberId);
    if (idx === -1) throw new Error('টিম মেম্বার পাওয়া যায়নি।');

    const nextStatus = this.members[idx].status === 'active' ? 'disabled' : 'active';
    this.members[idx].status = nextStatus;
    this.members[idx].lastActivityAt = new Date().toISOString();
    this.members[idx].lastAction = `Status changed to ${nextStatus}`;
    this.persist();

    if (isFirebaseConfigured && db) {
      try {
        await updateDoc(doc(db, 'teamMembers', this.members[idx].id), {
          status: nextStatus,
          lastActivityAt: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('Firestore toggle status note:', e);
      }
    }

    adminService.logAction(
      ownerUser.id,
      ownerUser.name,
      'settings_updated',
      'user',
      memberId,
      `টিম মেম্বার অ্যাক্সেস ${nextStatus === 'active' ? 'সক্রিয় (Enabled)' : 'স্থগিত (Disabled)'} করা হয়েছে: ${this.members[idx].name}`,
      this.members[idx].name
    );

    return this.members[idx];
  }

  /**
   * Remove Team Member Access (Reverts user account to normal student, does NOT delete user account)
   */
  public async removeTeamMember(memberId: string, ownerUser: UserProfile): Promise<boolean> {
    if (!this.isOwner(ownerUser)) {
      throw new Error('অননুমোদিত অ্যাকশন: শুধুমাত্র Owner টিম অ্যাক্সেস বাতিল করতে পারবেন।');
    }

    const member = this.members.find((m) => m.id === memberId || m.userId === memberId);
    if (!member) return false;

    this.members = this.members.filter((m) => m.id !== memberId && m.userId !== memberId);
    this.persist();

    if (isFirebaseConfigured && db) {
      try {
        await deleteDoc(doc(db, 'teamMembers', member.id));
      } catch (e) {
        console.warn('Firestore remove team member note:', e);
      }
    }

    adminService.logAction(
      ownerUser.id,
      ownerUser.name,
      'settings_updated',
      'user',
      memberId,
      `টিম অ্যাক্সেস সম্পূর্ণ প্রত্যাহার করা হয়েছে: ${member.name} (${member.email}) (ইউজার একাউন্ট সংরক্ষিত আছে)`,
      member.name
    );

    return true;
  }

  /**
   * Record team member activity on content change
   */
  public recordActivity(user: UserProfile | null | undefined, actionDescription: string) {
    if (!user) return;
    const email = (user.email || '').trim().toLowerCase();
    const member = this.members.find((m) => m.email.toLowerCase() === email);
    if (member) {
      member.lastActivityAt = new Date().toISOString();
      member.lastAction = actionDescription;
      this.persist();
    }
  }

  public isTeamMember(emailOrUserId?: string): boolean {
    if (!emailOrUserId) return false;
    const clean = emailOrUserId.trim().toLowerCase();
    if (clean === OWNER_EMAIL.toLowerCase()) return true;
    return this.members.some(
      (m) =>
        (m.email && m.email.toLowerCase() === clean) ||
        m.userId === emailOrUserId ||
        m.id === emailOrUserId
    );
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const teamPermissionService = new TeamPermissionService();
