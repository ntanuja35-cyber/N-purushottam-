import { useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentDateISO } from '../../services/timeService';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Flag,
  FolderKanban,
  HelpCircle,
  Heart,
  Link2,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, logFirestoreListenerError, OperationType } from '../../lib/firebase';
import { GroupMemberRecord, useFirebase } from '../../contexts/FirebaseContext';
import { StudyNote } from '../../types/study';
import {
  CollaborativeProjectRecord,
  formatTimeAgo,
  ForumAnswerRecord,
  ForumQuestionRecord,
  isSafeHttpOrUploadUrl,
  normalizeExternalUrl,
  ProjectDocumentLink,
  ProjectTaskRecord,
  ResourceCommentRecord,
  SharedQaPair,
  SharedResourceRecord,
} from './types';

export function SharedResourcesPanel({
  subjects,
  notes,
  onWsNotify,
}: {
  subjects: string[];
  notes: StudyNote[];
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}) {
  const {
    user,
    activeDisplayName,
    publicProfile,
    bookmarkedResourceIds,
    blockedUsers,
    toggleBookmark,
    uploadCollabFile,
    awardPoints,
    sendNotification,
    submitSafetyReport,
  } = useFirebase();

  const [resources, setResources] = useState<SharedResourceRecord[]>([]);
  const [filterType, setFilterType] = useState<
    'all' | 'pdf' | 'qa' | 'link' | 'note' | 'bookmarked'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showShareForm, setShowShareForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState(subjects[0] || 'Mathematics');
  const [resourceType, setResourceType] = useState<'pdf' | 'qa' | 'link' | 'note'>('pdf');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [qaInputQ, setQaInputQ] = useState('');
  const [qaInputA, setQaInputA] = useState('');
  const [qaPairs, setQaPairs] = useState<SharedQaPair[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState('');

  const [activeCommentResourceId, setActiveCommentResourceId] = useState<string | null>(null);
  const [comments, setComments] = useState<ResourceCommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const blockedSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  useEffect(() => {
    if (!user) {
      setResources([]);
      return;
    }
    const q = query(
      collection(db, 'sharedResources'),
      where('likesCount', '>=', 0),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SharedResourceRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            authorUid: String(raw.authorUid || ''),
            authorName: String(raw.authorName || 'Scholar'),
            authorPhoto: typeof raw.authorPhoto === 'string' ? raw.authorPhoto : undefined,
            title: String(raw.title || ''),
            description: String(raw.description || ''),
            subject: String(raw.subject || 'All Subjects'),
            resourceType:
              raw.resourceType === 'qa' ||
              raw.resourceType === 'link' ||
              raw.resourceType === 'note'
                ? raw.resourceType
                : 'pdf',
            fileUrl: typeof raw.fileUrl === 'string' ? raw.fileUrl : undefined,
            fileName: typeof raw.fileName === 'string' ? raw.fileName : undefined,
            externalUrl: typeof raw.externalUrl === 'string' ? raw.externalUrl : undefined,
            qaPairs: Array.isArray(raw.qaPairs) ? (raw.qaPairs as SharedQaPair[]) : undefined,
            groupId: typeof raw.groupId === 'string' ? raw.groupId : undefined,
            likesCount: Number(raw.likesCount || 0),
            commentsCount: Number(raw.commentsCount || 0),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setResources(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'sharedResources')
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user || !activeCommentResourceId) {
      setComments([]);
      return;
    }
    const q = query(
      collection(db, 'sharedResources', activeCommentResourceId, 'comments'),
      where('resourceId', '==', activeCommentResourceId)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ResourceCommentRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            resourceId: String(raw.resourceId || activeCommentResourceId),
            authorUid: String(raw.authorUid || ''),
            authorName: String(raw.authorName || 'Scholar'),
            text: String(raw.text || ''),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setComments(list);
      },
      (err) =>
        logFirestoreListenerError(
          err,
          OperationType.LIST,
          `sharedResources/${activeCommentResourceId}/comments`
        )
    );
    return () => unsub();
  }, [user, activeCommentResourceId]);

  const handleUploadPdf = async (file: File) => {
    setErrorMsg(null);
    setUploading(true);
    try {
      const res = await uploadCollabFile(file);
      setFileUrl(res.url);
      setFileName(res.fileName);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (resourceType === 'pdf' && !fileUrl) {
      setErrorMsg('Please upload a PDF or study file first.');
      return;
    }
    let cleanExternal = '';
    if (resourceType === 'link') {
      const normalized = normalizeExternalUrl(externalUrl);
      if (!normalized) {
        setErrorMsg('Enter a valid http:// or https:// educational link.');
        return;
      }
      cleanExternal = normalized;
    }
    if (resourceType === 'qa' && qaPairs.length === 0) {
      setErrorMsg('Add at least one Question & Answer pair.');
      return;
    }

    setBusy(true);
    try {
      const resourceId = `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const payload: Record<string, unknown> = {
        authorUid: user.uid,
        authorName: activeDisplayName.slice(0, 80),
        title: title.trim().slice(0, 140),
        description: description.trim().slice(0, 1000),
        subject: (subject.trim() || 'All Subjects').slice(0, 80),
        resourceType,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (publicProfile?.photoUrl) payload.authorPhoto = publicProfile.photoUrl.slice(0, 500);
      if (resourceType === 'pdf') {
        payload.fileUrl = fileUrl.slice(0, 600);
        payload.fileName = fileName.slice(0, 160);
      }
      if (resourceType === 'link') {
        payload.externalUrl = cleanExternal.slice(0, 600);
      }
      if (resourceType === 'qa') {
        payload.qaPairs = qaPairs.slice(0, 15);
      }

      await setDoc(doc(db, 'sharedResources', resourceId), payload);
      await awardPoints(10, { resourcesShared: 1 });
      setTitle('');
      setDescription('');
      setFileUrl('');
      setFileName('');
      setExternalUrl('');
      setQaPairs([]);
      setSelectedNoteId('');
      setShowShareForm(false);
      setStatusMsg('Resource shared! Earned +10 contribution points.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to share resource.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLike = async (resItem: SharedResourceRecord) => {
    if (!user) return;
    setErrorMsg(null);
    try {
      const likeRef = doc(db, 'sharedResources', resItem.id, 'likes', user.uid);
      const resRef = doc(db, 'sharedResources', resItem.id);
      const snap = await getDoc(likeRef);
      const batch = writeBatch(db);
      if (snap.exists()) {
        batch.delete(likeRef);
        batch.update(resRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
        setLikedIds((prev) => ({ ...prev, [resItem.id]: false }));
      } else {
        batch.set(likeRef, { uid: user.uid, createdAt: serverTimestamp() });
        batch.update(resRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
        setLikedIds((prev) => ({ ...prev, [resItem.id]: true }));
      }
      await batch.commit();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update like.');
    }
  };

  const handlePostComment = async (resItem: SharedResourceRecord) => {
    if (!user || !commentText.trim()) return;
    setErrorMsg(null);
    const commentId = `cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'sharedResources', resItem.id, 'comments', commentId), {
        resourceId: resItem.id,
        authorUid: user.uid,
        authorName: activeDisplayName.slice(0, 80),
        text: commentText.trim().slice(0, 600),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'sharedResources', resItem.id), {
        commentsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setCommentText('');
      if (resItem.authorUid !== user.uid) {
        await sendNotification({
          toUid: resItem.authorUid,
          type: 'comment',
          title: `New comment on "${resItem.title}"`,
          body: `${activeDisplayName} commented on your shared resource.`,
          targetId: resItem.id,
          linkTab: 'resources',
        }).catch(() => {});
        onWsNotify({
          toUid: resItem.authorUid,
          title: `New comment on ${resItem.title}`,
          body: `${activeDisplayName} left a comment.`,
          notifType: 'comment',
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post comment.');
    }
  };

  const visibleResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((r) => {
      if (blockedSet.has(r.authorUid)) return false;
      if (filterType === 'bookmarked' && !bookmarkedResourceIds.includes(r.id)) return false;
      if (filterType !== 'all' && filterType !== 'bookmarked' && r.resourceType !== filterType) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
  }, [resources, blockedSet, filterType, bookmarkedResourceIds, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Share Notes & Study Resources
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Upload PDF notes, share important Q&As, educational links, and bookmark top materials.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowShareForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{showShareForm ? 'Close' : 'Share Resource'}</span>
        </button>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {showShareForm && (
        <form
          onSubmit={handleCreateResource}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'pdf', label: 'PDF / Study File' },
                { id: 'qa', label: 'Important Q&A' },
                { id: 'link', label: 'Educational Link' },
                { id: 'note', label: 'StudyFlow Note' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setResourceType(t.id)}
                className={`px-3.5 h-8 rounded-lg border text-xs font-semibold ${
                  resourceType === t.id
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {resourceType === 'note' && notes.length > 0 && (
            <select
              value={selectedNoteId}
              onChange={(e) => {
                const picked = notes.find((n) => n.id === e.target.value);
                setSelectedNoteId(e.target.value);
                if (picked) {
                  setTitle(picked.title);
                  setSubject(picked.subject);
                  setDescription(
                    `${picked.cues ? `Key Cues:\n${picked.cues}\n\n` : ''}${picked.body.slice(0, 650)}`
                  );
                }
              }}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              <option value="">Import from your StudyFlow Notes...</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title} ({n.subject})
                </option>
              ))}
            </select>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. Class 10 Quadratic Equations Formula Sheet)"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="text"
              required
              maxLength={80}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <textarea
            required
            minLength={2}
            maxLength={1000}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe key topics, chapters covered, or exam tips..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />

          {resourceType === 'pdf' && (
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp,text/plain"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadPdf(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload PDF / Image / TXT'}</span>
              </button>
              {fileName && (
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Uploaded: {fileName}
                </span>
              )}
            </div>
          )}

          {resourceType === 'link' && (
            <input
              type="url"
              required
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://ncert.nic.in/textbook.php"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          )}

          {resourceType === 'qa' && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={qaInputQ}
                  onChange={(e) => setQaInputQ(e.target.value)}
                  placeholder="Question"
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="text"
                  value={qaInputA}
                  onChange={(e) => setQaInputA(e.target.value)}
                  placeholder="Model Answer"
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!qaInputQ.trim() || !qaInputA.trim()) return;
                  setQaPairs((prev) => [
                    ...prev,
                    { question: qaInputQ.trim().slice(0, 220), answer: qaInputA.trim().slice(0, 500) },
                  ]);
                  setQaInputQ('');
                  setQaInputA('');
                }}
                className="px-3 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                + Add Q&A Pair ({qaPairs.length})
              </button>
              {qaPairs.map((pair, idx) => (
                <div key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>Q{idx + 1}:</strong> {pair.question} — <em>{pair.answer}</em>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy || uploading}
              className="px-5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {busy ? 'Publishing...' : 'Publish Resource'}
            </button>
          </div>
        </form>
      )}

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pdf', label: 'PDFs' },
              { id: 'qa', label: 'Important Q&As' },
              { id: 'link', label: 'Links' },
              { id: 'note', label: 'Notes' },
              { id: 'bookmarked', label: `Bookmarks (${bookmarkedResourceIds.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`px-3 h-8 rounded-lg text-xs font-semibold border transition-colors ${
                filterType === f.id
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search resources..."
          className="w-60 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
        />
      </div>

      {/* Resource Feed */}
      {visibleResources.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          No shared study resources match your current filter. Share notes or PDFs to earn points!
        </div>
      ) : (
        <div className="space-y-4">
          {visibleResources.map((resItem) => {
            const isBookmarked = bookmarkedResourceIds.includes(resItem.id);
            const isMine = resItem.authorUid === user?.uid;
            const showComments = activeCommentResourceId === resItem.id;
            const safeDownload = isSafeHttpOrUploadUrl(resItem.fileUrl) ? resItem.fileUrl : undefined;
            const safeLink = isSafeHttpOrUploadUrl(resItem.externalUrl)
              ? resItem.externalUrl
              : undefined;

            return (
              <div
                key={resItem.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {resItem.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {resItem.subject} · Shared by {resItem.authorName} ·{' '}
                      {resItem.resourceType.toUpperCase()} · {formatTimeAgo(resItem.createdAtMs)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(resItem.id)}
                      className={`p-2 rounded-lg border text-xs ${
                        isBookmarked
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                      title="Bookmark resource"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    {isMine ? (
                      <button
                        type="button"
                        onClick={async () => {
                          setErrorMsg(null);
                          try {
                            await deleteDoc(doc(db, 'sharedResources', resItem.id));
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error ? err.message : 'Unable to delete resource.'
                            );
                          }
                        }}
                        className="p-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          setErrorMsg(null);
                          try {
                            await submitSafetyReport({
                              targetType: 'resource',
                              targetId: resItem.id,
                              targetUid: resItem.authorUid,
                              reason: 'Resource moderation report',
                            });
                            setStatusMsg('Resource reported for review.');
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error ? err.message : 'Unable to report resource.'
                            );
                          }
                        }}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-600"
                        title="Report resource"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {resItem.description}
                </p>

                {safeDownload && (
                  <a
                    href={safeDownload}
                    download={resItem.fileName || 'study-material.pdf'}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-sky-950/40 border border-blue-200 dark:border-sky-800 text-blue-700 dark:text-sky-300 text-xs font-semibold hover:underline"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Download {resItem.fileName || 'Attached File'}</span>
                  </a>
                )}

                {safeLink && (
                  <a
                    href={safeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-sky-400 text-xs font-semibold hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open External Study Link</span>
                  </a>
                )}

                {resItem.qaPairs && resItem.qaPairs.length > 0 && (
                  <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    {resItem.qaPairs.map((qa, idx) => (
                      <div key={idx} className="text-xs space-y-0.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          Q{idx + 1}. {qa.question}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">{qa.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(resItem)}
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      likedIds[resItem.id]
                        ? 'text-rose-600'
                        : 'text-slate-600 dark:text-slate-300 hover:text-rose-600'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>{resItem.likesCount} Likes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveCommentResourceId(showComments ? null : resItem.id)
                    }
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{resItem.commentsCount} Comments</span>
                  </button>
                </div>

                {showComments && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    {comments.map((c) => (
                      <div key={c.id} className="text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {c.authorName}
                        </span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-400">{formatTimeAgo(c.createdAtMs)}</span>
                        <p className="text-slate-700 dark:text-slate-300 mt-1">{c.text}</p>
                      </div>
                    ))}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a helpful comment..."
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handlePostComment(resItem)}
                        className="px-4 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                      >
                        Post
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CollaborativeProjectsPanel({
  selectedGroupId,
  onSelectGroup,
  onWsNotify,
}: {
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}) {
  const {
    user,
    myGroups,
    activeDisplayName,
    uploadCollabFile,
    sendNotification,
  } = useFirebase();

  const activeGroup = useMemo(() => {
    if (selectedGroupId) {
      const f = myGroups.find((g) => g.id === selectedGroupId);
      if (f) return f;
    }
    return myGroups[0] || null;
  }, [myGroups, selectedGroupId]);

  const [projects, setProjects] = useState<CollaborativeProjectRecord[]>([]);
  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<ProjectTaskRecord[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(() => getCurrentDateISO(7));
  const [documents, setDocuments] = useState<ProjectDocumentLink[]>([]);
  const [docUrlInput, setDocUrlInput] = useState('');
  const [docNameInput, setDocNameInput] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [assigneeUid, setAssigneeUid] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const docFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!activeGroup || !user) {
      setProjects([]);
      setMembers([]);
      return;
    }
    const qProj = query(
      collection(db, 'studyGroups', activeGroup.id, 'projects'),
      where('groupId', '==', activeGroup.id)
    );
    const unsubProj = onSnapshot(
      qProj,
      (snap) => {
        const list: CollaborativeProjectRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            groupId: String(raw.groupId || activeGroup.id),
            title: String(raw.title || ''),
            description: String(raw.description || ''),
            deadline: String(raw.deadline || ''),
            createdByUid: String(raw.createdByUid || ''),
            createdByName: String(raw.createdByName || ''),
            documents: Array.isArray(raw.documents)
              ? (raw.documents as ProjectDocumentLink[])
              : [],
            totalTasks: Number(raw.totalTasks || 0),
            completedTasks: Number(raw.completedTasks || 0),
            status: raw.status === 'completed' ? 'completed' : 'active',
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setProjects(list);
      },
      (err) =>
        logFirestoreListenerError(err, OperationType.LIST, `studyGroups/${activeGroup.id}/projects`)
    );

    const qMem = query(
      collection(db, 'studyGroups', activeGroup.id, 'members'),
      where('groupId', '==', activeGroup.id)
    );
    const unsubMem = onSnapshot(
      qMem,
      (snap) => {
        setMembers(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              uid: String(raw.uid || d.id),
              groupId: String(raw.groupId || activeGroup.id),
              displayName: String(raw.displayName || 'Member'),
              studyId: String(raw.studyId || 'SF-MEMBER'),
              role: raw.role === 'admin' ? 'admin' : 'member',
              joinedAtMs: Date.now(),
            };
          })
        );
      },
      (err) =>
        logFirestoreListenerError(err, OperationType.LIST, `studyGroups/${activeGroup.id}/members`)
    );

    return () => {
      unsubProj();
      unsubMem();
    };
  }, [activeGroup?.id, user]);

  const activeProject = useMemo(() => {
    if (activeProjectId) {
      const f = projects.find((p) => p.id === activeProjectId);
      if (f) return f;
    }
    return projects[0] || null;
  }, [projects, activeProjectId]);

  useEffect(() => {
    if (!activeGroup || !activeProject || !user) {
      setTasks([]);
      return;
    }
    const qTasks = query(
      collection(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id, 'tasks'),
      where('groupId', '==', activeGroup.id),
      where('projectId', '==', activeProject.id)
    );
    const unsub = onSnapshot(
      qTasks,
      (snap) => {
        const list: ProjectTaskRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            groupId: String(raw.groupId || activeGroup.id),
            projectId: String(raw.projectId || activeProject.id),
            title: String(raw.title || ''),
            assigneeUid: String(raw.assigneeUid || ''),
            assigneeName: String(raw.assigneeName || ''),
            dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : undefined,
            status:
              raw.status === 'in-progress' || raw.status === 'done' ? raw.status : 'todo',
            createdByUid: String(raw.createdByUid || ''),
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => a.updatedAtMs - b.updatedAtMs);
        setTasks(list);
      },
      (err) =>
        logFirestoreListenerError(
          err,
          OperationType.LIST,
          `studyGroups/${activeGroup.id}/projects/${activeProject.id}/tasks`
        )
    );
    return () => unsub();
  }, [activeGroup?.id, activeProject?.id, user]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !user) return;
    setErrorMsg(null);
    const id = `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'studyGroups', activeGroup.id, 'projects', id), {
        groupId: activeGroup.id,
        title: title.trim().slice(0, 120),
        description: description.trim().slice(0, 600),
        deadline: deadline.slice(0, 24),
        createdByUid: user.uid,
        createdByName: activeDisplayName.slice(0, 80),
        documents: documents.slice(0, 15),
        totalTasks: 0,
        completedTasks: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveProjectId(id);
      setTitle('');
      setDescription('');
      setDocuments([]);
      setShowCreate(false);
      setStatusMsg('Collaborative project created!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create project.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !activeProject || !user || !taskTitle.trim()) return;
    setErrorMsg(null);
    const targetUid = assigneeUid || user.uid;
    const assignee = members.find((m) => m.uid === targetUid);
    const assigneeName = assignee?.displayName || activeDisplayName;
    const taskId = `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    try {
      const batch = writeBatch(db);
      const taskData: Record<string, unknown> = {
        groupId: activeGroup.id,
        projectId: activeProject.id,
        title: taskTitle.trim().slice(0, 140),
        assigneeUid: targetUid,
        assigneeName: assigneeName.slice(0, 80),
        status: 'todo',
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (taskDue.trim()) taskData.dueDate = taskDue.trim().slice(0, 24);
      batch.set(
        doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id, 'tasks', taskId),
        taskData
      );
      batch.update(doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id), {
        totalTasks: increment(1),
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      if (targetUid !== user.uid) {
        await sendNotification({
          toUid: targetUid,
          type: 'project_update',
          title: `Task Assigned: ${taskTitle.trim().slice(0, 60)}`,
          body: `${activeDisplayName} assigned you a task in "${activeProject.title}".`,
          targetId: activeGroup.id,
          linkTab: 'projects',
        }).catch(() => {});
        onWsNotify({
          toUid: targetUid,
          title: `Project Task Assigned`,
          body: `You were assigned "${taskTitle.trim()}" in ${activeProject.title}.`,
          notifType: 'project_update',
        });
      }
      setTaskTitle('');
      setTaskDue('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add task.');
    }
  };

  const handleChangeTaskStatus = async (
    task: ProjectTaskRecord,
    nextStatus: 'todo' | 'in-progress' | 'done'
  ) => {
    if (!activeGroup || !activeProject) return;
    setErrorMsg(null);
    const wasDone = task.status === 'done';
    const isNowDone = nextStatus === 'done';
    const deltaDone = isNowDone && !wasDone ? 1 : !isNowDone && wasDone ? -1 : 0;
    const nextCompletedCount = Math.max(0, activeProject.completedTasks + deltaDone);
    const nextProjectStatus =
      activeProject.totalTasks > 0 && nextCompletedCount >= activeProject.totalTasks
        ? 'completed'
        : 'active';

    try {
      const batch = writeBatch(db);
      batch.update(
        doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id, 'tasks', task.id),
        {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        }
      );
      batch.update(doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id), {
        completedTasks: nextCompletedCount,
        status: nextProjectStatus,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update task status.');
    }
  };

  if (myGroups.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
        <FolderKanban className="w-8 h-8 mx-auto text-blue-700 dark:text-sky-400" />
        <h3 className="text-base font-semibold">Join a Study Group First</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Create or join a study group to collaborate on team projects, assign tasks, and share project files.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Collaborative Projects
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Assign tasks to group members, set deadlines, track completion, and attach project documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeGroup?.id || ''}
            onChange={(e) => {
              onSelectGroup(e.target.value);
              setActiveProjectId(null);
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            {myGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Close' : 'New Project'}</span>
          </button>
        </div>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateProject}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project title (e.g. Science Exhibition Solar Model)"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 shrink-0">Deadline:</span>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <textarea
            required
            minLength={2}
            maxLength={600}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe project deliverables and team roles..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />

          <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={docFileRef}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp,text/plain"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setUploadingDoc(true);
                  try {
                    const up = await uploadCollabFile(f);
                    setDocuments((prev) => [...prev, { name: up.fileName, url: up.url }]);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
                  } finally {
                    setUploadingDoc(false);
                  }
                }}
              />
              <button
                type="button"
                disabled={uploadingDoc}
                onClick={() => docFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingDoc ? 'Uploading...' : 'Attach File'}</span>
              </button>
              <input
                type="text"
                value={docNameInput}
                onChange={(e) => setDocNameInput(e.target.value)}
                placeholder="Doc title"
                className="w-32 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="url"
                value={docUrlInput}
                onChange={(e) => setDocUrlInput(e.target.value)}
                placeholder="https://docs..."
                className="flex-1 min-w-[140px] h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const norm = normalizeExternalUrl(docUrlInput);
                  if (!norm) return;
                  setDocuments((prev) => [
                    ...prev,
                    { name: docNameInput.trim() || 'Reference Document', url: norm },
                  ]);
                  setDocNameInput('');
                  setDocUrlInput('');
                }}
                className="px-3 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                Add Link
              </button>
            </div>
            {documents.length > 0 && (
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Attached ({documents.length}): {documents.map((d) => d.name).join(', ')}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Create Project
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Team Projects · {projects.length}
          </h3>
          {projects.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
              No team projects yet in {activeGroup?.name}.
            </div>
          ) : (
            projects.map((p) => {
              const pct =
                p.totalTasks > 0 ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveProjectId(p.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-2 ${
                    activeProject?.id === p.id
                      ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {p.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Due {p.deadline} · {p.completedTasks}/{p.totalTasks} tasks ({pct}%)
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-700 dark:bg-sky-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-8">
          {activeProject && activeGroup ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                    {activeProject.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      Deadline: {activeProject.deadline} · Lead: {activeProject.createdByName} ·
                      Status: {activeProject.status}
                    </span>
                  </p>
                </div>

                {activeProject.createdByUid === user?.uid && (
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await deleteDoc(
                          doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id)
                        );
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to delete project.'
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-red-200 dark:border-red-900 text-red-600 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300">
                {activeProject.description}
              </p>

              {activeProject.documents.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500">Shared Project Documents</p>
                  <div className="flex flex-wrap gap-2">
                    {activeProject.documents.map((d, i) =>
                      isSafeHttpOrUploadUrl(d.url) ? (
                        <a
                          key={i}
                          href={d.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>{d.name}</span>
                        </a>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              {/* Add Task Form */}
              <form
                onSubmit={handleAddTask}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="New team task..."
                  className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <select
                  value={assigneeUid}
                  onChange={(e) => setAssigneeUid(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="">Assign to me</option>
                  {members.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 h-9 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                >
                  Add Task
                </button>
              </form>

              {/* Task List */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {tasks.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    No tasks added yet. Assign the first task above!
                  </p>
                ) : (
                  tasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3.5 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-xs sm:text-sm font-medium ${
                            t.status === 'done'
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Assignee: {t.assigneeName}
                          {t.dueDate ? ` · Due ${t.dueDate}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            handleChangeTaskStatus(
                              t,
                              e.target.value as 'todo' | 'in-progress' | 'done'
                            )
                          }
                          className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                        >
                          <option value="todo">To Do</option>
                          <option value="in-progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                        {t.createdByUid === user?.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              setErrorMsg(null);
                              try {
                                const batch = writeBatch(db);
                                batch.delete(
                                  doc(
                                    db,
                                    'studyGroups',
                                    activeGroup.id,
                                    'projects',
                                    activeProject.id,
                                    'tasks',
                                    t.id
                                  )
                                );
                                batch.update(
                                  doc(db, 'studyGroups', activeGroup.id, 'projects', activeProject.id),
                                  {
                                    totalTasks: Math.max(0, activeProject.totalTasks - 1),
                                    completedTasks:
                                      t.status === 'done'
                                        ? Math.max(0, activeProject.completedTasks - 1)
                                        : activeProject.completedTasks,
                                    updatedAt: serverTimestamp(),
                                  }
                                );
                                await batch.commit();
                              } catch (err) {
                                setErrorMsg(
                                  err instanceof Error ? err.message : 'Unable to delete task.'
                                );
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              Select or create a collaborative project to manage tasks and deadlines.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DoubtForumPanel({
  subjects,
  onWsNotify,
}: {
  subjects: string[];
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}) {
  const {
    user,
    activeDisplayName,
    publicProfile,
    blockedUsers,
    awardPoints,
    sendNotification,
    submitSafetyReport,
  } = useFirebase();

  const [questions, setQuestions] = useState<ForumQuestionRecord[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<ForumAnswerRecord[]>([]);
  const [likedAnswerIds, setLikedAnswerIds] = useState<Record<string, boolean>>({});

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAskForm, setShowAskForm] = useState(false);

  const [qTitle, setQTitle] = useState('');
  const [qSubject, setQSubject] = useState(subjects[0] || 'Mathematics');
  const [qBody, setQBody] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const blockedSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  useEffect(() => {
    if (!user) {
      setQuestions([]);
      return;
    }
    const q = query(
      collection(db, 'forumQuestions'),
      where('answersCount', '>=', 0),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ForumQuestionRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            authorUid: String(raw.authorUid || ''),
            authorName: String(raw.authorName || 'Scholar'),
            authorPhoto: typeof raw.authorPhoto === 'string' ? raw.authorPhoto : undefined,
            title: String(raw.title || ''),
            body: String(raw.body || ''),
            subject: String(raw.subject || 'General'),
            acceptedAnswerId: String(raw.acceptedAnswerId || ''),
            answersCount: Number(raw.answersCount || 0),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setQuestions(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'forumQuestions')
    );
    return () => unsub();
  }, [user]);

  const activeQuestion = useMemo(() => {
    if (selectedQuestionId) {
      const f = questions.find((q) => q.id === selectedQuestionId);
      if (f) return f;
    }
    return questions[0] || null;
  }, [questions, selectedQuestionId]);

  useEffect(() => {
    if (!user || !activeQuestion) {
      setAnswers([]);
      return;
    }
    const q = query(
      collection(db, 'forumQuestions', activeQuestion.id, 'answers'),
      where('questionId', '==', activeQuestion.id)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ForumAnswerRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            questionId: String(raw.questionId || activeQuestion.id),
            authorUid: String(raw.authorUid || ''),
            authorName: String(raw.authorName || 'Scholar'),
            authorPhoto: typeof raw.authorPhoto === 'string' ? raw.authorPhoto : undefined,
            body: String(raw.body || ''),
            likesCount: Number(raw.likesCount || 0),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => {
          if (a.id === activeQuestion.acceptedAnswerId) return -1;
          if (b.id === activeQuestion.acceptedAnswerId) return 1;
          return b.likesCount - a.likesCount;
        });
        setAnswers(list);
      },
      (err) =>
        logFirestoreListenerError(
          err,
          OperationType.LIST,
          `forumQuestions/${activeQuestion.id}/answers`
        )
    );
    return () => unsub();
  }, [user, activeQuestion?.id, activeQuestion?.acceptedAnswerId]);

  const forumSubjects = useMemo(() => {
    const s = new Set<string>(['All', ...subjects]);
    for (const q of questions) {
      if (q.subject) s.add(q.subject);
    }
    return Array.from(s);
  }, [subjects, questions]);

  const visibleQuestions = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (blockedSet.has(q.authorUid)) return false;
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
      if (!term) return true;
      return (
        q.title.toLowerCase().includes(term) ||
        q.body.toLowerCase().includes(term) ||
        q.subject.toLowerCase().includes(term)
      );
    });
  }, [questions, blockedSet, subjectFilter, searchQuery]);

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    const id = `fq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const payload: Record<string, unknown> = {
        authorUid: user.uid,
        authorName: activeDisplayName.slice(0, 80),
        title: qTitle.trim().slice(0, 160),
        body: qBody.trim().slice(0, 3000),
        subject: (qSubject.trim() || 'General').slice(0, 80),
        acceptedAnswerId: '',
        answersCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (publicProfile?.photoUrl) payload.authorPhoto = publicProfile.photoUrl.slice(0, 500);
      await setDoc(doc(db, 'forumQuestions', id), payload);
      setSelectedQuestionId(id);
      setQTitle('');
      setQBody('');
      setShowAskForm(false);
      setStatusMsg('Question posted to Doubt Discussion Forum.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post question.');
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeQuestion || !answerText.trim()) return;
    setErrorMsg(null);
    const answerId = `ans_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const batch = writeBatch(db);
      const ansData: Record<string, unknown> = {
        questionId: activeQuestion.id,
        authorUid: user.uid,
        authorName: activeDisplayName.slice(0, 80),
        body: answerText.trim().slice(0, 3000),
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (publicProfile?.photoUrl) ansData.authorPhoto = publicProfile.photoUrl.slice(0, 500);
      batch.set(doc(db, 'forumQuestions', activeQuestion.id, 'answers', answerId), ansData);
      batch.update(doc(db, 'forumQuestions', activeQuestion.id), {
        answersCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await awardPoints(5, { doubtsSolved: 1 });
      setAnswerText('');

      if (activeQuestion.authorUid !== user.uid) {
        await sendNotification({
          toUid: activeQuestion.authorUid,
          type: 'forum_answer',
          title: `New Answer: ${activeQuestion.title.slice(0, 60)}`,
          body: `${activeDisplayName} answered your academic doubt.`,
          targetId: activeQuestion.id,
          linkTab: 'forum',
        }).catch(() => {});
        onWsNotify({
          toUid: activeQuestion.authorUid,
          title: `Doubt Answered`,
          body: `${activeDisplayName} posted an answer to your question.`,
          notifType: 'forum_answer',
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post answer.');
    }
  };

  const handleLikeAnswer = async (ans: ForumAnswerRecord) => {
    if (!user || !activeQuestion) return;
    setErrorMsg(null);
    try {
      const likeRef = doc(
        db,
        'forumQuestions',
        activeQuestion.id,
        'answers',
        ans.id,
        'likes',
        user.uid
      );
      const ansRef = doc(db, 'forumQuestions', activeQuestion.id, 'answers', ans.id);
      const snap = await getDoc(likeRef);
      const batch = writeBatch(db);
      if (snap.exists()) {
        batch.delete(likeRef);
        batch.update(ansRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
        setLikedAnswerIds((prev) => ({ ...prev, [ans.id]: false }));
      } else {
        batch.set(likeRef, { uid: user.uid, createdAt: serverTimestamp() });
        batch.update(ansRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
        setLikedAnswerIds((prev) => ({ ...prev, [ans.id]: true }));
      }
      await batch.commit();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update vote.');
    }
  };

  const handleMarkAccepted = async (ans: ForumAnswerRecord) => {
    if (!user || !activeQuestion || activeQuestion.authorUid !== user.uid) return;
    setErrorMsg(null);
    try {
      await updateDoc(doc(db, 'forumQuestions', activeQuestion.id), {
        acceptedAnswerId: ans.id,
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(`Marked ${ans.authorName}'s answer as the Accepted Solution!`);
      if (ans.authorUid !== user.uid) {
        await sendNotification({
          toUid: ans.authorUid,
          type: 'forum_answer',
          title: `Your Answer Was Accepted!`,
          body: `${activeDisplayName} marked your solution as accepted on "${activeQuestion.title.slice(0, 60)}".`,
          targetId: activeQuestion.id,
          linkTab: 'forum',
        }).catch(() => {});
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to mark accepted solution.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Doubt Discussion Forum
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ask subject-wise questions, help classmates solve doubts, like answers, and mark accepted solutions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAskForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{showAskForm ? 'Close' : 'Ask a Doubt'}</span>
        </button>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {showAskForm && (
        <form
          onSubmit={handleAskQuestion}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              placeholder="Question title (e.g. How to balance redox equations?)"
              className="sm:col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="text"
              required
              value={qSubject}
              onChange={(e) => setQSubject(e.target.value)}
              placeholder="Subject"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <textarea
            required
            minLength={4}
            maxLength={3000}
            rows={3}
            value={qBody}
            onChange={(e) => setQBody(e.target.value)}
            placeholder="Share your step-by-step attempt or exact textbook question..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Post Question
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {forumSubjects.slice(0, 8).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubjectFilter(s)}
              className={`px-3 h-8 rounded-lg text-xs font-semibold border ${
                subjectFilter === s
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search doubts..."
          className="w-60 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          {visibleQuestions.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
              No questions found in this subject yet. Ask a doubt to start a discussion!
            </div>
          ) : (
            visibleQuestions.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setSelectedQuestionId(q.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-1.5 ${
                  activeQuestion?.id === q.id
                    ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {q.title}
                  </p>
                  {q.acceptedAnswerId && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {q.subject} · {q.answersCount} answers · {q.authorName} ·{' '}
                  {formatTimeAgo(q.createdAtMs)}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {activeQuestion ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                    {activeQuestion.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeQuestion.subject} · Asked by {activeQuestion.authorName} ·{' '}
                    {formatTimeAgo(activeQuestion.createdAtMs)}
                  </p>
                </div>
                {activeQuestion.authorUid === user?.uid ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await deleteDoc(doc(db, 'forumQuestions', activeQuestion.id));
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to delete question.'
                        );
                      }
                    }}
                    className="p-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600"
                    title="Delete question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await submitSafetyReport({
                          targetType: 'question',
                          targetId: activeQuestion.id,
                          targetUid: activeQuestion.authorUid,
                          reason: 'Forum question report',
                        });
                        setStatusMsg('Question reported.');
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to report question.'
                        );
                      }
                    }}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-600"
                    title="Report question"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {activeQuestion.body}
              </p>

              {/* Answers List */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Answers · {answers.length}
                </h4>

                {answers
                  .filter((a) => !blockedSet.has(a.authorUid))
                  .map((ans) => {
                    const isAccepted = activeQuestion.acceptedAnswerId === ans.id;
                    return (
                      <div
                        key={ans.id}
                        className={`p-4 rounded-xl border space-y-2.5 ${
                          isAccepted
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            {isAccepted && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            <span>{ans.authorName}</span>
                            {isAccepted && (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                · Accepted Solution
                              </span>
                            )}
                          </div>
                          <span className="text-slate-400">{formatTimeAgo(ans.createdAtMs)}</span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                          {ans.body}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => handleLikeAnswer(ans)}
                            className={`inline-flex items-center gap-1 font-semibold ${
                              likedAnswerIds[ans.id]
                                ? 'text-rose-600'
                                : 'text-slate-600 dark:text-slate-300 hover:text-rose-600'
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span>{ans.likesCount} Helpful</span>
                          </button>

                          {activeQuestion.authorUid === user?.uid && !isAccepted && (
                            <button
                              type="button"
                              onClick={() => handleMarkAccepted(ans)}
                              className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Accepted Solution</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                <form onSubmit={handleSubmitAnswer} className="space-y-2 pt-2">
                  <textarea
                    required
                    minLength={2}
                    maxLength={3000}
                    rows={3}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Write a clear, helpful step-by-step answer..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Answer (+5 pts)</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <HelpCircle className="w-8 h-8 mx-auto text-blue-700 dark:text-sky-400" />
              <p className="text-sm font-semibold">Select a question or ask a doubt</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
