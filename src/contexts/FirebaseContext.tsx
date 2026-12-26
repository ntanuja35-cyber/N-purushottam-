import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { formatLocalDate, getCurrentDateISO } from '../services/timeService';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  deriveStudyId,
  googleProvider,
  handleFirestoreError,
  logFirestoreListenerError,
  OperationType,
} from '../lib/firebase';

export interface PublicStudyProfile {
  uid: string;
  studyId: string;
  displayName: string;
  photoUrl?: string;
  classLevel?: string;
  subjects?: string[];
  interests?: string[];
  bio?: string;
  points: number;
  quizzesPlayed: number;
  friendsMatchesPlayed: number;
  studyMinutes: number;
  coursesCompleted: number;
  resourcesShared?: number;
  doubtsSolved?: number;
  xp?: number;
  level?: number;
  streakDays?: number;
  lastDailyClaimDate?: string;
  badges?: string[];
  weakTopics?: string[];
  lastExamSubject?: string;
  lastExamPercent?: number;
}

export interface JoinedGroupRef {
  uid: string;
  groupId: string;
  groupName: string;
  role: 'admin' | 'member';
  joinedAtMs: number;
}

export interface StudyGroupRecord {
  id: string;
  name: string;
  description: string;
  subject: string;
  photoUrl?: string;
  visibility: 'public' | 'private';
  ownerUid: string;
  ownerName: string;
  inviteCode: string;
  memberCount: number;
  updatedAtMs: number;
}

export interface GroupMemberRecord {
  uid: string;
  groupId: string;
  displayName: string;
  photoUrl?: string;
  studyId: string;
  role: 'admin' | 'member';
  joinedAtMs: number;
}

export type CollabNotificationType =
  | 'message'
  | 'group_invite'
  | 'project_update'
  | 'comment'
  | 'study_reminder'
  | 'forum_answer';

export interface UserNotificationRecord {
  id: string;
  uid: string;
  type: CollabNotificationType;
  title: string;
  body: string;
  fromUid: string;
  fromName: string;
  targetId?: string;
  inviteCode?: string;
  linkTab?: string;
  read: boolean;
  createdAtMs: number;
}

export interface BlockedUserRecord {
  uid: string;
  blockedUid: string;
  blockedName: string;
  reason?: string;
}

export interface UploadedCollabFile {
  fileId: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StudyAlarmItem {
  id: string;
  title: string;
  subject: string;
  timeHHMM: string;
  days: string[];
  enabled: boolean;
  alarmType: 'alarm' | 'reminder' | 'focus';
  soundEnabled: boolean;
}

export interface HomeworkTrackerItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  notes?: string;
}

export interface DailyTimetableSlot {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subject: string;
  topic: string;
  alarmEnabled: boolean;
  completedToday: boolean;
}

export interface EarnedCertificate {
  id: string;
  courseTitle: string;
  tierId: string;
  recipientName: string;
  studyId: string;
  scorePercent: number;
  issuedAtLabel: string;
}

export type BharatChatMode =
  | 'tutor'
  | 'snap-solve'
  | 'notes'
  | 'quiz'
  | 'coding'
  | 'translate'
  | 'essay'
  | 'grammar'
  | 'math'
  | 'science'
  | 'flashcards'
  | 'planner'
  | 'mindmap'
  | 'pdf'
  | 'doubt'
  | 'revision'
  | 'career'
  | 'interview'
  | 'dictionary';

export interface ExamResultRecord {
  id: string;
  examTitle: string;
  subject: string;
  tierId: string;
  mode: 'mock' | 'practice' | 'chapter' | 'timed' | 'revision';
  score: number;
  total: number;
  scorePercent: number;
  durationSec: number;
  weakTopics: string[];
  createdAtMs: number;
}

export interface DiaryEntryRecord {
  id: string;
  title: string;
  mood: 'focused' | 'happy' | 'tired' | 'motivated' | 'stressed';
  content: string;
  dateISO: string;
  updatedAtMs: number;
}

export interface PageBookmarkRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  pageNumber: number;
  chapterTitle: string;
  note?: string;
  createdAtMs: number;
}

export interface PortfolioItemRecord {
  id: string;
  title: string;
  category: 'project' | 'certificate' | 'award' | 'research' | 'coding';
  description: string;
  projectUrl?: string;
  completedDate: string;
  updatedAtMs: number;
}

export interface InnovationPostRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorStudyId: string;
  category: 'invention' | 'achievement' | 'challenge' | 'community';
  title: string;
  summary: string;
  subject: string;
  upvotesCount: number;
  createdAtMs: number;
}

export interface ClassAnnouncement {
  id: string;
  title: string;
  body: string;
  dateLabel: string;
}

export interface ClassAssignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  maxMarks: number;
}

export interface SchoolClassRecord {
  id: string;
  teacherUid: string;
  teacherName: string;
  className: string;
  subject: string;
  joinCode: string;
  announcements: ClassAnnouncement[];
  assignments: ClassAssignment[];
  updatedAtMs: number;
}

export interface BharatChatMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: BharatChatMode;
  hasImage?: boolean;
  imagePreviewDataUrl?: string;
  createdAtMs: number;
}

export interface BharatChatRecord {
  id: string;
  title: string;
  mode: BharatChatMode;
  language: string;
  messages: BharatChatMessageRecord[];
  updatedAtMs: number;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authError: string | null;
  localStudyId: string;
  activeStudyId: string;
  activeDisplayName: string;
  publicProfile: PublicStudyProfile | null;
  leaderboard: PublicStudyProfile[];
  alarms: StudyAlarmItem[];
  homework: HomeworkTrackerItem[];
  timetable: DailyTimetableSlot[];
  certificates: EarnedCertificate[];
  bharatChats: BharatChatRecord[];
  joinedGroups: JoinedGroupRef[];
  publicGroups: StudyGroupRecord[];
  myGroups: StudyGroupRecord[];
  notifications: UserNotificationRecord[];
  unreadNotificationsCount: number;
  bookmarkedResourceIds: string[];
  blockedUsers: BlockedUserRecord[];
  examResults: ExamResultRecord[];
  diaryEntries: DiaryEntryRecord[];
  pageBookmarks: PageBookmarkRecord[];
  portfolioItems: PortfolioItemRecord[];
  innovationPosts: InnovationPostRecord[];
  schoolClasses: SchoolClassRecord[];
  activeXp: number;
  activeLevel: number;
  activeStreakDays: number;
  activeBadges: string[];
  lastDailyClaimDate: string;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  updateStudentProfile: (patch: {
    displayName?: string;
    photoUrl?: string;
    classLevel?: string;
    subjects?: string[];
    interests?: string[];
    bio?: string;
  }) => Promise<void>;
  awardPoints: (
    deltaPoints: number,
    statsDelta?: Partial<
      Pick<
        PublicStudyProfile,
        | 'quizzesPlayed'
        | 'friendsMatchesPlayed'
        | 'studyMinutes'
        | 'coursesCompleted'
        | 'resourcesShared'
        | 'doubtsSolved'
      >
    >
  ) => Promise<void>;
  addAlarm: (item: Omit<StudyAlarmItem, 'id'>) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  deleteAlarm: (id: string) => Promise<void>;
  addHomework: (item: Omit<HomeworkTrackerItem, 'id'>) => Promise<void>;
  toggleHomework: (id: string) => Promise<void>;
  deleteHomework: (id: string) => Promise<void>;
  addTimetableSlot: (item: Omit<DailyTimetableSlot, 'id'>) => Promise<void>;
  toggleTimetableSlot: (id: string, field: 'alarmEnabled' | 'completedToday') => Promise<void>;
  deleteTimetableSlot: (id: string) => Promise<void>;
  issueCertificate: (payload: {
    courseTitle: string;
    tierId: string;
    scorePercent: number;
  }) => Promise<void>;
  saveBharatChat: (chat: BharatChatRecord) => Promise<void>;
  renameBharatChat: (chatId: string, title: string) => Promise<void>;
  deleteBharatChat: (chatId: string) => Promise<void>;
  createStudyGroup: (payload: {
    name: string;
    description: string;
    subject: string;
    visibility: 'public' | 'private';
    photoUrl?: string;
  }) => Promise<string>;
  joinStudyGroup: (groupId: string, inviteCode?: string) => Promise<void>;
  leaveStudyGroup: (groupId: string) => Promise<void>;
  updateStudyGroup: (
    groupId: string,
    patch: {
      name?: string;
      description?: string;
      subject?: string;
      visibility?: 'public' | 'private';
      photoUrl?: string;
    }
  ) => Promise<void>;
  regenerateGroupInvite: (groupId: string, groupName: string) => Promise<string>;
  updateGroupMemberRole: (
    groupId: string,
    memberUid: string,
    role: 'admin' | 'member'
  ) => Promise<void>;
  removeGroupMember: (groupId: string, memberUid: string) => Promise<void>;
  sendNotification: (payload: {
    toUid: string;
    type: CollabNotificationType;
    title: string;
    body: string;
    targetId?: string;
    inviteCode?: string;
    linkTab?: string;
  }) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toggleBookmark: (resourceId: string) => Promise<void>;
  blockUser: (targetUid: string, targetName: string, reason?: string) => Promise<void>;
  unblockUser: (targetUid: string) => Promise<void>;
  submitSafetyReport: (payload: {
    targetType: 'user' | 'group' | 'message' | 'resource' | 'question' | 'answer';
    targetId: string;
    targetUid?: string;
    reason: string;
    details?: string;
  }) => Promise<void>;
  uploadCollabFile: (file: File) => Promise<UploadedCollabFile>;
  localPoints: number;
  saveExamResult: (payload: Omit<ExamResultRecord, 'id' | 'createdAtMs'>) => Promise<void>;
  addDiaryEntry: (payload: Omit<DiaryEntryRecord, 'id' | 'updatedAtMs'>) => Promise<void>;
  deleteDiaryEntry: (id: string) => Promise<void>;
  togglePageBookmark: (payload: {
    bookId: string;
    bookTitle: string;
    pageNumber: number;
    chapterTitle: string;
    note?: string;
  }) => Promise<boolean>;
  addPortfolioItem: (payload: Omit<PortfolioItemRecord, 'id' | 'updatedAtMs'>) => Promise<void>;
  deletePortfolioItem: (id: string) => Promise<void>;
  claimDailyStreak: () => Promise<{ claimed: boolean; streakDays: number; bonusXp: number }>;
  createInnovationPost: (payload: {
    category: InnovationPostRecord['category'];
    title: string;
    summary: string;
    subject: string;
  }) => Promise<void>;
  toggleUpvoteInnovationPost: (postId: string) => Promise<void>;
  createSchoolClass: (payload: { className: string; subject: string }) => Promise<string>;
  addClassAnnouncement: (classId: string, title: string, body: string) => Promise<void>;
  addClassAssignment: (
    classId: string,
    payload: { title: string; subject: string; dueDate: string; maxMarks: number }
  ) => Promise<void>;
  lookupProfileByStudyId: (studyId: string) => Promise<PublicStudyProfile | null>;
}

const LOCAL_STUDY_ID_KEY = 'studyflow_local_study_id_v1';
const LOCAL_POINTS_KEY = 'studyflow_local_points_v1';
const LOCAL_ALARMS_KEY = 'studyflow_local_alarms_v1';
const LOCAL_HOMEWORK_KEY = 'studyflow_local_homework_v1';
const LOCAL_TIMETABLE_KEY = 'studyflow_local_timetable_v1';
const LOCAL_CERTS_KEY = 'studyflow_local_certs_v1';
const LOCAL_NAME_KEY = 'studyflow_local_name_v1';
const LOCAL_BHARAT_CHATS_KEY = 'studyflow_local_bharat_chats_v1';
const LOCAL_EXAMS_KEY = 'studyflow_local_exams_v1';
const LOCAL_DIARY_KEY = 'studyflow_local_diary_v1';
const LOCAL_PAGE_BOOKMARKS_KEY = 'studyflow_local_page_bookmarks_v1';
const LOCAL_PORTFOLIO_KEY = 'studyflow_local_portfolio_v1';
const LOCAL_STREAK_KEY = 'studyflow_local_streak_v1';

function getOrCreateLocalStudyId(): string {
  try {
    const saved = localStorage.getItem(LOCAL_STUDY_ID_KEY);
    if (saved && /^SF-[A-Z0-9]{6}$/.test(saved)) return saved;
    const generated = deriveStudyId(`guest-${Date.now()}-${Math.random()}`);
    localStorage.setItem(LOCAL_STUDY_ID_KEY, generated);
    return generated;
  } catch {
    return 'SF-STUDY1';
  }
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

const DEFAULT_ALARMS: StudyAlarmItem[] = [
  {
    id: 'alarm-morning-1',
    title: 'Morning NCERT & SCERT Revision',
    subject: 'Mathematics',
    timeHHMM: '06:30',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    enabled: true,
    alarmType: 'alarm',
    soundEnabled: true,
  },
  {
    id: 'alarm-evening-1',
    title: 'Evening Quiz & Homework Review',
    subject: 'Science',
    timeHHMM: '18:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    enabled: true,
    alarmType: 'reminder',
    soundEnabled: true,
  },
];

const DEFAULT_TIMETABLE: DailyTimetableSlot[] = [
  {
    id: 'tt-1',
    dayOfWeek: 'Daily',
    startTime: '06:30',
    endTime: '07:30',
    subject: 'Mathematics',
    topic: 'Formulas, Theorems & Textbook Worked Examples',
    alarmEnabled: true,
    completedToday: false,
  },
  {
    id: 'tt-2',
    dayOfWeek: 'Daily',
    startTime: '17:00',
    endTime: '18:00',
    subject: 'Physical Science',
    topic: 'NCERT/SCERT Chapter Reading & Digital Notes',
    alarmEnabled: true,
    completedToday: false,
  },
  {
    id: 'tt-3',
    dayOfWeek: 'Daily',
    startTime: '19:30',
    endTime: '20:15',
    subject: 'English & Telugu',
    topic: 'Grammar Practice, Flashcards & Avatar Lesson',
    alarmEnabled: false,
    completedToday: false,
  },
];

const DEFAULT_HOMEWORK: HomeworkTrackerItem[] = [
  {
    id: 'hw-1',
    title: 'Solve 10 Quadratic Equation Exercises (Ch. 4)',
    subject: 'Mathematics',
    dueDate: getCurrentDateISO(),
    priority: 'high',
    completed: false,
    notes: 'Check step-by-step solutions in Study Notebooks.',
  },
  {
    id: 'hw-2',
    title: 'Write Cornell Notes for Photosynthesis & Respiration',
    subject: 'Biological Science',
    dueDate: getCurrentDateISO(1),
    priority: 'medium',
    completed: false,
    notes: 'Watch Professor Maya video lesson before answering.',
  },
];

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [localStudyId] = useState<string>(getOrCreateLocalStudyId);
  const [localName, setLocalName] = useState<string>(() =>
    loadJson<string>(LOCAL_NAME_KEY, 'Student Scholar')
  );
  const [localPoints, setLocalPoints] = useState<number>(() =>
    loadJson<number>(LOCAL_POINTS_KEY, 120)
  );
  const [localAlarms, setLocalAlarms] = useState<StudyAlarmItem[]>(() =>
    loadJson<StudyAlarmItem[]>(LOCAL_ALARMS_KEY, DEFAULT_ALARMS)
  );
  const [localHomework, setLocalHomework] = useState<HomeworkTrackerItem[]>(() =>
    loadJson<HomeworkTrackerItem[]>(LOCAL_HOMEWORK_KEY, DEFAULT_HOMEWORK)
  );
  const [localTimetable, setLocalTimetable] = useState<DailyTimetableSlot[]>(() =>
    loadJson<DailyTimetableSlot[]>(LOCAL_TIMETABLE_KEY, DEFAULT_TIMETABLE)
  );
  const [localCerts, setLocalCerts] = useState<EarnedCertificate[]>(() =>
    loadJson<EarnedCertificate[]>(LOCAL_CERTS_KEY, [])
  );
  const [localBharatChats, setLocalBharatChats] = useState<BharatChatRecord[]>(() =>
    loadJson<BharatChatRecord[]>(LOCAL_BHARAT_CHATS_KEY, [])
  );
  const [localExams, setLocalExams] = useState<ExamResultRecord[]>(() =>
    loadJson<ExamResultRecord[]>(LOCAL_EXAMS_KEY, [])
  );
  const [localDiary, setLocalDiary] = useState<DiaryEntryRecord[]>(() =>
    loadJson<DiaryEntryRecord[]>(LOCAL_DIARY_KEY, [])
  );
  const [localPageBookmarks, setLocalPageBookmarks] = useState<PageBookmarkRecord[]>(() =>
    loadJson<PageBookmarkRecord[]>(LOCAL_PAGE_BOOKMARKS_KEY, [])
  );
  const [localPortfolio, setLocalPortfolio] = useState<PortfolioItemRecord[]>(() =>
    loadJson<PortfolioItemRecord[]>(LOCAL_PORTFOLIO_KEY, [])
  );
  const [localStreakState, setLocalStreakState] = useState<{
    streakDays: number;
    lastClaimDate: string;
    badges: string[];
  }>(() =>
    loadJson(LOCAL_STREAK_KEY, {
      streakDays: 1,
      lastClaimDate: '',
      badges: ['Early Explorer'],
    })
  );

  const [publicProfile, setPublicProfile] = useState<PublicStudyProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<PublicStudyProfile[]>([]);
  const [cloudAlarms, setCloudAlarms] = useState<StudyAlarmItem[]>([]);
  const [cloudHomework, setCloudHomework] = useState<HomeworkTrackerItem[]>([]);
  const [cloudTimetable, setCloudTimetable] = useState<DailyTimetableSlot[]>([]);
  const [cloudCerts, setCloudCerts] = useState<EarnedCertificate[]>([]);
  const [cloudBharatChats, setCloudBharatChats] = useState<BharatChatRecord[]>([]);
  const [cloudExams, setCloudExams] = useState<ExamResultRecord[]>([]);
  const [cloudDiary, setCloudDiary] = useState<DiaryEntryRecord[]>([]);
  const [cloudPageBookmarks, setCloudPageBookmarks] = useState<PageBookmarkRecord[]>([]);
  const [cloudPortfolio, setCloudPortfolio] = useState<PortfolioItemRecord[]>([]);
  const [innovationPosts, setInnovationPosts] = useState<InnovationPostRecord[]>([]);
  const [schoolClasses, setSchoolClasses] = useState<SchoolClassRecord[]>([]);
  const [joinedGroups, setJoinedGroups] = useState<JoinedGroupRef[]>([]);
  const [publicGroups, setPublicGroups] = useState<StudyGroupRecord[]>([]);
  const [myGroupDocs, setMyGroupDocs] = useState<Record<string, StudyGroupRecord>>({});
  const [notifications, setNotifications] = useState<UserNotificationRecord[]>([]);
  const [bookmarkedResourceIds, setBookmarkedResourceIds] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_POINTS_KEY, JSON.stringify(localPoints));
      localStorage.setItem(LOCAL_ALARMS_KEY, JSON.stringify(localAlarms));
      localStorage.setItem(LOCAL_HOMEWORK_KEY, JSON.stringify(localHomework));
      localStorage.setItem(LOCAL_TIMETABLE_KEY, JSON.stringify(localTimetable));
      localStorage.setItem(LOCAL_CERTS_KEY, JSON.stringify(localCerts));
      localStorage.setItem(LOCAL_NAME_KEY, JSON.stringify(localName));
      localStorage.setItem(LOCAL_EXAMS_KEY, JSON.stringify(localExams));
      localStorage.setItem(LOCAL_DIARY_KEY, JSON.stringify(localDiary));
      localStorage.setItem(LOCAL_PAGE_BOOKMARKS_KEY, JSON.stringify(localPageBookmarks));
      localStorage.setItem(LOCAL_PORTFOLIO_KEY, JSON.stringify(localPortfolio));
      localStorage.setItem(LOCAL_STREAK_KEY, JSON.stringify(localStreakState));
      localStorage.setItem(
        LOCAL_BHARAT_CHATS_KEY,
        JSON.stringify(
          localBharatChats.map((c) => ({
            ...c,
            messages: c.messages.map((m) => ({
              ...m,
              imagePreviewDataUrl: undefined,
            })),
          }))
        )
      );
    } catch {
      // ignore storage quota
    }
  }, [
    localPoints,
    localAlarms,
    localHomework,
    localTimetable,
    localCerts,
    localName,
    localBharatChats,
    localExams,
    localDiary,
    localPageBookmarks,
    localPortfolio,
    localStreakState,
  ]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Bootstrap and subscribe to user docs when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setPublicProfile(null);
      setLeaderboard([]);
      setCloudAlarms([]);
      setCloudHomework([]);
      setCloudTimetable([]);
      setCloudCerts([]);
      setCloudBharatChats([]);
      setCloudExams([]);
      setCloudDiary([]);
      setCloudPageBookmarks([]);
      setCloudPortfolio([]);
      setInnovationPosts([]);
      setSchoolClasses([]);
      setJoinedGroups([]);
      setPublicGroups([]);
      setMyGroupDocs({});
      setNotifications([]);
      setBookmarkedResourceIds([]);
      setBlockedUsers([]);
      return;
    }

    const uid = user.uid;
    const studyId = deriveStudyId(uid);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Scholar').slice(0, 80);

    const ensureProfile = async () => {
      const pubRef = doc(db, 'publicProfiles', uid);
      const privRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(pubRef);
        if (!snap.exists()) {
          await setDoc(pubRef, {
            uid,
            studyId,
            displayName,
            photoUrl: (user.photoURL || '').slice(0, 500),
            points: Math.max(0, Math.min(10000000, Math.round(Number(localPoints) || 0))),
            quizzesPlayed: 0,
            friendsMatchesPlayed: 0,
            studyMinutes: 0,
            coursesCompleted: 0,
            updatedAt: serverTimestamp(),
          });
        }
        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          await setDoc(privRef, {
            uid,
            studyId,
            displayName,
            email: (user.email || '').slice(0, 160),
            providerId: (user.providerData?.[0]?.providerId || 'google.com').slice(0, 40),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Profile sync error:', err);
      }
    };

    ensureProfile();

    const unsubSelf = onSnapshot(
      doc(db, 'publicProfiles', uid),
      (snap) => {
        if (snap.exists()) {
          setPublicProfile(snap.data() as PublicStudyProfile);
        }
      },
      (err) => logFirestoreListenerError(err, OperationType.GET, `publicProfiles/${uid}`)
    );

    const unsubLb = onSnapshot(
      query(
        collection(db, 'publicProfiles'),
        where('points', '>=', 0),
        orderBy('points', 'desc'),
        limit(40)
      ),
      (snap) => {
        setLeaderboard(snap.docs.map((d) => d.data() as PublicStudyProfile));
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'publicProfiles')
    );

    const unsubAlarms = onSnapshot(
      query(collection(db, 'users', uid, 'alarms'), where('uid', '==', uid)),
      (snap) => {
        setCloudAlarms(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudyAlarmItem, 'id'>),
          }))
        );
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/alarms`)
    );

    const unsubHw = onSnapshot(
      query(collection(db, 'users', uid, 'homework'), where('uid', '==', uid)),
      (snap) => {
        setCloudHomework(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<HomeworkTrackerItem, 'id'>),
          }))
        );
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/homework`)
    );

    const unsubTt = onSnapshot(
      query(collection(db, 'users', uid, 'timetable'), where('uid', '==', uid)),
      (snap) => {
        setCloudTimetable(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyTimetableSlot, 'id'>),
          }))
        );
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/timetable`)
    );

    const unsubCerts = onSnapshot(
      query(collection(db, 'users', uid, 'certificates'), where('uid', '==', uid)),
      (snap) => {
        setCloudCerts(
          snap.docs.map((d) => {
            const raw = d.data();
            const ts = raw.issuedAt?.toDate ? raw.issuedAt.toDate() : new Date();
            return {
              id: d.id,
              courseTitle: String(raw.courseTitle || ''),
              tierId: String(raw.tierId || ''),
              recipientName: String(raw.recipientName || displayName),
              studyId: String(raw.studyId || studyId),
              scorePercent: Number(raw.scorePercent || 100),
              issuedAtLabel: formatLocalDate(ts),
            };
          })
        );
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/certificates`)
    );

    const unsubChats = onSnapshot(
      query(collection(db, 'users', uid, 'bharatChats'), where('uid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          const tsMs = raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now();
          return {
            id: d.id,
            title: String(raw.title || 'New Chat'),
            mode: (raw.mode as BharatChatMode) || 'tutor',
            language: String(raw.language || 'en'),
            messages: Array.isArray(raw.messages)
              ? (raw.messages as BharatChatMessageRecord[])
              : [],
            updatedAtMs: tsMs,
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setCloudBharatChats(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/bharatChats`)
    );

    const unsubJoinedGroups = onSnapshot(
      query(collection(db, 'users', uid, 'joinedGroups'), where('uid', '==', uid)),
      (snap) => {
        const list: JoinedGroupRef[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            uid: String(raw.uid || uid),
            groupId: String(raw.groupId || d.id),
            groupName: String(raw.groupName || 'Study Group'),
            role: raw.role === 'admin' ? 'admin' : 'member',
            joinedAtMs: raw.joinedAt?.toMillis ? raw.joinedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.joinedAtMs - a.joinedAtMs);
        setJoinedGroups(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/joinedGroups`)
    );

    const unsubPublicGroups = onSnapshot(
      query(collection(db, 'studyGroups'), where('visibility', '==', 'public'), limit(60)),
      (snap) => {
        const list: StudyGroupRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            name: String(raw.name || ''),
            description: String(raw.description || ''),
            subject: String(raw.subject || 'All Subjects'),
            photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : undefined,
            visibility: raw.visibility === 'private' ? 'private' : 'public',
            ownerUid: String(raw.ownerUid || ''),
            ownerName: String(raw.ownerName || ''),
            inviteCode: String(raw.inviteCode || ''),
            memberCount: Number(raw.memberCount || 1),
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setPublicGroups(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'studyGroups')
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'users', uid, 'notifications'), where('uid', '==', uid)),
      (snap) => {
        const list: UserNotificationRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            uid: String(raw.uid || uid),
            type: (raw.type as CollabNotificationType) || 'message',
            title: String(raw.title || ''),
            body: String(raw.body || ''),
            fromUid: String(raw.fromUid || ''),
            fromName: String(raw.fromName || ''),
            targetId: typeof raw.targetId === 'string' ? raw.targetId : undefined,
            inviteCode: typeof raw.inviteCode === 'string' ? raw.inviteCode : undefined,
            linkTab: typeof raw.linkTab === 'string' ? raw.linkTab : undefined,
            read: Boolean(raw.read),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/notifications`)
    );

    const unsubBookmarks = onSnapshot(
      query(collection(db, 'users', uid, 'bookmarks'), where('uid', '==', uid)),
      (snap) => {
        setBookmarkedResourceIds(snap.docs.map((d) => d.id));
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/bookmarks`)
    );

    const unsubBlocked = onSnapshot(
      query(collection(db, 'users', uid, 'blockedUsers'), where('uid', '==', uid)),
      (snap) => {
        setBlockedUsers(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              uid: String(raw.uid || uid),
              blockedUid: String(raw.blockedUid || d.id),
              blockedName: String(raw.blockedName || 'Student'),
              reason: typeof raw.reason === 'string' ? raw.reason : undefined,
            };
          })
        );
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/blockedUsers`)
    );

    const unsubExams = onSnapshot(
      query(collection(db, 'users', uid, 'examResults'), where('uid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            examTitle: String(raw.examTitle || ''),
            subject: String(raw.subject || ''),
            tierId: String(raw.tierId || ''),
            mode: (raw.mode as ExamResultRecord['mode']) || 'mock',
            score: Number(raw.score || 0),
            total: Number(raw.total || 1),
            scorePercent: Number(raw.scorePercent || 0),
            durationSec: Number(raw.durationSec || 0),
            weakTopics: Array.isArray(raw.weakTopics) ? raw.weakTopics.map(String) : [],
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudExams(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/examResults`)
    );

    const unsubDiary = onSnapshot(
      query(collection(db, 'users', uid, 'diaryEntries'), where('uid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            title: String(raw.title || ''),
            mood: (raw.mood as DiaryEntryRecord['mood']) || 'focused',
            content: String(raw.content || ''),
            dateISO: String(raw.dateISO || ''),
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setCloudDiary(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/diaryEntries`)
    );

    const unsubPageBookmarks = onSnapshot(
      query(collection(db, 'users', uid, 'pageBookmarks'), where('uid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            bookId: String(raw.bookId || ''),
            bookTitle: String(raw.bookTitle || ''),
            pageNumber: Number(raw.pageNumber || 1),
            chapterTitle: String(raw.chapterTitle || ''),
            note: typeof raw.note === 'string' ? raw.note : undefined,
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudPageBookmarks(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/pageBookmarks`)
    );

    const unsubPortfolio = onSnapshot(
      query(collection(db, 'users', uid, 'portfolioItems'), where('uid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            title: String(raw.title || ''),
            category: (raw.category as PortfolioItemRecord['category']) || 'project',
            description: String(raw.description || ''),
            projectUrl: typeof raw.projectUrl === 'string' ? raw.projectUrl : undefined,
            completedDate: String(raw.completedDate || ''),
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setCloudPortfolio(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, `users/${uid}/portfolioItems`)
    );

    const unsubInnovations = onSnapshot(
      query(collection(db, 'innovationPosts'), where('upvotesCount', '>=', 0), limit(60)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            authorUid: String(raw.authorUid || ''),
            authorName: String(raw.authorName || 'Student'),
            authorStudyId: String(raw.authorStudyId || 'SF-STUDY1'),
            category: (raw.category as InnovationPostRecord['category']) || 'invention',
            title: String(raw.title || ''),
            summary: String(raw.summary || ''),
            subject: String(raw.subject || 'Science'),
            upvotesCount: Number(raw.upvotesCount || 0),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setInnovationPosts(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'innovationPosts')
    );

    const unsubClasses = onSnapshot(
      query(collection(db, 'schoolClasses'), where('joinCode', '>=', ''), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            teacherUid: String(raw.teacherUid || ''),
            teacherName: String(raw.teacherName || 'Teacher'),
            className: String(raw.className || ''),
            subject: String(raw.subject || ''),
            joinCode: String(raw.joinCode || ''),
            announcements: Array.isArray(raw.announcements) ? (raw.announcements as ClassAnnouncement[]) : [],
            assignments: Array.isArray(raw.assignments) ? (raw.assignments as ClassAssignment[]) : [],
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setSchoolClasses(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'schoolClasses')
    );

    return () => {
      unsubSelf();
      unsubLb();
      unsubAlarms();
      unsubHw();
      unsubTt();
      unsubCerts();
      unsubChats();
      unsubJoinedGroups();
      unsubPublicGroups();
      unsubNotifs();
      unsubBookmarks();
      unsubBlocked();
      unsubExams();
      unsubDiary();
      unsubPageBookmarks();
      unsubPortfolio();
      unsubInnovations();
      unsubClasses();
    };
  }, [authReady, user]);

  // Subscribe to each joined group document in real time (supports private groups)
  useEffect(() => {
    if (!authReady || !user || joinedGroups.length === 0) {
      setMyGroupDocs({});
      return;
    }

    const activeIds = new Set(joinedGroups.map((g) => g.groupId));
    setMyGroupDocs((prev) => {
      const next: Record<string, StudyGroupRecord> = {};
      for (const id of Object.keys(prev)) {
        if (activeIds.has(id)) next[id] = prev[id];
      }
      return next;
    });

    const unsubs = joinedGroups.map((jg) =>
      onSnapshot(
        doc(db, 'studyGroups', jg.groupId),
        (snap) => {
          if (!snap.exists()) {
            setMyGroupDocs((prev) => {
              const next = { ...prev };
              delete next[jg.groupId];
              return next;
            });
            return;
          }
          const raw = snap.data();
          setMyGroupDocs((prev) => ({
            ...prev,
            [snap.id]: {
              id: snap.id,
              name: String(raw.name || jg.groupName),
              description: String(raw.description || ''),
              subject: String(raw.subject || 'All Subjects'),
              photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : undefined,
              visibility: raw.visibility === 'private' ? 'private' : 'public',
              ownerUid: String(raw.ownerUid || ''),
              ownerName: String(raw.ownerName || ''),
              inviteCode: String(raw.inviteCode || ''),
              memberCount: Number(raw.memberCount || 1),
              updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
            },
          }));
        },
        () => {
          // If removed by admin from a private group, clean up stale joinedGroup ref silently
          deleteDoc(doc(db, 'users', user.uid, 'joinedGroups', jg.groupId)).catch(() => {});
        }
      )
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, user, joinedGroups]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      throw err;
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const updateDisplayName = async (name: string) => {
    const clean = name.trim().slice(0, 80);
    if (!clean) return;
    setLocalName(clean);
    if (!user) return;
    try {
      const pubRef = doc(db, 'publicProfiles', user.uid);
      const pubSnap = await getDoc(pubRef);
      if (pubSnap.exists()) {
        await updateDoc(pubRef, {
          displayName: clean,
          updatedAt: serverTimestamp(),
        });
      }
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        await updateDoc(userRef, {
          displayName: clean,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    }
  };

  const updateStudentProfile = async (patch: {
    displayName?: string;
    photoUrl?: string;
    classLevel?: string;
    subjects?: string[];
    interests?: string[];
    bio?: string;
  }) => {
    const cleanName = patch.displayName?.trim().slice(0, 80);
    if (cleanName) setLocalName(cleanName);
    if (!user) return;

    const pubUpdate: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (cleanName) pubUpdate.displayName = cleanName;
    if (typeof patch.photoUrl === 'string') pubUpdate.photoUrl = patch.photoUrl.trim().slice(0, 500);
    if (typeof patch.classLevel === 'string') pubUpdate.classLevel = patch.classLevel.trim().slice(0, 60);
    if (Array.isArray(patch.subjects)) {
      pubUpdate.subjects = patch.subjects.map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 12);
    }
    if (Array.isArray(patch.interests)) {
      pubUpdate.interests = patch.interests.map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 12);
    }
    if (typeof patch.bio === 'string') pubUpdate.bio = patch.bio.trim().slice(0, 300);

    try {
      const pubRef = doc(db, 'publicProfiles', user.uid);
      const pubSnap = await getDoc(pubRef);
      if (pubSnap.exists()) {
        await updateDoc(pubRef, pubUpdate);
      }
      if (cleanName) {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          await updateDoc(userRef, {
            displayName: cleanName,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    }
  };

  const awardPoints = async (
    deltaPoints: number,
    statsDelta?: Partial<
      Pick<
        PublicStudyProfile,
        | 'quizzesPlayed'
        | 'friendsMatchesPlayed'
        | 'studyMinutes'
        | 'coursesCompleted'
        | 'resourcesShared'
        | 'doubtsSolved'
      >
    >
  ) => {
    setLocalPoints((prev) => Math.max(0, prev + deltaPoints));
    if (!user || !publicProfile) return;
    const nextPoints = Math.max(0, (publicProfile.points || 0) + deltaPoints);
    const nextXp = Math.max(0, (publicProfile.xp ?? publicProfile.points ?? 0) + Math.max(0, deltaPoints));
    const nextLevel = Math.max(1, Math.min(999, Math.floor(nextXp / 200) + 1));
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        points: nextPoints,
        xp: nextXp,
        level: nextLevel,
        quizzesPlayed:
          (publicProfile.quizzesPlayed || 0) + (statsDelta?.quizzesPlayed || 0),
        friendsMatchesPlayed:
          (publicProfile.friendsMatchesPlayed || 0) +
          (statsDelta?.friendsMatchesPlayed || 0),
        studyMinutes:
          (publicProfile.studyMinutes || 0) + (statsDelta?.studyMinutes || 0),
        coursesCompleted:
          (publicProfile.coursesCompleted || 0) + (statsDelta?.coursesCompleted || 0),
        resourcesShared:
          (publicProfile.resourcesShared || 0) + (statsDelta?.resourcesShared || 0),
        doubtsSolved:
          (publicProfile.doubtsSolved || 0) + (statsDelta?.doubtsSolved || 0),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    }
  };

  const alarms = user ? cloudAlarms : localAlarms;
  const homework = user ? cloudHomework : localHomework;
  const timetable = user ? cloudTimetable : localTimetable;
  const certificates = user ? cloudCerts : localCerts;
  const bharatChats = user ? cloudBharatChats : localBharatChats;
  const examResults = user ? cloudExams : localExams;
  const diaryEntries = user ? cloudDiary : localDiary;
  const pageBookmarks = user ? cloudPageBookmarks : localPageBookmarks;
  const portfolioItems = user ? cloudPortfolio : localPortfolio;

  const activeXp = user ? publicProfile?.xp ?? publicProfile?.points ?? 0 : localPoints;
  const activeLevel = user
    ? publicProfile?.level ?? Math.max(1, Math.floor(activeXp / 200) + 1)
    : Math.max(1, Math.floor(localPoints / 200) + 1);
  const activeStreakDays = user
    ? publicProfile?.streakDays ?? localStreakState.streakDays
    : localStreakState.streakDays;
  const lastDailyClaimDate = user
    ? publicProfile?.lastDailyClaimDate ?? ''
    : localStreakState.lastClaimDate;
  const activeBadges = useMemo(() => {
    const base = new Set<string>(
      user ? publicProfile?.badges ?? ['Early Explorer'] : localStreakState.badges
    );
    if (activeXp >= 200) base.add('Rising Scholar');
    if (activeXp >= 1000) base.add('Subject Master');
    if (certificates.length >= 1) base.add('Certified Graduate');
    if (examResults.some((e) => e.scorePercent >= 80)) base.add('Exam Champion');
    if (activeStreakDays >= 3) base.add('3-Day Streak');
    if (activeStreakDays >= 7) base.add('7-Day Warrior');
    return Array.from(base);
  }, [user, publicProfile, localStreakState.badges, activeXp, certificates.length, examResults, activeStreakDays]);

  const addAlarm = async (item: Omit<StudyAlarmItem, 'id'>) => {
    const id = `alarm_${Date.now()}`;
    if (!user) {
      setLocalAlarms((prev) => [{ id, ...item }, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'alarms', id), {
        uid: user.uid,
        title: item.title.slice(0, 120),
        subject: item.subject.slice(0, 80),
        timeHHMM: item.timeHHMM,
        days: item.days.slice(0, 7),
        enabled: item.enabled,
        alarmType: item.alarmType,
        soundEnabled: item.soundEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/alarms/${id}`);
    }
  };

  const toggleAlarm = async (id: string) => {
    if (!user) {
      setLocalAlarms((prev) =>
        prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
      );
      return;
    }
    const target = cloudAlarms.find((a) => a.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'alarms', id), {
        enabled: !target.enabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/alarms/${id}`);
    }
  };

  const deleteAlarm = async (id: string) => {
    if (!user) {
      setLocalAlarms((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'alarms', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/alarms/${id}`);
    }
  };

  const addHomework = async (item: Omit<HomeworkTrackerItem, 'id'>) => {
    const id = `hw_${Date.now()}`;
    if (!user) {
      setLocalHomework((prev) => [{ id, ...item }, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'homework', id), {
        uid: user.uid,
        title: item.title.slice(0, 140),
        subject: item.subject.slice(0, 80),
        dueDate: item.dueDate.slice(0, 20),
        priority: item.priority,
        completed: item.completed,
        notes: (item.notes || '').slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/homework/${id}`);
    }
  };

  const toggleHomework = async (id: string) => {
    if (!user) {
      const target = localHomework.find((h) => h.id === id);
      setLocalHomework((prev) =>
        prev.map((h) => (h.id === id ? { ...h, completed: !h.completed } : h))
      );
      if (target && !target.completed) {
        await awardPoints(15);
      }
      return;
    }
    const target = cloudHomework.find((h) => h.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'homework', id), {
        completed: !target.completed,
        updatedAt: serverTimestamp(),
      });
      if (!target.completed) {
        await awardPoints(15);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/homework/${id}`);
    }
  };

  const deleteHomework = async (id: string) => {
    if (!user) {
      setLocalHomework((prev) => prev.filter((h) => h.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'homework', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/homework/${id}`);
    }
  };

  const addTimetableSlot = async (item: Omit<DailyTimetableSlot, 'id'>) => {
    const id = `tt_${Date.now()}`;
    if (!user) {
      setLocalTimetable((prev) => [...prev, { id, ...item }]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'timetable', id), {
        uid: user.uid,
        dayOfWeek: item.dayOfWeek.slice(0, 16),
        startTime: item.startTime,
        endTime: item.endTime,
        subject: item.subject.slice(0, 80),
        topic: item.topic.slice(0, 160),
        alarmEnabled: item.alarmEnabled,
        completedToday: item.completedToday,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/timetable/${id}`);
    }
  };

  const toggleTimetableSlot = async (
    id: string,
    field: 'alarmEnabled' | 'completedToday'
  ) => {
    if (!user) {
      const target = localTimetable.find((s) => s.id === id);
      setLocalTimetable((prev) =>
        prev.map((s) => (s.id === id ? { ...s, [field]: !s[field] } : s))
      );
      if (field === 'completedToday' && target && !target.completedToday) {
        await awardPoints(20, { studyMinutes: 45 });
      }
      return;
    }
    const target = cloudTimetable.find((s) => s.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'timetable', id), {
        [field]: !target[field],
        updatedAt: serverTimestamp(),
      });
      if (field === 'completedToday' && !target.completedToday) {
        await awardPoints(20, { studyMinutes: 45 });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/timetable/${id}`);
    }
  };

  const deleteTimetableSlot = async (id: string) => {
    if (!user) {
      setLocalTimetable((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'timetable', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/timetable/${id}`);
    }
  };

  const activeStudyId = useMemo(
    () => (user ? publicProfile?.studyId || deriveStudyId(user.uid) : localStudyId),
    [user, publicProfile, localStudyId]
  );

  const activeDisplayName = useMemo(
    () =>
      user
        ? publicProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Scholar'
        : localName,
    [user, publicProfile, localName]
  );

  const issueCertificate = async (payload: {
    courseTitle: string;
    tierId: string;
    scorePercent: number;
  }) => {
    const certId = `cert_${payload.tierId.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}`;
    const cleanScore = Math.max(0, Math.min(100, Math.round(payload.scorePercent)));
    if (!user) {
      setLocalCerts((prev) => [
        {
          id: certId,
          courseTitle: payload.courseTitle,
          tierId: payload.tierId,
          recipientName: activeDisplayName,
          studyId: activeStudyId,
          scorePercent: cleanScore,
          issuedAtLabel: formatLocalDate(Date.now()),
        },
        ...prev,
      ]);
      await awardPoints(50, { coursesCompleted: 1 });
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'certificates', certId), {
        uid: user.uid,
        courseTitle: payload.courseTitle.slice(0, 140),
        tierId: payload.tierId.slice(0, 40),
        recipientName: activeDisplayName.slice(0, 80),
        studyId: activeStudyId,
        scorePercent: cleanScore,
        issuedAt: serverTimestamp(),
      });
      await awardPoints(50, { coursesCompleted: 1 });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `users/${user.uid}/certificates/${certId}`
      );
    }
  };

  const saveBharatChat = async (chat: BharatChatRecord) => {
    const allowedModes = new Set<BharatChatMode>([
      'tutor', 'snap-solve', 'notes', 'quiz', 'coding', 'translate', 'essay', 'grammar',
      'math', 'science', 'flashcards', 'planner', 'mindmap', 'pdf', 'doubt', 'revision',
      'career', 'interview', 'dictionary',
    ]);
    const cleanId = chat.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100) || `chat_${Date.now()}`;
    const cleanTitle = (chat.title.trim() || 'Study Flow AI Chat').slice(0, 120);
    const rawLang = (chat.language || 'en').trim().slice(0, 10);
    const cleanLang = rawLang.length >= 2 ? rawLang : 'en';
    const cleanMode: BharatChatMode = allowedModes.has(chat.mode) ? chat.mode : 'tutor';
    const cleanMessages = chat.messages.slice(-80).map((m) => ({
      id: m.id,
      role: m.role,
      text: (m.text || '').slice(0, 19500),
      mode: allowedModes.has(m.mode) ? m.mode : cleanMode,
      hasImage: Boolean(m.hasImage),
      createdAtMs: m.createdAtMs || Date.now(),
    }));

    if (!user) {
      setLocalBharatChats((prev) => {
        const rest = prev.filter((c) => c.id !== cleanId);
        return [{ ...chat, id: cleanId, title: cleanTitle, mode: cleanMode, language: cleanLang }, ...rest];
      });
      return;
    }

    const ref = doc(db, 'users', user.uid, 'bharatChats', cleanId);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          title: cleanTitle,
          mode: cleanMode,
          language: cleanLang,
          messages: cleanMessages,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          title: cleanTitle,
          mode: cleanMode,
          language: cleanLang,
          messages: cleanMessages,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `users/${user.uid}/bharatChats/${cleanId}`
      );
    }
  };

  const renameBharatChat = async (chatId: string, title: string) => {
    const cleanTitle = title.trim().slice(0, 120);
    if (!cleanTitle) return;
    if (!user) {
      setLocalBharatChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, title: cleanTitle } : c))
      );
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid, 'bharatChats', chatId), {
        title: cleanTitle,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${user.uid}/bharatChats/${chatId}`
      );
    }
  };

  const deleteBharatChat = async (chatId: string) => {
    if (!user) {
      setLocalBharatChats((prev) => prev.filter((c) => c.id !== chatId));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'bharatChats', chatId));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${user.uid}/bharatChats/${chatId}`
      );
    }
  };

  const myGroups = useMemo(() => {
    return joinedGroups
      .map((jg) => myGroupDocs[jg.groupId])
      .filter((g): g is StudyGroupRecord => Boolean(g));
  }, [joinedGroups, myGroupDocs]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const makeInviteCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'INV';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  const createStudyGroup = async (payload: {
    name: string;
    description: string;
    subject: string;
    visibility: 'public' | 'private';
    photoUrl?: string;
  }): Promise<string> => {
    if (!user) throw new Error('Please sign in with Google to create a study group.');
    const groupId = `grp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const inviteCode = makeInviteCode();
    const cleanName = payload.name.trim().slice(0, 80);
    const cleanDesc = payload.description.trim().slice(0, 400);
    const cleanSubj = (payload.subject.trim() || 'All Subjects').slice(0, 80);
    if (cleanName.length < 2 || cleanDesc.length < 2) {
      throw new Error('Group name and description must be at least 2 characters.');
    }

    const batch = writeBatch(db);
    const groupData: Record<string, unknown> = {
      name: cleanName,
      description: cleanDesc,
      subject: cleanSubj,
      visibility: payload.visibility,
      ownerUid: user.uid,
      ownerName: activeDisplayName.slice(0, 80),
      inviteCode,
      memberCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.photoUrl?.trim()) {
      groupData.photoUrl = payload.photoUrl.trim().slice(0, 500);
    }
    batch.set(doc(db, 'studyGroups', groupId), groupData);

    const memberData: Record<string, unknown> = {
      uid: user.uid,
      groupId,
      displayName: activeDisplayName.slice(0, 80),
      studyId: activeStudyId,
      role: 'admin',
      joinedAt: serverTimestamp(),
    };
    if (publicProfile?.photoUrl) {
      memberData.photoUrl = publicProfile.photoUrl.slice(0, 500);
    }
    batch.set(doc(db, 'studyGroups', groupId, 'members', user.uid), memberData);

    batch.set(doc(db, 'studyGroups', groupId, 'invites', inviteCode), {
      groupId,
      inviteCode,
      groupName: cleanName,
      createdByUid: user.uid,
      active: true,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', user.uid, 'joinedGroups', groupId), {
      uid: user.uid,
      groupId,
      groupName: cleanName,
      role: 'admin',
      joinedAt: serverTimestamp(),
    });

    await batch.commit();
    return groupId;
  };

  const joinStudyGroup = async (groupId: string, inviteCode?: string) => {
    if (!user) throw new Error('Please sign in with Google to join a study group.');
    const cleanGroupId = groupId.trim();
    const cleanCode = inviteCode?.trim().toUpperCase();
    if (!cleanGroupId) throw new Error('Invalid study group ID.');

    const existingMember = await getDoc(doc(db, 'studyGroups', cleanGroupId, 'members', user.uid));
    if (existingMember.exists()) {
      const joinedRef = doc(db, 'users', user.uid, 'joinedGroups', cleanGroupId);
      const joinedSnap = await getDoc(joinedRef);
      const mData = existingMember.data();
      if (!joinedSnap.exists()) {
        await setDoc(joinedRef, {
          uid: user.uid,
          groupId: cleanGroupId,
          groupName: String(mData.displayName ? 'Study Group' : 'Study Group').slice(0, 80),
          role: mData.role === 'admin' ? 'admin' : 'member',
          joinedAt: serverTimestamp(),
        });
      }
      return;
    }

    let resolvedGroupName = 'Study Group';
    if (cleanCode) {
      const invSnap = await getDoc(doc(db, 'studyGroups', cleanGroupId, 'invites', cleanCode));
      if (!invSnap.exists() || !invSnap.data().active) {
        throw new Error('This invitation link or code is invalid or expired.');
      }
      resolvedGroupName = String(invSnap.data().groupName || 'Study Group').slice(0, 80);
    } else {
      const grpSnap = await getDoc(doc(db, 'studyGroups', cleanGroupId));
      if (!grpSnap.exists()) throw new Error('Study group not found.');
      if (grpSnap.data().visibility !== 'public') {
        throw new Error('This is a private group. Enter an invitation code to join.');
      }
      resolvedGroupName = String(grpSnap.data().name || 'Study Group').slice(0, 80);
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'studyGroups', cleanGroupId), {
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    const memberPayload: Record<string, unknown> = {
      uid: user.uid,
      groupId: cleanGroupId,
      displayName: activeDisplayName.slice(0, 80),
      studyId: activeStudyId,
      role: 'member',
      joinedAt: serverTimestamp(),
    };
    if (publicProfile?.photoUrl) {
      memberPayload.photoUrl = publicProfile.photoUrl.slice(0, 500);
    }
    if (cleanCode) {
      memberPayload.inviteCodeUsed = cleanCode.slice(0, 40);
    }
    batch.set(doc(db, 'studyGroups', cleanGroupId, 'members', user.uid), memberPayload);

    batch.set(doc(db, 'users', user.uid, 'joinedGroups', cleanGroupId), {
      uid: user.uid,
      groupId: cleanGroupId,
      groupName: resolvedGroupName,
      role: 'member',
      joinedAt: serverTimestamp(),
    });

    await batch.commit();
  };

  const leaveStudyGroup = async (groupId: string) => {
    if (!user) return;
    const grp = myGroupDocs[groupId];
    if (grp && grp.ownerUid === user.uid) {
      throw new Error('Group owners cannot leave directly. Manage members or delete the group.');
    }
    const batch = writeBatch(db);
    batch.update(doc(db, 'studyGroups', groupId), {
      memberCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'studyGroups', groupId, 'members', user.uid));
    batch.delete(doc(db, 'users', user.uid, 'joinedGroups', groupId));
    await batch.commit();
  };

  const updateStudyGroup = async (
    groupId: string,
    patch: {
      name?: string;
      description?: string;
      subject?: string;
      visibility?: 'public' | 'private';
      photoUrl?: string;
    }
  ) => {
    if (!user) return;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.name?.trim()) payload.name = patch.name.trim().slice(0, 80);
    if (patch.description?.trim()) payload.description = patch.description.trim().slice(0, 400);
    if (patch.subject?.trim()) payload.subject = patch.subject.trim().slice(0, 80);
    if (patch.visibility) payload.visibility = patch.visibility;
    if (typeof patch.photoUrl === 'string') payload.photoUrl = patch.photoUrl.trim().slice(0, 500);
    await updateDoc(doc(db, 'studyGroups', groupId), payload);
    if (patch.name?.trim()) {
      await updateDoc(doc(db, 'users', user.uid, 'joinedGroups', groupId), {
        groupName: patch.name.trim().slice(0, 80),
      }).catch(() => {});
    }
  };

  const regenerateGroupInvite = async (groupId: string, groupName: string): Promise<string> => {
    if (!user) throw new Error('Sign in required.');
    const nextCode = makeInviteCode();
    const batch = writeBatch(db);
    batch.set(doc(db, 'studyGroups', groupId, 'invites', nextCode), {
      groupId,
      inviteCode: nextCode,
      groupName: groupName.slice(0, 80),
      createdByUid: user.uid,
      active: true,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'studyGroups', groupId), {
      inviteCode: nextCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return nextCode;
  };

  const updateGroupMemberRole = async (
    groupId: string,
    memberUid: string,
    role: 'admin' | 'member'
  ) => {
    if (!user) return;
    await updateDoc(doc(db, 'studyGroups', groupId, 'members', memberUid), { role });
  };

  const removeGroupMember = async (groupId: string, memberUid: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'studyGroups', groupId, 'members', memberUid));
    await updateDoc(doc(db, 'studyGroups', groupId), {
      memberCount: increment(-1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  };

  const sendNotification = async (payload: {
    toUid: string;
    type: CollabNotificationType;
    title: string;
    body: string;
    targetId?: string;
    inviteCode?: string;
    linkTab?: string;
  }) => {
    if (!user || !payload.toUid || payload.toUid === user.uid) return;
    const notifId = `notif_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const docData: Record<string, unknown> = {
      uid: payload.toUid,
      type: payload.type,
      title: payload.title.trim().slice(0, 120) || 'StudyFlow Update',
      body: payload.body.trim().slice(0, 300) || 'New activity in Collaboration Hub.',
      fromUid: user.uid,
      fromName: activeDisplayName.slice(0, 80),
      read: false,
      createdAt: serverTimestamp(),
    };
    if (payload.targetId) docData.targetId = payload.targetId.slice(0, 128);
    if (payload.inviteCode) docData.inviteCode = payload.inviteCode.slice(0, 40);
    if (payload.linkTab) docData.linkTab = payload.linkTab.slice(0, 40);

    await setDoc(doc(db, 'users', payload.toUid, 'notifications', notifId), docData);
  };

  const markNotificationRead = async (notifId: string) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid, 'notifications', notifId), {
      read: true,
    });
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    for (const item of unread.slice(0, 50)) {
      batch.update(doc(db, 'users', user.uid, 'notifications', item.id), { read: true });
    }
    await batch.commit();
  };

  const toggleBookmark = async (resourceId: string) => {
    if (!user) throw new Error('Please sign in with Google to bookmark resources.');
    const ref = doc(db, 'users', user.uid, 'bookmarks', resourceId);
    if (bookmarkedResourceIds.includes(resourceId)) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        uid: user.uid,
        resourceId,
        createdAt: serverTimestamp(),
      });
    }
  };

  const blockUser = async (targetUid: string, targetName: string, reason?: string) => {
    if (!user) throw new Error('Please sign in with Google to block users.');
    if (!targetUid || targetUid === user.uid) return;
    const data: Record<string, unknown> = {
      uid: user.uid,
      blockedUid: targetUid,
      blockedName: (targetName.trim() || 'Student').slice(0, 80),
      createdAt: serverTimestamp(),
    };
    if (reason?.trim()) {
      data.reason = reason.trim().slice(0, 200);
    }
    await setDoc(doc(db, 'users', user.uid, 'blockedUsers', targetUid), data);
  };

  const unblockUser = async (targetUid: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'blockedUsers', targetUid));
  };

  const submitSafetyReport = async (payload: {
    targetType: 'user' | 'group' | 'message' | 'resource' | 'question' | 'answer';
    targetId: string;
    targetUid?: string;
    reason: string;
    details?: string;
  }) => {
    if (!user) throw new Error('Please sign in with Google to submit a safety report.');
    const reportId = `rep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const cleanTargetId =
      payload.targetId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item';
    const cleanReason =
      payload.reason.trim().slice(0, 200) || 'Community safety report';
    const data: Record<string, unknown> = {
      reporterUid: user.uid,
      targetType: payload.targetType,
      targetId: cleanTargetId,
      reason: cleanReason,
      status: 'open',
      createdAt: serverTimestamp(),
    };
    if (payload.targetUid) data.targetUid = payload.targetUid.slice(0, 128);
    if (payload.details?.trim()) data.details = payload.details.trim().slice(0, 600);
    await setDoc(doc(db, 'reports', reportId), data);
  };

  const uploadCollabFile = async (file: File): Promise<UploadedCollabFile> => {
    if (!user) throw new Error('Please sign in with Google before uploading files.');
    const allowed = new Set([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/plain',
    ]);
    if (!allowed.has(file.type)) {
      throw new Error('Supported file formats: PDF, PNG, JPEG, WebP, or TXT.');
    }
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('Please keep uploaded study files under 8 MB.');
    }
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });

    const idToken = await user.getIdToken();
    const resp = await fetch('/api/collab-files', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) {
      throw new Error(json?.error || 'Upload failed.');
    }
    return json as UploadedCollabFile;
  };

  const saveExamResult = async (payload: Omit<ExamResultRecord, 'id' | 'createdAtMs'>) => {
    const id = `exam_${Date.now()}`;
    const cleanWeak = payload.weakTopics.map((t) => t.trim().slice(0, 60)).filter(Boolean).slice(0, 10);
    const cleanPct = Math.max(0, Math.min(100, Math.round(payload.scorePercent)));
    const record: ExamResultRecord = {
      id,
      examTitle: payload.examTitle.trim().slice(0, 140),
      subject: payload.subject.trim().slice(0, 80),
      tierId: payload.tierId.trim().slice(0, 40),
      mode: payload.mode,
      score: Math.max(0, Math.round(payload.score)),
      total: Math.max(1, Math.round(payload.total)),
      scorePercent: cleanPct,
      durationSec: Math.max(0, Math.round(payload.durationSec)),
      weakTopics: cleanWeak,
      createdAtMs: Date.now(),
    };
    const bonusPts = Math.max(10, Math.round(cleanPct * 0.6));
    if (!user) {
      setLocalExams((prev) => [record, ...prev]);
      await awardPoints(bonusPts, {
        quizzesPlayed: 1,
        studyMinutes: Math.max(1, Math.round(record.durationSec / 60)),
      });
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'examResults', id), {
        uid: user.uid,
        examTitle: record.examTitle,
        subject: record.subject,
        tierId: record.tierId,
        mode: record.mode,
        score: record.score,
        total: record.total,
        scorePercent: record.scorePercent,
        durationSec: record.durationSec,
        weakTopics: record.weakTopics,
        createdAt: serverTimestamp(),
      });
      if (publicProfile) {
        const mergedWeak = Array.from(
          new Set([...cleanWeak, ...(publicProfile.weakTopics || [])])
        ).slice(0, 20);
        const nextPts = Math.max(0, (publicProfile.points || 0) + bonusPts);
        const nextXp = Math.max(0, (publicProfile.xp ?? publicProfile.points ?? 0) + bonusPts);
        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          points: nextPts,
          xp: nextXp,
          level: Math.max(1, Math.min(999, Math.floor(nextXp / 200) + 1)),
          quizzesPlayed: (publicProfile.quizzesPlayed || 0) + 1,
          studyMinutes:
            (publicProfile.studyMinutes || 0) + Math.max(1, Math.round(record.durationSec / 60)),
          weakTopics: mergedWeak,
          lastExamSubject: record.subject,
          lastExamPercent: cleanPct,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/examResults/${id}`);
    }
  };

  const addDiaryEntry = async (payload: Omit<DiaryEntryRecord, 'id' | 'updatedAtMs'>) => {
    const id = `diary_${Date.now()}`;
    const cleanTitle = payload.title.trim().slice(0, 140) || 'Study Reflection';
    const cleanContent = payload.content.trim().slice(0, 4000);
    if (!cleanContent) return;
    if (!user) {
      setLocalDiary((prev) => [
        {
          id,
          title: cleanTitle,
          mood: payload.mood,
          content: cleanContent,
          dateISO: payload.dateISO.slice(0, 20),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
      await awardPoints(10);
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid, 'diaryEntries', id), {
        uid: user.uid,
        title: cleanTitle,
        mood: payload.mood,
        content: cleanContent,
        dateISO: payload.dateISO.slice(0, 20),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await awardPoints(10);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/diaryEntries/${id}`);
    }
  };

  const deleteDiaryEntry = async (id: string) => {
    if (!user) {
      setLocalDiary((prev) => prev.filter((d) => d.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'diaryEntries', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/diaryEntries/${id}`);
    }
  };

  const togglePageBookmark = async (payload: {
    bookId: string;
    bookTitle: string;
    pageNumber: number;
    chapterTitle: string;
    note?: string;
  }): Promise<boolean> => {
    const cleanBookId = payload.bookId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
    const id = `${cleanBookId}_p${payload.pageNumber}`.slice(0, 120);
    const existsAlready = pageBookmarks.some(
      (b) => b.id === id || (b.bookId === payload.bookId && b.pageNumber === payload.pageNumber)
    );
    if (!user) {
      if (existsAlready) {
        setLocalPageBookmarks((prev) =>
          prev.filter(
            (b) => !(b.id === id || (b.bookId === payload.bookId && b.pageNumber === payload.pageNumber))
          )
        );
        return false;
      }
      setLocalPageBookmarks((prev) => [
        {
          id,
          bookId: payload.bookId.slice(0, 120),
          bookTitle: payload.bookTitle.slice(0, 160),
          pageNumber: Math.max(1, Math.round(payload.pageNumber)),
          chapterTitle: payload.chapterTitle.slice(0, 160),
          note: payload.note?.trim().slice(0, 400),
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
      return true;
    }
    try {
      if (existsAlready) {
        const match = pageBookmarks.find(
          (b) => b.id === id || (b.bookId === payload.bookId && b.pageNumber === payload.pageNumber)
        );
        if (match) {
          await deleteDoc(doc(db, 'users', user.uid, 'pageBookmarks', match.id));
        }
        return false;
      }
      const data: Record<string, unknown> = {
        uid: user.uid,
        bookId: payload.bookId.slice(0, 120),
        bookTitle: payload.bookTitle.slice(0, 160),
        pageNumber: Math.max(1, Math.min(2000, Math.round(payload.pageNumber))),
        chapterTitle: payload.chapterTitle.slice(0, 160),
        createdAt: serverTimestamp(),
      };
      if (payload.note?.trim()) data.note = payload.note.trim().slice(0, 400);
      await setDoc(doc(db, 'users', user.uid, 'pageBookmarks', id), data);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/pageBookmarks/${id}`);
      return false;
    }
  };

  const addPortfolioItem = async (payload: Omit<PortfolioItemRecord, 'id' | 'updatedAtMs'>) => {
    const id = `port_${Date.now()}`;
    const cleanTitle = payload.title.trim().slice(0, 140);
    const cleanDesc = payload.description.trim().slice(0, 1000);
    if (!cleanTitle || !cleanDesc) return;
    if (!user) {
      setLocalPortfolio((prev) => [
        {
          id,
          title: cleanTitle,
          category: payload.category,
          description: cleanDesc,
          projectUrl: payload.projectUrl?.trim().slice(0, 600),
          completedDate: payload.completedDate.slice(0, 24),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
      return;
    }
    try {
      const data: Record<string, unknown> = {
        uid: user.uid,
        title: cleanTitle,
        category: payload.category,
        description: cleanDesc,
        completedDate: payload.completedDate.slice(0, 24),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.projectUrl?.trim()) data.projectUrl = payload.projectUrl.trim().slice(0, 600);
      await setDoc(doc(db, 'users', user.uid, 'portfolioItems', id), data);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/portfolioItems/${id}`);
    }
  };

  const deletePortfolioItem = async (id: string) => {
    if (!user) {
      setLocalPortfolio((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'portfolioItems', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/portfolioItems/${id}`);
    }
  };

  const claimDailyStreak = async (): Promise<{
    claimed: boolean;
    streakDays: number;
    bonusXp: number;
  }> => {
    const today = getCurrentDateISO();
    if (lastDailyClaimDate === today) {
      return { claimed: false, streakDays: activeStreakDays, bonusXp: 0 };
    }
    const yesterday = getCurrentDateISO(-1);
    const nextStreak = lastDailyClaimDate === yesterday ? activeStreakDays + 1 : Math.max(1, activeStreakDays + (lastDailyClaimDate ? 0 : 1));
    const bonusXp = 25 + Math.min(50, nextStreak * 5);

    if (!user || !publicProfile) {
      setLocalStreakState((prev) => ({
        ...prev,
        streakDays: nextStreak,
        lastClaimDate: today,
      }));
      await awardPoints(bonusXp);
      return { claimed: true, streakDays: nextStreak, bonusXp };
    }

    const nextPts = Math.max(0, (publicProfile.points || 0) + bonusXp);
    const nextXp = Math.max(0, (publicProfile.xp ?? publicProfile.points ?? 0) + bonusXp);
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        points: nextPts,
        xp: nextXp,
        level: Math.max(1, Math.min(999, Math.floor(nextXp / 200) + 1)),
        streakDays: nextStreak,
        lastDailyClaimDate: today,
        badges: activeBadges.slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      return { claimed: true, streakDays: nextStreak, bonusXp };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
      return { claimed: false, streakDays: activeStreakDays, bonusXp: 0 };
    }
  };

  const createInnovationPost = async (payload: {
    category: InnovationPostRecord['category'];
    title: string;
    summary: string;
    subject: string;
  }) => {
    if (!user) throw new Error('Please sign in with Google to publish to the community feed.');
    const postId = `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'innovationPosts', postId), {
        authorUid: user.uid,
        authorName: activeDisplayName.slice(0, 80),
        authorStudyId: activeStudyId,
        category: payload.category,
        title: payload.title.trim().slice(0, 140),
        summary: payload.summary.trim().slice(0, 1500),
        subject: payload.subject.trim().slice(0, 80) || 'STEM',
        upvotesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await awardPoints(20);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `innovationPosts/${postId}`);
    }
  };

  const toggleUpvoteInnovationPost = async (postId: string) => {
    if (!user) throw new Error('Please sign in with Google to upvote ideas.');
    const likeRef = doc(db, 'innovationPosts', postId, 'likes', user.uid);
    const postRef = doc(db, 'innovationPosts', postId);
    try {
      const likeSnap = await getDoc(likeRef);
      const batch = writeBatch(db);
      if (likeSnap.exists()) {
        batch.delete(likeRef);
        batch.update(postRef, {
          upvotesCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(likeRef, { uid: user.uid, createdAt: serverTimestamp() });
        batch.update(postRef, {
          upvotesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `innovationPosts/${postId}`);
    }
  };

  const createSchoolClass = async (payload: { className: string; subject: string }): Promise<string> => {
    if (!user) throw new Error('Please sign in with Google to create a Teacher/School class.');
    const classId = `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let joinCode = 'CLS';
    for (let i = 0; i < 5; i++) joinCode += chars[Math.floor(Math.random() * chars.length)];
    try {
      await setDoc(doc(db, 'schoolClasses', classId), {
        teacherUid: user.uid,
        teacherName: activeDisplayName.slice(0, 80),
        className: payload.className.trim().slice(0, 120),
        subject: payload.subject.trim().slice(0, 80),
        joinCode,
        announcements: [],
        assignments: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return joinCode;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `schoolClasses/${classId}`);
      return '';
    }
  };

  const addClassAnnouncement = async (classId: string, title: string, body: string) => {
    if (!user) return;
    const cls = schoolClasses.find((c) => c.id === classId);
    if (!cls) return;
    const next = [
      {
        id: `ann_${Date.now()}`,
        title: title.trim().slice(0, 100),
        body: body.trim().slice(0, 400),
        dateLabel: formatLocalDate(Date.now()),
      },
      ...cls.announcements,
    ].slice(0, 20);
    try {
      await updateDoc(doc(db, 'schoolClasses', classId), {
        announcements: next,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `schoolClasses/${classId}`);
    }
  };

  const addClassAssignment = async (
    classId: string,
    payload: { title: string; subject: string; dueDate: string; maxMarks: number }
  ) => {
    if (!user) return;
    const cls = schoolClasses.find((c) => c.id === classId);
    if (!cls) return;
    const next = [
      {
        id: `asg_${Date.now()}`,
        title: payload.title.trim().slice(0, 120),
        subject: payload.subject.trim().slice(0, 80),
        dueDate: payload.dueDate.slice(0, 24),
        maxMarks: Math.max(5, Math.min(500, Math.round(payload.maxMarks))),
      },
      ...cls.assignments,
    ].slice(0, 30);
    try {
      await updateDoc(doc(db, 'schoolClasses', classId), {
        assignments: next,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `schoolClasses/${classId}`);
    }
  };

  const lookupProfileByStudyId = async (studyId: string): Promise<PublicStudyProfile | null> => {
    const clean = studyId.trim().toUpperCase();
    if (!/^SF-[A-Z0-9]{6}$/.test(clean)) return null;
    if (clean === activeStudyId) {
      return (
        publicProfile || {
          uid: user?.uid || 'local',
          studyId: activeStudyId,
          displayName: activeDisplayName,
          points: activeXp,
          xp: activeXp,
          level: activeLevel,
          streakDays: activeStreakDays,
          quizzesPlayed: examResults.length,
          friendsMatchesPlayed: 0,
          studyMinutes: 0,
          coursesCompleted: certificates.length,
        }
      );
    }
    const inLb = leaderboard.find((p) => p.studyId === clean);
    if (inLb) return inLb;
    if (!user) return null;
    try {
      const snap = await getDocs(
        query(collection(db, 'publicProfiles'), where('studyId', '==', clean), limit(1))
      );
      if (snap.empty) return null;
      return snap.docs[0].data() as PublicStudyProfile;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
      return null;
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authError,
        localStudyId,
        activeStudyId,
        activeDisplayName,
        publicProfile,
        leaderboard,
        alarms,
        homework,
        timetable,
        certificates,
        bharatChats,
        joinedGroups,
        publicGroups,
        myGroups,
        notifications,
        unreadNotificationsCount,
        bookmarkedResourceIds,
        blockedUsers,
        examResults,
        diaryEntries,
        pageBookmarks,
        portfolioItems,
        innovationPosts,
        schoolClasses,
        activeXp,
        activeLevel,
        activeStreakDays,
        activeBadges,
        lastDailyClaimDate,
        signInWithGoogle,
        logout,
        updateDisplayName,
        updateStudentProfile,
        awardPoints,
        addAlarm,
        toggleAlarm,
        deleteAlarm,
        addHomework,
        toggleHomework,
        deleteHomework,
        addTimetableSlot,
        toggleTimetableSlot,
        deleteTimetableSlot,
        issueCertificate,
        saveBharatChat,
        renameBharatChat,
        deleteBharatChat,
        createStudyGroup,
        joinStudyGroup,
        leaveStudyGroup,
        updateStudyGroup,
        regenerateGroupInvite,
        updateGroupMemberRole,
        removeGroupMember,
        sendNotification,
        markNotificationRead,
        markAllNotificationsRead,
        toggleBookmark,
        blockUser,
        unblockUser,
        submitSafetyReport,
        uploadCollabFile,
        localPoints,
        saveExamResult,
        addDiaryEntry,
        deleteDiaryEntry,
        togglePageBookmark,
        addPortfolioItem,
        deletePortfolioItem,
        claimDailyStreak,
        createInnovationPost,
        toggleUpvoteInnovationPost,
        createSchoolClass,
        addClassAnnouncement,
        addClassAssignment,
        lookupProfileByStudyId,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
