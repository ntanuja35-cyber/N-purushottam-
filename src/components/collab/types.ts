import { formatLocalDate } from '../../services/timeService';

export type CollabSectionId =
  | 'groups'
  | 'chat'
  | 'rooms'
  | 'resources'
  | 'projects'
  | 'forum'
  | 'community'
  | 'profiles'
  | 'notifications'
  | 'safety';

export interface GroupMessageRecord {
  id: string;
  groupId: string;
  senderUid: string;
  senderName: string;
  senderPhoto?: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType: 'none' | 'image' | 'pdf' | 'note' | 'link';
  readByUids: string[];
  createdAtMs: number;
}

export interface DmThreadRecord {
  id: string;
  participantUids: string[];
  participantNames: string[];
  lastMessage: string;
  lastSenderUid: string;
  updatedAtMs: number;
}

export interface DmMessageRecord {
  id: string;
  threadId: string;
  participantUids: string[];
  senderUid: string;
  senderName: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType: 'none' | 'image' | 'pdf' | 'note' | 'link';
  readByUids: string[];
  createdAtMs: number;
}

export interface GroupStudyRoomRecord {
  id: string;
  groupId: string;
  title: string;
  subject: string;
  goalDescription?: string;
  dailyTargetMinutes: number;
  loggedMinutes: number;
  hostUid: string;
  hostName: string;
  timerMode: 'focus' | 'shortBreak' | 'longBreak';
  timerDurationSec: number;
  timerStatus: 'idle' | 'running' | 'paused';
  timerStartedAtMs: number;
  remainingSec: number;
  pomodoroCount: number;
  createdAtMs: number;
}

export interface RoomParticipant {
  uid: string;
  displayName: string;
  studyId: string;
}

export interface SharedQaPair {
  question: string;
  answer: string;
}

export interface SharedResourceRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  title: string;
  description: string;
  subject: string;
  resourceType: 'pdf' | 'qa' | 'link' | 'note';
  fileUrl?: string;
  fileName?: string;
  externalUrl?: string;
  qaPairs?: SharedQaPair[];
  groupId?: string;
  likesCount: number;
  commentsCount: number;
  createdAtMs: number;
}

export interface ResourceCommentRecord {
  id: string;
  resourceId: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAtMs: number;
}

export interface ProjectDocumentLink {
  name: string;
  url: string;
}

export interface CollaborativeProjectRecord {
  id: string;
  groupId: string;
  title: string;
  description: string;
  deadline: string;
  createdByUid: string;
  createdByName: string;
  documents: ProjectDocumentLink[];
  totalTasks: number;
  completedTasks: number;
  status: 'active' | 'completed';
  updatedAtMs: number;
}

export interface ProjectTaskRecord {
  id: string;
  groupId: string;
  projectId: string;
  title: string;
  assigneeUid: string;
  assigneeName: string;
  dueDate?: string;
  status: 'todo' | 'in-progress' | 'done';
  createdByUid: string;
  updatedAtMs: number;
}

export interface ForumQuestionRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  title: string;
  body: string;
  subject: string;
  acceptedAnswerId: string;
  answersCount: number;
  createdAtMs: number;
}

export interface ForumAnswerRecord {
  id: string;
  questionId: string;
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  body: string;
  likesCount: number;
  createdAtMs: number;
}

export function isSafeHttpOrUploadUrl(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/api/collab-files/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/api/collab-files/')) return trimmed;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatTimeAgo(ms: number): string {
  if (!ms) return 'Just now';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatLocalDate(ms);
}
