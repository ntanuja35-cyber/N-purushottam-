import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Globe,
  Landmark,
  Loader2,
  Map as MapIcon,
  MessageSquare,
  Mic,
  RefreshCw,
  Scale,
  Search,
  Send,
  Shield,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import parliamentHeroImg from '../assets/images/india_parliament_hero_1796917842271.jpg';
import constitutionEmblemImg from '../assets/images/india_constitution_emblem_1796917841505.jpg';
import apSecretariatImg from '../assets/images/ap_secretariat_amaravati_1796917842699.jpg';
import civilServicesAcademyImg from '../assets/images/civil_services_academy_1796917842401.jpg';
import {
  ALL_AP_26_DISTRICTS,
  AP_GOVT_DATA,
  BUILTIN_AI_QA_CARDS,
  GOVT_DEPARTMENTS,
  GOVT_QUIZ_QUESTIONS,
  GovtQuizCategory,
  LAST_UPDATED_DATE,
  OFFICER_PROFILES,
  OfficerCategory,
  OFFICIAL_SOURCES,
  POLITICAL_SYSTEM_TOPICS,
  POLITICAL_TIMELINE_EVENTS,
  PUBLIC_LEADER_BIOGRAPHIES,
  PublicLeaderBio,
} from '../data/indiaGovtData';
import { ActiveTab } from '../types/study';
import { LanguageCode } from '../i18n/types';
import { IndiaApMapsSection } from './IndiaApMapsSection';

interface IndiaGovtHubViewProps {
  language: LanguageCode;
  onNavigateTab: (tab: ActiveTab) => void;
}

type HubSectionTab =
  | 'political-system'
  | 'departments'
  | 'officers'
  | 'ap-special'
  | 'biographies'
  | 'quizzes-maps'
  | 'ai-teacher';

interface AiTeacherMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: Array<{ title: string; uri: string }>;
}

export const IndiaGovtHubView: React.FC<IndiaGovtHubViewProps> = ({
  language,
  onNavigateTab,
}) => {
  const [lang, setLang] = useState<'en' | 'te'>(language === 'te' ? 'te' : 'en');
  const [activeSection, setActiveSection] = useState<HubSectionTab>('political-system');
  const [globalQuery, setGlobalQuery] = useState('');

  // Political system expanded card
  const [expandedTopicId, setExpandedTopicId] = useState<string>('president');

  // Departments filter
  const [deptFilter, setDeptFilter] = useState('');

  // Officers filter
  const [officerCat, setOfficerCat] = useState<'all' | OfficerCategory>('all');
  const [officerQuery, setOfficerQuery] = useState('');

  // Biographies filter & drawer
  const [bioGroup, setBioGroup] = useState<'all' | 'current' | 'former' | 'civil-servant'>('all');
  const [selectedBio, setSelectedBio] = useState<PublicLeaderBio | null>(null);

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<'all' | GovtQuizCategory>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Daily GK card index
  const [dailyIndex, setDailyIndex] = useState<number>(() => {
    const day = new Date().getDate();
    return day % GOVT_QUIZ_QUESTIONS.length;
  });
  const [dailySelectedOpt, setDailySelectedOpt] = useState<number | null>(null);

  // AI Teacher state
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiTeacherMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        language === 'te'
          ? 'నమస్కారం! నేను స్టడీ ఫ్లో ఇండియా గవర్నమెంట్ & పాలిటీ AI టీచర్‌ను. ఐఏఎస్, ఐపీఎస్, భారత పార్లమెంట్, రాజ్యాంగం, DEO/MEO లేదా ఆంధ్రప్రదేశ్ పాలన గురించి తెలుగు లేదా ఇంగ్లీష్‌లో ఏదైనా అడగండి.'
          : 'Welcome to the Study Flow India Government & Politics AI Teacher! Ask me anything about the Constitution, Parliament, IAS vs IPS, District Collector, DEO/MEO, Union & Andhra Pradesh governance in English or Telugu.',
    },
  ]);

  // Live Official Govt Update check
  const [liveCheckTopic, setLiveCheckTopic] = useState('Union & Andhra Pradesh Executive Officials');
  const [liveCheckLoading, setLiveCheckLoading] = useState(false);
  const [liveCheckResult, setLiveCheckResult] = useState<{
    summary: string;
    checkedAt: string;
    sources: Array<{ title: string; uri: string }>;
  } | null>(null);
  const [liveCheckError, setLiveCheckError] = useState<string | null>(null);

  // Global search results across sections
  const globalSearchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return null;
    return {
      topics: POLITICAL_SYSTEM_TOPICS.filter(
        (t) =>
          t.titleEn.toLowerCase().includes(q) ||
          t.titleTe.toLowerCase().includes(q) ||
          t.summaryEn.toLowerCase().includes(q)
      ),
      departments: GOVT_DEPARTMENTS.filter(
        (d) =>
          d.nameEn.toLowerCase().includes(q) ||
          d.nameTe.toLowerCase().includes(q) ||
          d.unionMinistryEn.toLowerCase().includes(q) ||
          d.unionMinisterCurrent.toLowerCase().includes(q)
      ),
      officers: OFFICER_PROFILES.filter(
        (o) =>
          o.titleEn.toLowerCase().includes(q) ||
          o.titleTe.toLowerCase().includes(q) ||
          o.shortCode.toLowerCase().includes(q) ||
          o.summaryEn.toLowerCase().includes(q)
      ),
      bios: PUBLIC_LEADER_BIOGRAPHIES.filter(
        (b) =>
          b.fullName.toLowerCase().includes(q) ||
          b.fullNameTe.toLowerCase().includes(q) ||
          b.designationEn.toLowerCase().includes(q)
      ),
      districts: ALL_AP_26_DISTRICTS.filter(
        (d) =>
          d.nameEn.toLowerCase().includes(q) ||
          d.nameTe.toLowerCase().includes(q) ||
          d.hqEn.toLowerCase().includes(q)
      ),
    };
  }, [globalQuery]);

  const filteredDepartments = useMemo(() => {
    const q = deptFilter.trim().toLowerCase();
    if (!q) return GOVT_DEPARTMENTS;
    return GOVT_DEPARTMENTS.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(q) ||
        d.nameTe.toLowerCase().includes(q) ||
        d.unionMinistryEn.toLowerCase().includes(q) ||
        d.unionMinisterCurrent.toLowerCase().includes(q) ||
        d.responsibilitiesEn.some((r) => r.toLowerCase().includes(q))
    );
  }, [deptFilter]);

  const filteredOfficers = useMemo(() => {
    const q = officerQuery.trim().toLowerCase();
    return OFFICER_PROFILES.filter((o) => {
      if (officerCat !== 'all' && o.category !== officerCat) return false;
      if (!q) return true;
      return (
        o.titleEn.toLowerCase().includes(q) ||
        o.titleTe.toLowerCase().includes(q) ||
        o.shortCode.toLowerCase().includes(q) ||
        o.summaryEn.toLowerCase().includes(q) ||
        o.dutiesEn.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [officerCat, officerQuery]);

  const filteredBios = useMemo(() => {
    if (bioGroup === 'all') return PUBLIC_LEADER_BIOGRAPHIES;
    return PUBLIC_LEADER_BIOGRAPHIES.filter((b) => b.group === bioGroup);
  }, [bioGroup]);

  const filteredQuiz = useMemo(() => {
    if (quizCategory === 'all') return GOVT_QUIZ_QUESTIONS;
    return GOVT_QUIZ_QUESTIONS.filter((q) => q.category === quizCategory);
  }, [quizCategory]);

  const quizScore = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of filteredQuiz) {
      if (quizAnswers[q.id] !== undefined) {
        answered += 1;
        if (quizAnswers[q.id] === q.correctIndex) correct += 1;
      }
    }
    return { correct, answered, total: filteredQuiz.length };
  }, [filteredQuiz, quizAnswers]);

  const handleAskAiTeacher = async (customPrompt?: string) => {
    const query = (customPrompt ?? aiInput).trim();
    if (!query || aiLoading) return;
    setActiveSection('ai-teacher');
    if (!customPrompt) setAiInput('');

    const userMsg: AiTeacherMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };
    setAiMessages((prev) => [...prev, userMsg]);
    setAiLoading(true);

    try {
      const resp = await fetch('/api/universal-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          language: lang,
          grade: 'UPSC & Civic Studies',
          moduleContext: 'India Government & Politics Knowledge Hub',
          enableSearch: true,
          speedMode: 'auto',
          history: aiMessages.slice(-6).map((m) => ({
            role: m.role,
            content: m.text,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data?.error) {
        throw new Error(data?.error || 'Unable to get AI Teacher response.');
      }
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: String(data.reply || '').trim() || 'No response generated.',
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
    } catch (err) {
      setAiMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to reach Study Flow AI Teacher right now. Please try again.',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleRunLiveVerification = async () => {
    if (liveCheckLoading) return;
    setLiveCheckLoading(true);
    setLiveCheckError(null);
    try {
      const resp = await fetch('/api/india-govt/live-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: liveCheckTopic,
          language: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || data?.error) {
        throw new Error(data?.error || 'Verification request failed.');
      }
      setLiveCheckResult({
        summary: String(data.summary || ''),
        checkedAt: String(data.checkedAt || new Date().toLocaleDateString()),
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch (err) {
      setLiveCheckError(
        err instanceof Error ? err.message : 'Unable to verify live official records.'
      );
    } finally {
      setLiveCheckLoading(false);
    }
  };

  const navTabs: Array<{
    id: HubSectionTab;
    labelEn: string;
    labelTe: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'political-system', labelEn: 'Political System', labelTe: 'రాజకీయ వ్యవస్థ', icon: Landmark },
    { id: 'departments', labelEn: '15 Departments', labelTe: '15 ప్రభుత్వ శాఖలు', icon: Building2 },
    { id: 'officers', labelEn: 'Officers & Civil Services', labelTe: 'అధికారులు & సివిల్ సర్వీసెస్', icon: Shield },
    { id: 'ap-special', labelEn: 'Andhra Pradesh Special', labelTe: 'ఆంధ్రప్రదేశ్ ప్రత్యేక విభాగం', icon: Compass },
    { id: 'biographies', labelEn: 'Biographies & History', labelTe: 'జీవిత చరిత్రలు', icon: Award },
    { id: 'quizzes-maps', labelEn: 'Maps & Quizzes', labelTe: 'మ్యాప్‌లు & క్విజ్‌లు', icon: MapIcon },
    { id: 'ai-teacher', labelEn: 'Ask AI Teacher', labelTe: 'AI టీచర్‌ను అడగండి', icon: Sparkles },
  ];

  const currentDailyQ = GOVT_QUIZ_QUESTIONS[dailyIndex % GOVT_QUIZ_QUESTIONS.length];

  return (
    <div className="space-y-6 pb-10">
      {/* Tricolour Top Civic Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-white to-emerald-600 dark:via-slate-300" />
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <span>STUDY FLOW AI</span>
                  <span>·</span>
                  <span>{lang === 'te' ? 'భారత & ఏపీ పౌర విజ్ఞాన కేంద్రం' : 'CIVIC & PUBLIC ADMINISTRATION HUB'}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Clock className="h-3 w-3" />
                    Last Updated: {LAST_UPDATED_DATE}
                  </span>
                </div>

                {/* Language Toggle */}
                <div className="inline-flex rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                      lang === 'en'
                        ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('te')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                      lang === 'te'
                        ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    తెలుగు
                  </button>
                </div>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                {lang === 'te'
                  ? 'భారత ప్రభుత్వం, రాజ్యాంగం & ఆంధ్రప్రదేశ్ పరిపాలనా కేంద్రం 🇮🇳'
                  : 'India Government & Politics Knowledge Hub 🇮🇳'}
              </h1>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {lang === 'te'
                  ? 'భారత రాజ్యాంగం, పార్లమెంట్, 15 ప్రభుత్వ శాఖలు, IAS/IPS/DEO/MEO సేవలు, ఆంధ్రప్రదేశ్ 26 జిల్లాల పాలన, నాయకుల జీవిత చరిత్రలు & AI టీచర్ — అధికారిక ప్రభుత్వ మూలాల ఆధారంగా నిష్పక్షపాత విద్యా వేదిక.'
                  : 'Explore India’s Constitution, Parliament, all 15 Government Departments, Civil Services (IAS, IPS, IFoS, IFS, IRS, DEO, MEO), Andhra Pradesh’s 26 districts & welfare governance, verified leader biographies, and interactive maps.'}
              </p>
            </div>

            {/* Global Search + Key Stats */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'శాఖలు, IAS/IPS/DEO, రాజ్యాంగం, ఏపీ జిల్లాలు లేదా నాయకుల పేర్లు వెతకండి...'
                      : 'Search Constitution, 15 Departments, IAS/IPS/DEO/MEO, 26 AP districts, or leaders...'
                  }
                  className="w-full rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/90 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  <strong className="font-mono-tabular text-slate-900 dark:text-white">13</strong>{' '}
                  {lang === 'te' ? 'రాజ్యాంగ అంశాలు' : 'Constitutional Pillars'}
                </span>
                <span>·</span>
                <span>
                  <strong className="font-mono-tabular text-slate-900 dark:text-white">15</strong>{' '}
                  {lang === 'te' ? 'ప్రభుత్వ శాఖలు' : 'Govt Departments'}
                </span>
                <span>·</span>
                <span>
                  <strong className="font-mono-tabular text-slate-900 dark:text-white">16</strong>{' '}
                  {lang === 'te' ? 'అధికారుల ప్రొఫైల్స్' : 'Officer Profiles'}
                </span>
                <span>·</span>
                <span>
                  <strong className="font-mono-tabular text-slate-900 dark:text-white">26</strong>{' '}
                  {lang === 'te' ? 'ఏపీ జిల్లాలు' : 'AP Districts'}
                </span>
                <span>·</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {lang === 'te' ? 'అధికారిక .gov.in మూలాలు' : 'Neutral & Official .gov.in Sourced'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] bg-gradient-to-br from-amber-100 to-emerald-100 dark:from-slate-800 dark:to-slate-900">
            <img
              src={parliamentHeroImg}
              alt="Parliament House of India architectural illustration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex items-end p-5">
              <div className="text-white text-xs space-y-0.5">
                <div className="font-semibold tracking-wide uppercase text-amber-300">
                  {lang === 'te' ? 'సత్యమేవ జయతే · సంసద్ భవన్' : 'Satyameva Jayate · Sansad Bhavan'}
                </div>
                <div className="text-slate-200">
                  {lang === 'te'
                    ? 'నిష్పక్షపాత విద్యా సమాచారం — భారత & ఆంధ్రప్రదేశ్ పౌర పాలన'
                    : 'Verified Civic Education — Republic of India & Andhra Pradesh'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Instant Global Search Results Panel */}
      {globalSearchResults && (
        <section className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'te'
                ? `"${globalQuery}" కోసం శోధన ఫలితాలు`
                : `Instant Search Results for "${globalQuery}"`}
            </h2>
            <button
              type="button"
              onClick={() => setGlobalQuery('')}
              className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
            >
              {lang === 'te' ? 'క్లియర్ చేయి' : 'Clear search'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {globalSearchResults.topics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setExpandedTopicId(t.id);
                  setActiveSection('political-system');
                  setGlobalQuery('');
                }}
                className="text-left rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 hover:border-amber-400 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                  {lang === 'te' ? 'రాజకీయ వ్యవస్థ' : 'Political System'}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {lang === 'te' ? t.titleTe : t.titleEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                  {lang === 'te' ? t.summaryTe : t.summaryEn}
                </div>
              </button>
            ))}

            {globalSearchResults.departments.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDeptFilter(d.nameEn);
                  setActiveSection('departments');
                  setGlobalQuery('');
                }}
                className="text-left rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 hover:border-blue-400 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400">
                  {lang === 'te' ? 'ప్రభుత్వ శాఖ' : 'Department'}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {lang === 'te' ? d.nameTe : d.nameEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {d.unionMinistryEn} · {d.unionMinisterCurrent}
                </div>
              </button>
            ))}

            {globalSearchResults.officers.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setOfficerQuery(o.shortCode);
                  setOfficerCat('all');
                  setActiveSection('officers');
                  setGlobalQuery('');
                }}
                className="text-left rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 hover:border-emerald-400 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                  {lang === 'te' ? o.categoryLabelTe : o.categoryLabelEn}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {lang === 'te' ? o.titleTe : o.titleEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                  {lang === 'te' ? o.summaryTe : o.summaryEn}
                </div>
              </button>
            ))}

            {globalSearchResults.bios.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBio(b);
                  setActiveSection('biographies');
                  setGlobalQuery('');
                }}
                className="text-left rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 hover:border-amber-400 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-purple-700 dark:text-purple-400">
                  {b.status === 'current' ? 'Current Official' : 'Historical / Former'}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {lang === 'te' ? b.fullNameTe : b.fullName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {lang === 'te' ? b.designationTe : b.designationEn}
                </div>
              </button>
            ))}

            {globalSearchResults.districts.map((dist) => (
              <button
                key={dist.id}
                type="button"
                onClick={() => {
                  setActiveSection('ap-special');
                  setGlobalQuery('');
                }}
                className="text-left rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 hover:border-emerald-400 transition-colors"
              >
                <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                  {lang === 'te' ? 'ఆంధ్రప్రదేశ్ జిల్లా' : 'AP District'}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {lang === 'te' ? dist.nameTe : dist.nameEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  HQ: {lang === 'te' ? dist.hqTe : dist.hqEn} · {dist.region}
                </div>
              </button>
            ))}
          </div>

          {globalSearchResults.topics.length === 0 &&
            globalSearchResults.departments.length === 0 &&
            globalSearchResults.officers.length === 0 &&
            globalSearchResults.bios.length === 0 &&
            globalSearchResults.districts.length === 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  {lang === 'te'
                    ? 'ఈ పదానికి నేరుగా కార్డులు కనిపించలేదు. Study Flow AI టీచర్‌ను అడగగలరు:'
                    : 'No exact card matched locally. Ask the Study Flow India Governance AI Teacher directly:'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const q = globalQuery;
                    setGlobalQuery('');
                    handleAskAiTeacher(q);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-3.5 py-1.5 font-semibold"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === 'te' ? 'AI టీచర్‌ను అడగండి' : 'Ask AI Teacher'}
                </button>
              </div>
            )}
        </section>
      )}

      {/* Primary Section Navigation Tabs */}
      <nav
        aria-label="India Government Knowledge Hub Sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
      >
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold border transition-all ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{lang === 'te' ? tab.labelTe : tab.labelEn}</span>
            </button>
          );
        })}
      </nav>

      {/* ======================================================== */}
      {/* 1. INDIAN POLITICAL SYSTEM                               */}
      {/* ======================================================== */}
      {activeSection === 'political-system' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <div className="aspect-[4/3] w-full bg-amber-50 dark:bg-slate-800">
                  <img
                    src={constitutionEmblemImg}
                    alt="Constitution of India and Emblem illustration"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    {lang === 'te' ? 'రాజ్యాంగ అవలోకనం' : 'CONSTITUTIONAL ARCHITECTURE'}
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {lang === 'te'
                      ? 'ప్రజాస్వామ్య భారత మూడు స్తంభాలు'
                      : 'Three Pillars of Indian Democracy'}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'te'
                      ? 'శాసనసభ (పార్లమెంట్ & అసెంబ్లీలు), కార్యనిర్వాహక వర్గం (రాష్ట్రపతి, ప్రధాని, క్యాబినెట్) మరియు స్వతంత్ర న్యాయవ్యవస్థ (సుప్రీంకోర్టు & హైకోర్టులు) సమన్వయంతో పనిచేస్తాయి.'
                      : 'Legislature (Sansad & State Assemblies), Executive (President, Prime Minister, Union & State Cabinets), and Independent Judiciary (Supreme Court & High Courts) operate with checks and balances.'}
                  </p>
                </div>
              </div>

              {/* Topic Selector List */}
              <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-1">
                <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {lang === 'te' ? '13 రాజకీయ వ్యవస్థ అంశాలు' : '13 Political System Modules'}
                </div>
                {POLITICAL_SYSTEM_TOPICS.map((topic, i) => {
                  const selected = expandedTopicId === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setExpandedTopicId(topic.id)}
                      className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                        selected
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="truncate">
                        {i + 1}. {lang === 'te' ? topic.titleTe : topic.titleEn}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Topic Detail + Quick Overview Grid */}
            <div className="lg:col-span-8 space-y-5">
              {POLITICAL_SYSTEM_TOPICS.filter((t) => t.id === expandedTopicId).map((topic) => (
                <article
                  key={topic.id}
                  className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 dark:border-slate-800 pb-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-amber-400">
                        {lang === 'te' ? topic.badgeTe : topic.badgeEn} · {topic.articlesRef}
                      </div>
                      <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {lang === 'te' ? topic.titleTe : topic.titleEn}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === 'te' ? topic.titleEn : topic.titleTe}
                      </p>
                    </div>
                    <a
                      href={topic.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {topic.sourceLabel}
                    </a>
                  </div>

                  {topic.currentOfficeNoteEn && (
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                      {lang === 'te' ? topic.currentOfficeNoteTe : topic.currentOfficeNoteEn}
                    </div>
                  )}

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {lang === 'te' ? topic.summaryTe : topic.summaryEn}
                  </p>

                  <ul className="space-y-2.5">
                    {(lang === 'te' ? topic.pointsTe : topic.pointsEn).map((pt, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleAskAiTeacher(
                          lang === 'te'
                            ? `${topic.titleEn} గురించి విద్యార్థులకు సులభంగా అర్థమయ్యేలా ఉదాహరణలతో వివరించండి.`
                            : `Teach me ${topic.titleEn} (${topic.articlesRef}) clearly step by step for competitive & school exams.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {lang === 'te' ? 'AI టీచర్‌తో వినండి / నేర్చుకోండి' : 'Learn Deeper with AI Teacher'}
                    </button>
                  </div>
                </article>
              ))}

              {/* Compact Interactive Cards for Remaining Topics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {POLITICAL_SYSTEM_TOPICS.filter((t) => t.id !== expandedTopicId).map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setExpandedTopicId(topic.id)}
                    className="text-left rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 hover:border-amber-400 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      <span>{lang === 'te' ? topic.badgeTe : topic.badgeEn}</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {lang === 'te' ? topic.titleTe : topic.titleEn}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {lang === 'te' ? topic.summaryTe : topic.summaryEn}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. ALL 15 GOVERNMENT DEPARTMENTS                         */}
      {/* ======================================================== */}
      {activeSection === 'departments' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? '15 ముఖ్యమైన భారత & రాష్ట్ర ప్రభుత్వ శాఖలు'
                  : 'All 15 Core Government Departments'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'te'
                  ? 'ప్రతి శాఖ బాధ్యతలు, పౌర సేవలు, కేంద్ర మంత్రిత్వ శాఖ & అధికారిక పోర్టల్ లింకులు.'
                  : 'Responsibilities, public citizen services, Union Ministries (verified Dec 2026), AP counterparts, and official .gov.in links.'}
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                placeholder={lang === 'te' ? 'శాఖ లేదా మంత్రి పేరు వెతకండి...' : 'Filter 15 departments...'}
                className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDepartments.map((dept, index) => (
              <article
                key={dept.id}
                className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-amber-400">
                        DEPT {String(index + 1).padStart(2, '0')} · {dept.unionMinisterCurrent}
                      </span>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                        {lang === 'te' ? dept.nameTe : dept.nameEn}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {dept.unionMinistryEn}
                      </p>
                    </div>
                    <Building2 className="h-5 w-5 text-slate-400 shrink-0" />
                  </div>

                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    AP Counterpart: {dept.apCounterpartEn}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {lang === 'te' ? 'ప్రధాన బాధ్యతలు' : 'Key Responsibilities'}
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {(lang === 'te' ? dept.responsibilitiesTe : dept.responsibilitiesEn).map(
                        (item, i) => (
                          <li key={i} className="leading-relaxed">
                            • {item}
                          </li>
                        )
                      )}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {lang === 'te' ? 'పౌర సేవలు' : 'Citizen Services'}
                    </div>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {(lang === 'te' ? dept.citizenServicesTe : dept.citizenServicesEn).map(
                        (svc, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{svc}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 dark:border-slate-800">
                  <a
                    href={dept.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {dept.portalLabel}
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      handleAskAiTeacher(
                        lang === 'te'
                          ? `${dept.nameEn} విభాగం ఎలా పనిచేస్తుంది మరియు విద్యార్థులకు/పౌరులకు దీని వల్ల ఉపయోగాలు ఏమిటి?`
                          : `Explain how the ${dept.nameEn} (${dept.unionMinistryEn}) works, its citizen services, and recruitment pathways.`
                      )
                    }
                    className="text-xs font-semibold text-slate-700 dark:text-amber-300 hover:underline"
                  >
                    {lang === 'te' ? 'AIని అడగండి →' : 'Ask AI →'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. GOVERNMENT OFFICERS & CIVIL SERVICES                  */}
      {/* ======================================================== */}
      {activeSection === 'officers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <div className="lg:col-span-4 aspect-[4/3] overflow-hidden rounded-xl bg-amber-50 dark:bg-slate-800">
              <img
                src={civilServicesAcademyImg}
                alt="Indian Civil Services & Public Administration Desk"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-8 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                UPSC · STATE PSC · DISTRICT & VILLAGE GOVERNANCE
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? 'ప్రభుత్వ అధికారులు & సివిల్ సర్వీసెస్ డైరెక్టరీ'
                  : 'Government Officers & Civil Services Directory'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'te'
                  ? 'అఖిల భారత సర్వీసులు (IAS, IPS, IFoS), కేంద్ర సర్వీసులు (IFS, IRS, IES, IA&AS, రైల్వే), మరియు జిల్లా/మండల/గ్రామ అధికారులు (కలెక్టర్, DEO, MEO, తహసీల్దార్, RDO, మున్సిపల్ కమిషనర్, SP/DSP/SI, ప్రభుత్వ ఉపాధ్యాయులు).'
                  : 'Detailed educational profiles covering All India Services (IAS, IPS, IFoS), Central Services (IFS, IRS, IES, IA&AS, Indian Railway Services), and State/District frontline officers (District Collector, DEO, MEO, RDO, Tahsildar, Municipal Commissioner, SP/DSP/SI, Village/Panchayat Secretaries, Government Teachers).'}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(
                  [
                    { id: 'all', labelEn: 'All Services (16)', labelTe: 'అన్ని సేవలు (16)' },
                    { id: 'all-india', labelEn: 'All India Services (IAS/IPS/IFoS)', labelTe: 'అఖిల భారత సర్వీసులు' },
                    { id: 'central', labelEn: 'Central Services (IFS/IRS/IES/Railway)', labelTe: 'కేంద్ర సర్వీసులు' },
                    { id: 'state-district', labelEn: 'State & District (Collector/DEO/MEO/SP)', labelTe: 'రాష్ట్ర & జిల్లా అధికారులు' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setOfficerCat(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      officerCat === cat.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                        : 'bg-stone-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    {lang === 'te' ? cat.labelTe : cat.labelEn}
                  </button>
                ))}

                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={officerQuery}
                    onChange={(e) => setOfficerQuery(e.target.value)}
                    placeholder={lang === 'te' ? 'IAS, DEO, MEO, SP వెతకండి...' : 'Search IAS, IPS, DEO, MEO, Collector...'}
                    className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOfficers.map((off) => (
              <article
                key={off.id}
                className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-stone-100 dark:border-slate-800 pb-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {lang === 'te' ? off.categoryLabelTe : off.categoryLabelEn} · {off.shortCode}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {lang === 'te' ? off.titleTe : off.titleEn}
                    </h3>
                  </div>
                  <Shield className="h-5 w-5 text-blue-700 dark:text-amber-400 shrink-0" />
                </div>

                <div className="text-xs space-y-1 text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lang === 'te' ? 'ఎంపిక / పరీక్ష:' : 'Recruitment:'}
                    </strong>{' '}
                    {off.recruitmentEn}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lang === 'te' ? 'శిక్షణా కేంద్రం:' : 'Training Academy:'}
                    </strong>{' '}
                    {off.academyEn}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lang === 'te' ? 'హోదా క్రమం:' : 'Hierarchy:'}
                    </strong>{' '}
                    {lang === 'te' ? off.levelTe : off.levelEn}
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lang === 'te' ? off.summaryTe : off.summaryEn}
                </p>

                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {(lang === 'te' ? off.dutiesTe : off.dutiesEn).map((duty, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{duty}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-slate-800 text-xs">
                  <a
                    href={off.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {off.sourceLabel}
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      handleAskAiTeacher(
                        lang === 'te'
                          ? `${off.titleEn} అధికారి ఎలా అవ్వాలి? వారి అధికారాలు మరియు పరీక్షా విధానం వివరించండి.`
                          : `Explain the career path, eligibility, training, and powers of ${off.titleEn}.`
                      )
                    }
                    className="font-semibold text-slate-700 dark:text-amber-300 hover:underline"
                  >
                    {lang === 'te' ? 'ప్రశ్న అడగండి →' : 'Ask AI Tutor →'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. ANDHRA PRADESH GOVERNMENT SPECIAL SECTION             */}
      {/* ======================================================== */}
      {activeSection === 'ap-special' && (
        <div className="space-y-6">
          {/* AP Hero Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto bg-emerald-50 dark:bg-slate-800">
              <img
                src={apSecretariatImg}
                alt="Andhra Pradesh Secretariat Amaravati illustration"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <span>ANDHRA PRADESH STATE GOVERNANCE</span>
                <span>·</span>
                <span>{AP_GOVT_DATA.capitalRegion}</span>
                <span>·</span>
                <span>Updated {AP_GOVT_DATA.lastUpdated}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం, మంత్రివర్గం & 26 జిల్లాల పాలన'
                  : 'Government of Andhra Pradesh · Executive, Cabinet & 26 Districts'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {AP_GOVT_DATA.legislatureSeats}
              </p>

              {/* Current Governor, CM, Deputy CM */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {[AP_GOVT_DATA.governor, AP_GOVT_DATA.chiefMinister, AP_GOVT_DATA.deputyCm].map(
                  (exec) => (
                    <div
                      key={exec.name}
                      className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50/80 dark:bg-slate-800/70 p-3.5 space-y-1"
                    >
                      <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        {lang === 'te' ? exec.titleTe : exec.titleEn}
                      </div>
                      <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {exec.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Since {exec.since}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug pt-0.5">
                        {lang === 'te' ? exec.noteTe : exec.noteEn}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* AP Interactive 26 District Map */}
          <div className="rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <IndiaApMapsSection
              lang={lang}
              initialMode="ap"
              onAskAi={(p) => handleAskAiTeacher(p)}
            />
          </div>

          {/* AP Administrative Hierarchies (Collector, DEO/MEO, Police, Municipal, Sachivalayam) */}
          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'te'
                ? 'ఆంధ్రప్రదేశ్ జిల్లా, విద్యా (DEO/MEO), రెవెన్యూ, పోలీస్ & సచివాలయ పాలనా క్రమం'
                : 'AP State & District Administrative Chains (Collector, DEO/MEO, Police, Municipal & Panchayat)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {AP_GOVT_DATA.adminChains.map((chain) => (
                <div
                  key={chain.wingEn}
                  className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'te' ? chain.wingTe : chain.wingEn}
                    </h4>
                    <a
                      href={chain.portal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {lang === 'te' ? chain.chainTe : chain.chainEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* AP State Cabinet Directory */}
          <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? 'ఆంధ్రప్రదేశ్ క్యాబినెట్ మంత్రులు & కీలక శాఖలు (Current)'
                  : 'Andhra Pradesh State Cabinet Ministers & Key Portfolios (Current)'}
              </h3>
              <a
                href="https://www.ap.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5" /> ap.gov.in
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {AP_GOVT_DATA.cabinetMinisters.map((min) => (
                <div
                  key={min.name}
                  className="rounded-xl border border-stone-100 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/50 p-3 space-y-1"
                >
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {min.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                    {lang === 'te' ? min.portfoliosTe : min.portfoliosEn}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AP Welfare Schemes */}
          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'te'
                ? 'ఆంధ్రప్రదేశ్ ప్రధాన ప్రభుత్వ సంక్షేమ పథకాలు'
                : 'Major Andhra Pradesh Citizen Welfare Initiatives'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {AP_GOVT_DATA.welfareSchemes.map((sch) => (
                <div
                  key={sch.id}
                  className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {sch.departmentEn}
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {lang === 'te' ? sch.nameTe : sch.nameEn}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'te' ? sch.summaryTe : sch.summaryEn}
                    </p>
                  </div>
                  <a
                    href={sch.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> {sch.portalLabel}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. BIOGRAPHIES & POLITICAL HISTORY TIMELINE              */}
      {/* ======================================================== */}
      {activeSection === 'biographies' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? 'రాజ్యాంగ అధినేతలు, చారిత్రక నాయకులు & సివిల్ సర్వెంట్ల జీవిత చరిత్రలు'
                  : 'Verified Biographies: Constitutional Officeholders, Historical Leaders & Civil Servants'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'te'
                  ? 'ప్రస్తుత (Current) మరియు చారిత్రక/మాజీ (Former) హోదాల స్పష్టమైన గుర్తింపుతో ప్రామాణిక వివరాలు.'
                  : 'Clearly distinguishing Current Officeholders from Historical / Former Leaders using verified official government sources.'}
              </p>
            </div>

            <div className="inline-flex flex-wrap rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 p-1 text-xs">
              {(
                [
                  { id: 'all', en: 'All Profiles', te: 'అందరూ' },
                  { id: 'current', en: 'Current Officeholders', te: 'ప్రస్తుత అధినేతలు' },
                  { id: 'former', en: 'Founding & Historical', te: 'చారిత్రక నాయకులు' },
                  { id: 'civil-servant', en: 'Inspiring Civil Servants', te: 'ఆదర్శ సివిల్ సర్వెంట్లు' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBioGroup(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    bioGroup === tab.id
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lang === 'te' ? tab.te : tab.en}
                </button>
              ))}
            </div>
          </div>

          {/* Biography Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBios.map((bio) => (
              <article
                key={bio.id}
                className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <span
                      className={
                        bio.status === 'current'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {bio.status === 'current'
                        ? lang === 'te'
                          ? 'ప్రస్తుత హోదా (Current)'
                          : 'Current Officeholder'
                        : lang === 'te'
                        ? 'చారిత్రక / మాజీ (Former)'
                        : 'Former / Historical'}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">{bio.tenureLabel}</span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {lang === 'te' ? bio.fullNameTe : bio.fullName}
                    </h3>
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                      {lang === 'te' ? bio.designationTe : bio.designationEn}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {lang === 'te' ? bio.shortBioTe : bio.shortBioEn}
                  </p>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <strong className="text-slate-700 dark:text-slate-200">Education:</strong>{' '}
                    {bio.educationEn}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedBio(bio)}
                    className="font-semibold text-slate-900 dark:text-amber-400 hover:underline"
                  >
                    {lang === 'te' ? 'పూర్తి జీవిత చరిత్ర →' : 'Read Full Profile →'}
                  </button>
                  <a
                    href={bio.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {bio.sourceLabel} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {/* Political History Timeline */}
          <div className="rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                1946 – 2026 · CONSTITUTIONAL CHRONOLOGY
              </span>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {lang === 'te'
                  ? 'భారత రాజకీయ & రాజ్యాంగ చరిత్ర కాలక్రమం'
                  : 'Indian Constitutional & Political History Timeline'}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {POLITICAL_TIMELINE_EVENTS.map((ev) => (
                <div
                  key={ev.year}
                  className="rounded-2xl border border-stone-100 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/50 p-4 space-y-1"
                >
                  <div className="font-mono-tabular text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {ev.year}
                  </div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {lang === 'te' ? ev.titleTe : ev.titleEn}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'te' ? ev.detailTe : ev.detailEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. INTERACTIVE MAPS, DAILY GK & QUIZZES                  */}
      {/* ======================================================== */}
      {activeSection === 'quizzes-maps' && (
        <div className="space-y-6">
          {/* Interactive India & AP Maps */}
          <div className="rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <IndiaApMapsSection
              lang={lang}
              initialMode="india"
              onAskAi={(p) => handleAskAiTeacher(p)}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Daily GK Question Card */}
            <div className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-slate-700 bg-gradient-to-br from-amber-50/80 to-white dark:from-slate-900 dark:to-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {lang === 'te' ? 'రోజువారీ పౌర GK ప్రశ్న' : 'DAILY CIVICS GK QUESTION'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDailyIndex((prev) => (prev + 1) % GOVT_QUIZ_QUESTIONS.length);
                    setDailySelectedOpt(null);
                  }}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  <RefreshCw className="h-3 w-3" /> {lang === 'te' ? 'తదుపరి' : 'Next'}
                </button>
              </div>

              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                {lang === 'te' ? currentDailyQ.questionTe : currentDailyQ.questionEn}
              </h3>

              <div className="space-y-2">
                {(lang === 'te' ? currentDailyQ.optionsTe : currentDailyQ.optionsEn).map(
                  (opt, idx) => {
                    const chosen = dailySelectedOpt === idx;
                    const isCorrect = idx === currentDailyQ.correctIndex;
                    const showResult = dailySelectedOpt !== null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDailySelectedOpt(idx)}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                          showResult && isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                            : showResult && chosen && !isCorrect
                            ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200'
                            : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  }
                )}
              </div>

              {dailySelectedOpt !== null && (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lang === 'te' ? currentDailyQ.explanationTe : currentDailyQ.explanationEn}
                </div>
              )}
            </div>

            {/* Interactive Multi-Category Quiz Arena */}
            <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {lang === 'te'
                      ? 'ప్రభుత్వ పాలన, IAS/IPS & రాజ్యాంగ క్విజ్'
                      : 'Government GK, IAS/IPS & Indian Constitution Quiz'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Score:{' '}
                    <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
                      {quizScore.correct} / {quizScore.total}
                    </strong>{' '}
                    ({quizScore.answered} answered)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', en: 'All', te: 'అన్నీ' },
                      { id: 'constitution', en: 'Constitution', te: 'రాజ్యాంగం' },
                      { id: 'ias-ips', en: 'IAS & IPS', te: 'IAS & IPS' },
                      { id: 'govt-gk', en: 'Govt GK', te: 'ప్రభుత్వ GK' },
                      { id: 'ap-govt', en: 'AP Admin', te: 'ఏపీ పాలన' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setQuizCategory(cat.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                        quizCategory === cat.id
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                          : 'border-stone-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lang === 'te' ? cat.te : cat.en}
                    </button>
                  ))}
                  {Object.keys(quizAnswers).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuizAnswers({})}
                      className="px-2.5 py-1 text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
                {filteredQuiz.map((q, qIdx) => {
                  const selected = quizAnswers[q.id];
                  const isAnswered = selected !== undefined;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-stone-200 dark:border-slate-700 p-4 space-y-2.5"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {qIdx + 1}. {lang === 'te' ? q.questionTe : q.questionEn}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(lang === 'te' ? q.optionsTe : q.optionsEn).map((opt, oIdx) => {
                          const isCorrect = oIdx === q.correctIndex;
                          const isSelected = selected === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className={`flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                                isAnswered && isCorrect
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                                  : isAnswered && isSelected && !isCorrect
                                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200'
                                  : 'border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                              }`}
                            >
                              <span>{opt}</span>
                              {isAnswered && isCorrect && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              )}
                              {isAnswered && isSelected && !isCorrect && (
                                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {isAnswered && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 bg-stone-50 dark:bg-slate-800/70 rounded-lg p-2.5">
                          {lang === 'te' ? q.explanationTe : q.explanationEn}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7. AI TEACHER, LIVE VERIFICATION & QUICK Q&A             */}
      {/* ======================================================== */}
      {activeSection === 'ai-teacher' && (
        <div className="space-y-6">
          {/* Quick Verified Civics Q&A Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BUILTIN_AI_QA_CARDS.map((qa) => (
              <div
                key={qa.id}
                className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {qa.tag}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {lang === 'te' ? qa.questionTe : qa.questionEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'te' ? qa.answerTe : qa.answerEn}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleAskAiTeacher(lang === 'te' ? qa.questionTe : qa.questionEn)
                  }
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline pt-1 inline-flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3" />
                  {lang === 'te' ? 'ఇంకా వివరంగా అడగండి' : 'Expand with AI Teacher'}
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Inline India Polity & Administration AI Chat */}
            <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {lang === 'te'
                      ? 'స్టడీ ఫ్లో ఇండియా పాలిటీ AI టీచర్ (EN & తెలుగు)'
                      : 'Study Flow India Government AI Teacher (English & Telugu)'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'te'
                      ? 'Study Flow AI చాట్‌బాట్ మరియు లైవ్ AI వాయిస్ టీచర్‌తో అనుసంధానించబడింది.'
                      : 'Connected to Study Flow AI, Google Search Grounding & Live AI Voice Tutor.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('study-flow-ai')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Study Flow AI
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('live-ai')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <Mic className="h-3.5 w-3.5" /> Live AI Voice
                  </button>
                </div>
              </div>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {aiMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950 ml-8'
                        : 'bg-stone-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 mr-8 border border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-stone-200 dark:border-slate-700 flex flex-wrap gap-2">
                        {msg.sources.slice(0, 4).map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" /> {src.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {aiLoading && (
                  <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {lang === 'te' ? 'సమాధానం సిద్ధమవుతోంది...' : 'Thinking & checking verified sources...'}
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAiTeacher();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'ఉదా: IAS మరియు IPS మధ్య తేడా ఏమిటి? / DEO విధులు ఏమిటి?'
                      : 'Ask e.g. "What is the difference between IAS and IPS?" or "Who is DEO and MEO?"'
                  }
                  className="flex-1 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !aiInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {lang === 'te' ? 'పంపండి' : 'Ask'}
                </button>
              </form>
            </div>

            {/* Live Official Portal Verification Tool */}
            <div className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                <Globe className="h-4 w-4" />
                {lang === 'te' ? 'అధికారిక సమాచార తనిఖీ' : 'LIVE OFFICIAL PORTAL CHECK'}
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {lang === 'te'
                  ? 'తాజా ప్రభుత్వ హోదాలు & శాఖల తనిఖీ'
                  : 'Verify Latest Officeholders via Official Search'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'te'
                  ? 'ప్రస్తుత రాష్ట్రపతి, ప్రధానమంత్రి, కేంద్ర మంత్రులు లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ హోదాలను వెబ్ శోధన ద్వారా సరిచూసుకోండి.'
                  : 'Run a live grounded check against official .gov.in & news sources for current Union or Andhra Pradesh ministers and officeholders.'}
              </p>

              <select
                value={liveCheckTopic}
                onChange={(e) => setLiveCheckTopic(e.target.value)}
                className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Union & Andhra Pradesh Executive Officials">
                  President, VP, PM, AP Governor & AP CM
                </option>
                <option value="Union Cabinet Ministers of India">
                  Union Cabinet Ministers (Home, Education, Finance, Defence)
                </option>
                <option value="Andhra Pradesh State Cabinet & Welfare Schemes">
                  Andhra Pradesh Cabinet & Welfare Schemes
                </option>
                <option value="UPSC Civil Services & All India Services">
                  UPSC Civil Services Examination Updates
                </option>
              </select>

              <button
                type="button"
                onClick={handleRunLiveVerification}
                disabled={liveCheckLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 px-3 text-xs font-semibold disabled:opacity-60"
              >
                {liveCheckLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {lang === 'te' ? 'తాజా సమాచారం తనిఖీ చేయి' : 'Check Live Official Status'}
              </button>

              {liveCheckError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-200">
                  {liveCheckError}
                </div>
              )}

              {liveCheckResult && (
                <div className="rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 p-3 space-y-2 text-xs">
                  <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Verified · {liveCheckResult.checkedAt}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {liveCheckResult.summary}
                  </p>
                  {liveCheckResult.sources.length > 0 && (
                    <div className="pt-1 border-t border-stone-200 dark:border-slate-700 flex flex-wrap gap-2">
                      {liveCheckResult.sources.slice(0, 3).map((s, idx) => (
                        <a
                          key={idx}
                          href={s.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" /> {s.title}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Official Source References Footer */}
      <footer className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            <Scale className="h-4 w-4 text-amber-600" />
            <span>
              {lang === 'te'
                ? 'అధికారిక ప్రభుత్వ మూలాలు & నిష్పక్షపాత విద్యా సూచన'
                : 'Official Government Source References & Educational Neutrality'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Last Updated: {LAST_UPDATED_DATE}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {lang === 'te'
            ? 'ఈ విభాగం విద్యార్థులు మరియు పౌరుల అవగాహన కోసం రాజకీయంగా తటస్థంగా రూపొందించబడింది. ప్రస్తుత మరియు మాజీ ప్రజాప్రతినిధుల సమాచారం భారత & ఆంధ్రప్రదేశ్ అధికారిక .gov.in పోర్టల్స్ నుండి తీసుకోబడింది.'
            : 'Presented strictly for civic education in a politically neutral tone, distinguishing current officeholders from historical figures and citing official Government of India and Government of Andhra Pradesh portals.'}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
          {OFFICIAL_SOURCES.map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              title={lang === 'te' ? src.descriptionTe : src.descriptionEn}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              {src.label}
            </a>
          ))}
        </div>
      </footer>

      {/* Biography Detail Modal */}
      {selectedBio && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedBio(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 dark:border-slate-800 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {selectedBio.status === 'current' ? 'Current Officeholder' : 'Former / Historical'} ·{' '}
                  {selectedBio.departmentOrService} · {selectedBio.tenureLabel}
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {lang === 'te' ? selectedBio.fullNameTe : selectedBio.fullName}
                </h3>
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                  {lang === 'te' ? selectedBio.designationTe : selectedBio.designationEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBio(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>{lang === 'te' ? selectedBio.shortBioTe : selectedBio.shortBioEn}</p>

              <div className="rounded-xl bg-stone-50 dark:bg-slate-800/70 p-3.5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Documented Education
                </div>
                <p className="text-xs">{selectedBio.educationEn}</p>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-slate-800/70 p-3.5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Career Journey
                </div>
                <p className="text-xs">{selectedBio.careerJourneyEn}</p>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Major Achievements & Contributions
                </div>
                <ul className="space-y-1 text-xs">
                  {[...selectedBio.achievementsEn, ...selectedBio.publicContributionsEn].map(
                    (a, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{a}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Official Responsibilities / Educational Facts
                </div>
                <ul className="space-y-1 text-xs">
                  {selectedBio.responsibilitiesOrFactsEn.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-slate-800 text-xs">
              <a
                href={selectedBio.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Source: {selectedBio.sourceLabel}
              </a>
              <button
                type="button"
                onClick={() => {
                  const name = selectedBio.fullName;
                  setSelectedBio(null);
                  handleAskAiTeacher(
                    lang === 'te'
                      ? `${name} జీవిత చరిత్ర, విద్య మరియు ప్రజా సేవ గురించి విద్యార్థుల కోసం వివరించండి.`
                      : `Share key educational lessons from the biography and public service of ${name}.`
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-3.5 py-1.5 font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" /> Ask AI Teacher
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
