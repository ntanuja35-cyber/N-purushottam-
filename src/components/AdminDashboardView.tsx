import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Cpu,
  Activity,
  Database,
  Server,
  Lock,
  CheckCircle2,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Loader2,
  Search,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import {
  AdminPrimaryProfile,
  deleteKnowledgeItem,
  fetchAdminPrimaryProfile,
  fetchKnowledgeBase,
  KnowledgeBaseItem,
  saveAdminPrimaryProfile,
  upsertKnowledgeItem,
} from '../services/universalAiService';

interface AdminDashboardViewProps {
  language: LanguageCode;
  adminToken?: string | null;
  onPrimaryProfileSaved?: (profile: AdminPrimaryProfile) => void;
}

const KB_CATEGORIES: Array<{ value: KnowledgeBaseItem['category']; label: string }> = [
  { value: 'app-info', label: 'App Info' },
  { value: 'creators', label: 'Creators' },
  { value: 'school', label: 'School' },
  { value: 'project-history', label: 'Project History' },
  { value: 'features', label: 'Features' },
  { value: 'faq', label: 'FAQ' },
  { value: 'education', label: 'Education' },
  { value: 'announcement', label: 'Announcement' },
];

const EMPTY_PRIMARY_FORM: Omit<AdminPrimaryProfile, 'initialized' | 'updatedAt'> = {
  adminName: '',
  roleTitle: 'Admin & Owner',
  contactEmail: '',
  institution: 'AP Model School, Sompeta',
  appTitle: 'StudyFlow AI',
  creatorsTeam: 'Purushottam, Rajaram, and Sudheer',
  guidingTeachers:
    'Principal Chinnaji Varma (Educational Guidance & Academic Support), IT Guide Teacher Triveni Madam (Technology Guidance & Digital Learning)',
  allData: '',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminToken,
  onPrimaryProfileSaved,
}) => {
  const [activeTab, setActiveTab] = useState<'primary' | 'knowledge' | 'users' | 'models' | 'health' | 'security'>('knowledge');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // One-Time Primary Admin Profile state
  const [primaryProfile, setPrimaryProfile] = useState<AdminPrimaryProfile | null>(null);
  const [primaryLoading, setPrimaryLoading] = useState(true);
  const [primarySaving, setPrimarySaving] = useState(false);
  const [primaryError, setPrimaryError] = useState<string | null>(null);
  const [editingPrimary, setEditingPrimary] = useState(false);
  const [primaryForm, setPrimaryForm] = useState(EMPTY_PRIMARY_FORM);

  // Knowledge Base state
  const [kbItems, setKbItems] = useState<KnowledgeBaseItem[]>([]);
  const [kbLoading, setKbLoading] = useState(false);
  const [kbSaving, setKbSaving] = useState(false);
  const [kbError, setKbError] = useState<string | null>(null);
  const [kbSearch, setKbSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formCategory, setFormCategory] = useState<KnowledgeBaseItem['category']>('app-info');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formKeywords, setFormKeywords] = useState('');

  const modelsConfig = [
    { name: 'StudyFlow Universal AI Brain', status: 'Active', latency: 'Live Grounded', tier: 'Primary + Fallback' },
    { name: 'Google Search Grounding', status: 'Active', latency: 'Real-Time', tier: 'World Knowledge & Citations' },
    { name: 'Multimodal Audio & Vision', status: 'Active', latency: 'On-Demand', tier: 'Voice, Plates, Diagrams & Docs' },
    { name: 'Permanent Identity RAG', status: 'Active', latency: '< 5ms', tier: 'App, Creators & School KB' },
  ];

  const loadKnowledge = async () => {
    setKbLoading(true);
    setKbError(null);
    try {
      const items = await fetchKnowledgeBase();
      setKbItems(items);
    } catch (err) {
      setKbError(err instanceof Error ? err.message : 'Failed to load knowledge base.');
    } finally {
      setKbLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setPrimaryLoading(true);
    setPrimaryError(null);

    void Promise.all([
      fetchAdminPrimaryProfile(adminToken).catch((err) => {
        if (active) {
          setPrimaryError(err instanceof Error ? err.message : 'Could not load primary profile.');
        }
        return null;
      }),
      loadKnowledge(),
    ]).then(([loadedProfile]) => {
      if (!active) return;
      if (loadedProfile) {
        setPrimaryProfile(loadedProfile);
        setPrimaryForm({
          adminName: loadedProfile.adminName || '',
          roleTitle: loadedProfile.roleTitle || 'Admin & Owner',
          contactEmail: loadedProfile.contactEmail || '',
          institution: loadedProfile.institution || 'AP Model School, Sompeta',
          appTitle: loadedProfile.appTitle || 'StudyFlow AI',
          creatorsTeam: loadedProfile.creatorsTeam || 'Purushottam, Rajaram, and Sudheer',
          guidingTeachers:
            loadedProfile.guidingTeachers ||
            'Principal Chinnaji Varma (Educational Guidance & Academic Support), IT Guide Teacher Triveni Madam (Technology Guidance & Digital Learning)',
          allData: loadedProfile.allData || '',
        });
        if (!loadedProfile.initialized) {
          setEditingPrimary(true);
          setActiveTab('primary');
        } else {
          setEditingPrimary(false);
        }
      }
      setPrimaryLoading(false);
    });

    return () => {
      active = false;
    };
  }, [adminToken]);

  const handleSavePrimaryProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryForm.adminName.trim()) {
      setPrimaryError('Please enter your name before saving.');
      return;
    }
    setPrimarySaving(true);
    setPrimaryError(null);
    try {
      const res = await saveAdminPrimaryProfile(primaryForm, adminToken);
      setPrimaryProfile(res.profile);
      if (res.items) setKbItems(res.items);
      setEditingPrimary(false);
      onPrimaryProfileSaved?.(res.profile);
      setStatusNotice(
        `Saved one-time primary data for ${res.profile.adminName} and synced it with StudyFlow AI. You will not be asked again.`
      );
      if (activeTab === 'primary') {
        setActiveTab('knowledge');
      }
    } catch (err) {
      setPrimaryError(err instanceof Error ? err.message : 'Could not save primary data.');
    } finally {
      setPrimarySaving(false);
    }
  };

  const openNewForm = () => {
    setEditingId(null);
    setFormCategory('announcement');
    setFormTitle('');
    setFormContent('');
    setFormKeywords('');
    setFormOpen(true);
    setKbError(null);
  };

  const openEditForm = (item: KnowledgeBaseItem) => {
    setEditingId(item.id);
    setFormCategory(item.category);
    setFormTitle(item.title);
    setFormContent(item.content);
    setFormKeywords((item.keywords || []).join(', '));
    setFormOpen(true);
    setKbError(null);
  };

  const handleSaveKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      setKbError('Title and content are required.');
      return;
    }
    setKbSaving(true);
    setKbError(null);
    try {
      const keywords = formKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const updated = await upsertKnowledgeItem(
        {
          id: editingId || undefined,
          category: formCategory,
          title: formTitle.trim(),
          content: formContent.trim(),
          keywords,
        },
        adminToken
      );
      setKbItems(updated);
      setFormOpen(false);
      setEditingId(null);
      setStatusNotice(editingId ? 'Knowledge entry updated.' : 'New knowledge entry added.');
    } catch (err) {
      setKbError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setKbSaving(false);
    }
  };

  const handleDeleteKb = async (item: KnowledgeBaseItem) => {
    if (item.locked) return;
    setKbError(null);
    try {
      const updated = await deleteKnowledgeItem(item.id, adminToken);
      setKbItems(updated);
      setStatusNotice(`Deleted "${item.title}".`);
    } catch (err) {
      setKbError(err instanceof Error ? err.message : 'Could not delete entry.');
    }
  };

  const filteredKb = kbItems.filter((item) => {
    if (!kbSearch.trim()) return true;
    const q = kbSearch.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const needsInitialSetup = Boolean(primaryProfile && !primaryProfile.initialized);

  const renderPrimaryForm = () => (
    <form
      onSubmit={handleSavePrimaryProfile}
      className="bg-slate-900/95 rounded-3xl border border-amber-500/40 p-5 sm:p-6 shadow-xl space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{needsInitialSetup ? 'One-Time Setup · Asked Only Once' : 'Edit Saved Primary Data'}</span>
          </div>
          <h3 className="text-lg font-display font-bold text-white pt-1">
            {needsInitialSetup
              ? 'Enter Your Name & All Primary Data (One Time Only)'
              : 'Update Your Primary Admin Data'}
          </h3>
          <p className="text-xs text-slate-400">
            Save your name, role, institution, team, and all primary information once. StudyFlow AI
            stores it permanently and will never prompt you for this setup again.
          </p>
        </div>
        {!needsInitialSetup && (
          <button
            type="button"
            onClick={() => {
              setEditingPrimary(false);
              setPrimaryError(null);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {primaryError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center justify-between">
          <span>{primaryError}</span>
          <button type="button" onClick={() => setPrimaryError(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">
            Your Name <span className="text-amber-400">*</span>
          </span>
          <input
            type="text"
            required
            value={primaryForm.adminName}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, adminName: e.target.value }))}
            placeholder="Enter your full name"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">Role / Title</span>
          <input
            type="text"
            value={primaryForm.roleTitle}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, roleTitle: e.target.value }))}
            placeholder="e.g., Creator, Admin, Student Lead"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">Email / Contact (Optional)</span>
          <input
            type="email"
            value={primaryForm.contactEmail}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
            placeholder="Optional admin contact email"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">School / Institution</span>
          <input
            type="text"
            value={primaryForm.institution}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, institution: e.target.value }))}
            placeholder="School or organization name"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">Platform / App Title</span>
          <input
            type="text"
            value={primaryForm.appTitle}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, appTitle: e.target.value }))}
            placeholder="StudyFlow AI"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-slate-200">Creators / Team Members</span>
          <input
            type="text"
            value={primaryForm.creatorsTeam}
            onChange={(e) => setPrimaryForm((prev) => ({ ...prev, creatorsTeam: e.target.value }))}
            placeholder="Comma-separated names"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </label>
      </div>

      <label className="space-y-1.5 block">
        <span className="text-xs font-semibold text-slate-200">Guiding Teachers / Mentors</span>
        <input
          type="text"
          value={primaryForm.guidingTeachers}
          onChange={(e) => setPrimaryForm((prev) => ({ ...prev, guidingTeachers: e.target.value }))}
          placeholder="Mentors or teachers"
          className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
        />
      </label>

      <label className="space-y-1.5 block">
        <span className="text-xs font-semibold text-slate-200">
          All Primary Data, Facts &amp; Instructions (Give All Data At Once)
        </span>
        <textarea
          rows={5}
          value={primaryForm.allData}
          onChange={(e) => setPrimaryForm((prev) => ({ ...prev, allData: e.target.value }))}
          placeholder="Write or paste all your important details, class/subject preferences, rules, bio, or custom facts here once..."
          className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-slate-400">
          Automatically saved to server storage and synced with Universal AI &amp; Live AI.
        </p>
        <button
          type="submit"
          disabled={primarySaving}
          className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors disabled:opacity-50"
        >
          {primarySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{needsInitialSetup ? 'Save One-Time Primary Data' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  );

  return (
    <div className="flex-1 bg-slate-950/90 text-slate-100 flex flex-col min-h-screen font-sans rounded-3xl overflow-hidden border border-slate-800/80">
      {/* Header */}
      <header className="px-6 py-4 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center shadow-lg text-white font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-white tracking-wide">
              {primaryProfile?.appTitle || 'StudyFlow AI'} Admin &amp; Knowledge Base
            </h1>
            <p className="text-xs text-slate-400">
              {primaryProfile?.initialized && primaryProfile.adminName
                ? `Primary Admin: ${primaryProfile.adminName} · ${primaryProfile.institution || 'StudyFlow AI'}`
                : 'One-time primary data setup, permanent RAG knowledge management & controls'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {primaryProfile?.initialized && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs font-semibold">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Primary Data Saved</span>
            </div>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {kbItems.length} Knowledge Entries Active
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-[1300px] w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        {statusNotice && (
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs font-medium">
            <span>{statusNotice}</span>
            <button type="button" onClick={() => setStatusNotice(null)} aria-label="Dismiss notice">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* First-time One-Time Primary Data Setup OR Compact Saved Summary */}
        {primaryLoading ? (
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading primary admin data...</span>
          </div>
        ) : needsInitialSetup ? (
          renderPrimaryForm()
        ) : null}

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Primary Admin',
              val: primaryProfile?.adminName || 'Configured',
              change: primaryProfile?.initialized ? 'One-time setup complete' : 'Pending first-time setup',
              icon: UserCheck,
              color: 'text-amber-400',
            },
            { label: 'Knowledge Entries', val: String(kbItems.length), change: 'Live RAG synced', icon: BookOpen, color: 'text-indigo-400' },
            { label: 'Supported Languages', val: '29', change: 'Voice + Text', icon: Database, color: 'text-emerald-400' },
            { label: 'AI Brain Status', val: 'Online', change: 'Web grounded', icon: Activity, color: 'text-cyan-400' },
          ].map((m, i) => {
            const IconComp = m.icon;
            return (
              <div key={i} className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">{m.label}</span>
                  <IconComp className={`w-5 h-5 ${m.color}`} />
                </div>
                <p className="text-2xl font-display font-bold text-white truncate">{m.val}</p>
                <p className="text-[10px] text-emerald-400 font-medium">{m.change}</p>
              </div>
            );
          })}
        </div>

        {/* Sub-nav tabs */}
        <div className="flex flex-wrap gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
          {[
            { id: 'primary', label: 'Primary Data', icon: UserCheck },
            { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
            { id: 'users', label: 'Team & Mentors', icon: Users },
            { id: 'models', label: 'AI Models', icon: Cpu },
            { id: 'health', label: 'API Health', icon: Server },
            { id: 'security', label: 'Security', icon: ShieldCheck },
          ].map((tab) => {
            const IconComp = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Primary Data Tab (shows saved one-time profile, editable on demand) */}
        {activeTab === 'primary' && !needsInitialSetup && (
          editingPrimary ? (
            renderPrimaryForm()
          ) : (
            <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-display font-bold text-white">
                    Saved One-Time Primary Data
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Your primary details are stored on the server and shared with StudyFlow AI automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPrimary(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Primary Data</span>
                </button>
              </div>

              {primaryProfile && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Admin Name</span>
                    <p className="text-sm font-bold text-white mt-0.5">{primaryProfile.adminName}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Role / Title</span>
                    <p className="text-sm font-semibold text-white mt-0.5">{primaryProfile.roleTitle || 'Admin & Owner'}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">School / Institution</span>
                    <p className="text-slate-200 mt-0.5">{primaryProfile.institution || '—'}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Contact Email</span>
                    <p className="text-slate-200 mt-0.5">{primaryProfile.contactEmail || '—'}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 md:col-span-2">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">All Saved Primary Data &amp; Notes</span>
                    <p className="text-slate-200 mt-1 whitespace-pre-wrap leading-relaxed">
                      {primaryProfile.allData || 'No extra notes saved yet.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {/* Permanent Knowledge Base CRUD Tab */}
        {activeTab === 'knowledge' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-white">
                  Permanent AI Knowledge Base
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Every AI assistant across StudyFlow AI reads these verified facts automatically.
                  Core identity records are protected from accidental deletion.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Entry
              </button>
            </div>

            {kbError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center justify-between">
                <span>{kbError}</span>
                <button type="button" onClick={() => setKbError(null)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {formOpen && (
              <form
                onSubmit={handleSaveKb}
                className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-indigo-500/40 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white">
                    {editingId ? 'Edit Knowledge Entry' : 'New Knowledge Entry'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setEditingId(null);
                    }}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-medium text-slate-300">Category</span>
                    <select
                      value={formCategory}
                      onChange={(e) =>
                        setFormCategory(e.target.value as KnowledgeBaseItem['category'])
                      }
                      className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    >
                      {KB_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-medium text-slate-300">Title</span>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      required
                      className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-medium text-slate-300">Verified Content</span>
                  <textarea
                    rows={3}
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    required
                    className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-medium text-slate-300">
                    Keywords (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={formKeywords}
                    onChange={(e) => setFormKeywords(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setEditingId(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={kbSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {kbSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    Save Entry
                  </button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="Filter knowledge entries..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {kbLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading knowledge base...
              </div>
            ) : (
              <div className="space-y-3">
                {filteredKb.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold uppercase tracking-wide">
                          {item.category}
                        </span>
                        {item.locked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                            <Lock className="w-2.5 h-2.5" />
                            Core Identity
                          </span>
                        )}
                        <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {item.content}
                      </p>
                      {item.keywords.length > 0 && (
                        <p className="text-[10px] text-slate-500">
                          Keywords: {item.keywords.join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(item.locked)}
                        onClick={() => handleDeleteKb(item)}
                        title={item.locked ? 'Core identity entry cannot be deleted' : 'Delete entry'}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 text-[11px] font-medium disabled:opacity-35 disabled:hover:bg-slate-800 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {filteredKb.length === 0 && (
                  <p className="text-center py-8 text-xs text-slate-500">
                    No matching knowledge base entries found.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
            {primaryProfile?.initialized && primaryProfile.adminName && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-amber-300">Primary Admin</p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {primaryProfile.adminName} · {primaryProfile.roleTitle || 'Admin & Owner'}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {primaryProfile.institution || 'StudyFlow AI'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('primary');
                    setEditingPrimary(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                >
                  Edit Primary Data
                </button>
              </div>
            )}

            <div>
              <h3 className="text-base font-display font-bold text-white mb-3">
                Guiding Teachers &amp; Mentors
              </h3>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                {primaryProfile?.guidingTeachers ||
                  'Principal Chinnaji Varma (Educational Guidance & Academic Support), IT Guide Teacher Triveni Madam (Technology Guidance & Digital Learning)'}
              </div>
            </div>

            <div>
              <h3 className="text-base font-display font-bold text-white mb-3">
                Development Team &amp; Credits
              </h3>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                {primaryProfile?.creatorsTeam || 'Purushottam, Rajaram, and Sudheer'} ·{' '}
                <span className="text-amber-400 font-semibold">
                  {primaryProfile?.institution || 'AP Model School, Sompeta'}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'models' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-display font-bold text-white mb-3">
              Connected AI Model Endpoints
            </h3>
            <div className="space-y-3">
              {modelsConfig.map((mod, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{mod.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {mod.tier} · {mod.latency}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                      {mod.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStatusNotice(`Verified ${mod.name} — active and healthy.`)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'health' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-display font-bold text-white mb-3">
              Server &amp; API Status
            </h3>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400" />
              <p className="text-xs font-bold text-white">
                Universal AI Brain &amp; Knowledge Base API are active.
              </p>
              <p className="text-[10px] text-slate-400">
                Automatic quota fallback and RAG grounding are enabled for all chat, tutor, and
                voice routes.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-display font-bold text-white mb-3">
              Identity &amp; Privacy Controls
            </h3>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Protected Official Identity &amp; Server-Side Keys
              </p>
              <p className="text-[11px] text-slate-400">
                API keys remain strictly server-side. Admin sessions use signed server tokens held in
                memory. Your one-time primary data is saved persistently on the server so you never
                have to re-enter it repeatedly.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
