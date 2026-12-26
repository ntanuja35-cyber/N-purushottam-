import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  BookmarkPlus,
  Briefcase,
  Check,
  Copy,
  Download,
  FileText,
  Globe,
  Hash,
  History,
  Lightbulb,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import {
  BUSINESS_CATEGORIES,
  BUSINESS_TOOLS_LIST,
  BusinessPitchInput,
  BusinessToolId,
  BusinessToolOutput,
  formatFullPitchAsText,
  generateBusinessPitchApi,
  GeneratedBusinessPitch,
  GeneratedPitchTags,
  generatePitchTagsApi,
  loadSavedPitches,
  PitchLanguage,
  PitchTagCategories,
  runBusinessToolApi,
  SavedPitchRecord,
  savePitchRecords,
  TAG_CATEGORY_META,
} from '../services/businessPitchService';

interface BusinessPitchGeneratorViewProps {
  language: LanguageCode;
  accentHex?: string;
  onSaveAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

const DEFAULT_INPUT: BusinessPitchInput = {
  businessName: '',
  appName: '',
  businessIdea: '',
  description: '',
  targetCustomers: '',
  category: BUSINESS_CATEGORIES[0],
  mainProblem: '',
  uniqueFeatures: '',
  language: 'en',
};

function toPitchLang(lang: LanguageCode): PitchLanguage {
  if (lang === 'te') return 'te';
  if (lang === 'hi') return 'hi';
  return 'en';
}

function escapeHtmlSafe(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const BusinessPitchGeneratorView: React.FC<BusinessPitchGeneratorViewProps> = ({
  language,
  accentHex = '#059669',
  onSaveAsNote,
}) => {
  const [input, setInput] = useState<BusinessPitchInput>(() => ({
    ...DEFAULT_INPUT,
    language: toPitchLang(language),
  }));
  const [customCategory, setCustomCategory] = useState('');

  // Generation state
  const [pitch, setPitch] = useState<GeneratedBusinessPitch | null>(null);
  const [tags, setTags] = useState<GeneratedPitchTags | null>(null);
  const [activeTool, setActiveTool] = useState<BusinessToolId>('business-names');
  const [toolOutput, setToolOutput] = useState<BusinessToolOutput | null>(null);

  const [loadingPitch, setLoadingPitch] = useState(false);
  const [loadingTags, setLoadingTags] = useState(false);
  const [loadingTool, setLoadingTool] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Interactive UI controls
  const [activeTagFilter, setActiveTagFilter] = useState<'all' | keyof PitchTagCategories>('all');
  const [newCustomTag, setNewCustomTag] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<SavedPitchRecord[]>(() =>
    loadSavedPitches()
  );
  const [showHistory, setShowHistory] = useState(false);
  const [showDetailsFields, setShowDetailsFields] = useState(true);

  useEffect(() => {
    setInput((prev) => ({
      ...prev,
      language: toPitchLang(language),
    }));
  }, [language]);

  const effectiveInput: BusinessPitchInput = useMemo(
    () => ({
      ...input,
      category:
        input.category === 'Other / Custom'
          ? customCategory.trim() || 'Startup & Innovation'
          : input.category,
    }),
    [input, customCategory]
  );

  const hasMinimalIdea = Boolean(
    effectiveInput.businessIdea.trim() ||
      effectiveInput.description.trim() ||
      effectiveInput.businessName.trim() ||
      effectiveInput.appName.trim()
  );

  const persistSnapshot = (
    nextPitch: GeneratedBusinessPitch | null,
    nextTags: GeneratedPitchTags | null
  ) => {
    if (!nextPitch && !nextTags) return;
    const record: SavedPitchRecord = {
      id: `pitch-${Date.now()}`,
      input: effectiveInput,
      pitch: nextPitch,
      tags: nextTags,
      savedAt: new Date().toISOString(),
    };
    setHistoryRecords((prev) => {
      const updated = [record, ...prev].slice(0, 12);
      savePitchRecords(updated);
      return updated;
    });
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      setErrorMsg('Clipboard permission denied. Select the text manually to copy.');
    }
  };

  const handleGeneratePitch = async () => {
    if (!hasMinimalIdea) {
      setErrorMsg('Please enter your business idea, product name, or description first.');
      return;
    }
    setErrorMsg(null);
    setSavedNotice(false);
    setLoadingPitch(true);
    try {
      const res = await generateBusinessPitchApi(effectiveInput);
      setPitch(res.pitch);
      persistSnapshot(res.pitch, tags);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate business pitch.');
    } finally {
      setLoadingPitch(false);
    }
  };

  const handleGenerateTags = async () => {
    if (!hasMinimalIdea) {
      setErrorMsg('Please enter your business or app idea before generating pitch tags.');
      return;
    }
    setErrorMsg(null);
    setLoadingTags(true);
    try {
      const res = await generatePitchTagsApi(effectiveInput);
      setTags(res);
      setActiveTagFilter('all');
      persistSnapshot(pitch, res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate pitch tags.');
    } finally {
      setLoadingTags(false);
    }
  };

  const handleOneClickGenerateAll = async () => {
    if (!hasMinimalIdea) {
      setErrorMsg('Enter your business or application idea to generate both pitch and tags.');
      return;
    }
    setErrorMsg(null);
    setSavedNotice(false);
    setLoadingPitch(true);
    setLoadingTags(true);
    const [pitchResult, tagsResult] = await Promise.allSettled([
      generateBusinessPitchApi(effectiveInput),
      generatePitchTagsApi(effectiveInput),
    ]);
    let latestPitch = pitch;
    let latestTags = tags;
    const errors: string[] = [];

    if (pitchResult.status === 'fulfilled') {
      latestPitch = pitchResult.value.pitch;
      setPitch(latestPitch);
    } else {
      errors.push(pitchResult.reason instanceof Error ? pitchResult.reason.message : 'Pitch failed.');
    }

    if (tagsResult.status === 'fulfilled') {
      latestTags = tagsResult.value;
      setTags(latestTags);
      setActiveTagFilter('all');
    } else {
      errors.push(tagsResult.reason instanceof Error ? tagsResult.reason.message : 'Tags failed.');
    }

    if (errors.length > 0) setErrorMsg(errors.join(' '));
    if (latestPitch || latestTags) persistSnapshot(latestPitch, latestTags);
    setLoadingPitch(false);
    setLoadingTags(false);
  };

  const handleRunTool = async (toolId: BusinessToolId = activeTool) => {
    setActiveTool(toolId);
    if (!hasMinimalIdea) {
      setErrorMsg('Enter your business or app idea first to run this business tool.');
      return;
    }
    setErrorMsg(null);
    setLoadingTool(true);
    try {
      const res = await runBusinessToolApi(toolId, effectiveInput);
      setToolOutput(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to run business tool.');
    } finally {
      setLoadingTool(false);
    }
  };

  const updatePitchField = <K extends keyof GeneratedBusinessPitch>(
    key: K,
    value: GeneratedBusinessPitch[K]
  ) => {
    setPitch((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const visibleTags = useMemo(() => {
    if (!tags) return [];
    if (activeTagFilter === 'all') return tags.allTags;
    return tags.categories[activeTagFilter] || [];
  }, [tags, activeTagFilter]);

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newCustomTag.trim();
    if (!raw || !tags) return;
    const exists = tags.allTags.some(
      (t) => t.replace(/^#+/, '').toLowerCase() === raw.replace(/^#+/, '').toLowerCase()
    );
    if (exists) {
      setNewCustomTag('');
      return;
    }
    setTags({
      ...tags,
      allTags: [...tags.allTags, raw],
      categories: {
        ...tags.categories,
        businessTags:
          activeTagFilter === 'all'
            ? [...tags.categories.businessTags, raw]
            : tags.categories.businessTags,
        ...(activeTagFilter !== 'all'
          ? { [activeTagFilter]: [...tags.categories[activeTagFilter], raw] }
          : {}),
      },
    });
    setNewCustomTag('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!tags) return;
    const updatedCategories = { ...tags.categories };
    (Object.keys(updatedCategories) as Array<keyof PitchTagCategories>).forEach((k) => {
      updatedCategories[k] = updatedCategories[k].filter((t) => t !== tagToRemove);
    });
    setTags({
      ...tags,
      allTags: tags.allTags.filter((t) => t !== tagToRemove),
      categories: updatedCategories,
    });
  };

  const handleDownloadPdf = () => {
    const fullText = formatFullPitchAsText(effectiveInput, pitch, tags, toolOutput);
    if (!fullText.trim()) {
      setErrorMsg('Generate a business pitch, tags, or tool output before exporting to PDF.');
      return;
    }

    // Standard PDF fonts don't support Telugu/Hindi Unicode glyphs; use clean hidden print iframe for Indic scripts
    const hasNonLatin = /[\u0900-\u097F\u0C00-\u0C7F]/.test(fullText);
    if (hasNonLatin) {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        const htmlLines = fullText
          .split('\n\n')
          .map((block) => {
            if (block.startsWith('## ')) {
              return `<h2 style="margin:18px 0 6px;font-size:15px;color:#0f172a;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">${escapeHtmlSafe(block.slice(3))}</h2>`;
            }
            if (block.startsWith('# ')) {
              return `<h1 style="margin:0 0 10px;font-size:20px;color:#059669;">${escapeHtmlSafe(block.slice(2))}</h1>`;
            }
            if (block.startsWith('### ')) {
              return `<h3 style="margin:12px 0 4px;font-size:13px;color:#1e293b;">${escapeHtmlSafe(block.slice(4))}</h3>`;
            }
            return `<p style="margin:6px 0;font-size:12px;line-height:1.65;color:#334155;white-space:pre-wrap;">${escapeHtmlSafe(block)}</p>`;
          })
          .join('');
        doc.open();
        doc.write(
          `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${escapeHtmlSafe(
            effectiveInput.businessName || effectiveInput.appName || 'Business Pitch'
          )}</title></head><body style="font-family:system-ui,-apple-system,sans-serif;padding:28px;max-width:780px;margin:0 auto;">${htmlLines}</body></html>`
        );
        doc.close();
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      }
      window.setTimeout(() => iframe.remove(), 1200);
      return;
    }

    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 44;
    const maxW = pageW - margin * 2;
    let y = margin;

    const addText = (text: string, size: number, bold: boolean, color: [number, number, number]) => {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.setFontSize(size);
      pdf.setTextColor(color[0], color[1], color[2]);
      const lines = pdf.splitTextToSize(text, maxW) as string[];
      for (const line of lines) {
        if (y > pageH - margin) {
          pdf.addPage();
          y = margin;
        }
        pdf.text(line, margin, y);
        y += size * 1.42;
      }
    };

    const headingTitle =
      pitch?.title || effectiveInput.appName || effectiveInput.businessName || 'Business Pitch Deck';
    addText(headingTitle, 18, true, [5, 150, 105]);
    y += 4;
    addText(
      `Generated by StudyFlow AI · ${effectiveInput.category} · ${new Date().toLocaleDateString()}`,
      9.5,
      false,
      [100, 116, 139]
    );
    y += 14;

    const drawSection = (heading: string, body: string) => {
      if (!body.trim()) return;
      if (y > pageH - margin - 40) {
        pdf.addPage();
        y = margin;
      }
      addText(heading, 12, true, [15, 23, 42]);
      y += 2;
      addText(body, 10.5, false, [51, 65, 85]);
      y += 10;
    };

    if (pitch) {
      drawSection('Professional Business Pitch', pitch.professionalPitch);
      drawSection('Short Elevator Pitch', pitch.elevatorPitch);
      drawSection('Detailed Business Description', pitch.detailedDescription);
      drawSection('Business Introduction', pitch.businessIntroduction);
      drawSection('Problem Statement', pitch.problemStatement);
      drawSection('Proposed Solution', pitch.proposedSolution);
      drawSection('Unique Selling Proposition (USP)', pitch.uniqueSellingProposition);
      drawSection('Target Audience', pitch.targetAudience);
      drawSection(
        'Main Features',
        pitch.mainFeatures.map((f) => `• ${f}`).join('\n')
      );
      drawSection(
        'Benefits & Advantages',
        pitch.benefitsAndAdvantages.map((b) => `• ${b}`).join('\n')
      );
      drawSection('Future Development Opportunities', pitch.futureDevelopment);
      drawSection('Closing Statement', pitch.closingStatement);
    }

    if (tags && tags.allTags.length > 0) {
      drawSection(`Pitch Tags & Hashtags (${tags.allTags.length})`, tags.allTags.join('  '));
    }

    if (toolOutput) {
      drawSection(
        toolOutput.title,
        toolOutput.items.map((it) => `${it.heading}\n${it.content}`).join('\n\n')
      );
    }

    const fileSlug = (effectiveInput.appName || effectiveInput.businessName || 'business-pitch')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    pdf.save(`${fileSlug || 'business-pitch'}.pdf`);
  };

  const handleSaveToStudyNotes = () => {
    if (!onSaveAsNote) return;
    const body = formatFullPitchAsText(effectiveInput, pitch, tags, toolOutput);
    if (!body.trim()) return;
    onSaveAsNote({
      title: pitch?.title || `Business Pitch: ${effectiveInput.appName || effectiveInput.businessName || 'Startup'}`,
      subject: 'Entrepreneurship & Pitch',
      cues: effectiveInput.category,
      body,
      summary: pitch?.elevatorPitch || body.slice(0, 220),
    });
    setSavedNotice(true);
  };

  const anyOutput = Boolean(pitch || tags || toolOutput);
  const activeToolMeta = BUSINESS_TOOLS_LIST.find((t) => t.id === activeTool) || BUSINESS_TOOLS_LIST[0];

  const pitchTextSections: Array<{
    key: keyof Omit<GeneratedBusinessPitch, 'title' | 'mainFeatures' | 'benefitsAndAdvantages'>;
    label: string;
    rows: number;
  }> = [
    { key: 'professionalPitch', label: 'Professional Business Pitch', rows: 4 },
    { key: 'elevatorPitch', label: 'Short Elevator Pitch (30s)', rows: 2 },
    { key: 'detailedDescription', label: 'Detailed Business Description', rows: 3 },
    { key: 'businessIntroduction', label: 'Business Introduction', rows: 2 },
    { key: 'problemStatement', label: 'Problem Statement', rows: 3 },
    { key: 'proposedSolution', label: 'Proposed Solution', rows: 3 },
    { key: 'uniqueSellingProposition', label: 'Unique Selling Proposition (USP)', rows: 2 },
    { key: 'targetAudience', label: 'Target Audience', rows: 2 },
    { key: 'futureDevelopment', label: 'Future Development Opportunities', rows: 3 },
    { key: 'closingStatement', label: 'Closing Statement', rows: 2 },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Top Controls Bar */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span
              className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: accentHex }}
            >
              <Briefcase className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
                AI Business Pitch &amp; Tag Generator
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Enter a single sentence or full startup details to generate investor-ready pitches,
                10–30 tailored hashtags, slogans, proposals, and slide outlines powered by Gemini AI.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <select
                aria-label="Output language"
                value={input.language}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, language: e.target.value as PitchLanguage }))
                }
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <History className="w-3.5 h-3.5" />
              <span className="tabular-nums">Saved ({historyRecords.length})</span>
            </button>
          </div>
        </div>

        {/* Saved Pitches Quick Strip */}
        {showHistory && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Recent Saved Pitches
              </span>
              <button
                type="button"
                aria-label="Close saved history"
                onClick={() => setShowHistory(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {historyRecords.length === 0 ? (
              <p className="text-xs text-slate-500">
                Generated pitches are saved automatically on this device.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {historyRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInput(rec.input);
                        setPitch(rec.pitch);
                        setTags(rec.tags);
                        setShowHistory(false);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {rec.pitch?.title || rec.input.appName || rec.input.businessName || 'Untitled Pitch'}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {rec.input.language.toUpperCase()} ·{' '}
                        {new Date(rec.savedAt).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete saved pitch"
                      onClick={() => {
                        const updated = historyRecords.filter((item) => item.id !== rec.id);
                        setHistoryRecords(updated);
                        savePitchRecords(updated);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Business Idea Input Section */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Business Name
              </span>
              <input
                type="text"
                value={input.businessName}
                onChange={(e) => setInput((p) => ({ ...p, businessName: e.target.value }))}
                placeholder="e.g. StudyFlow Technologies"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Application / Product Name
              </span>
              <input
                type="text"
                value={input.appName}
                onChange={(e) => setInput((p) => ({ ...p, appName: e.target.value }))}
                placeholder="e.g. Study Flow AI"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Business Category
              </span>
              <select
                value={input.category}
                onChange={(e) => setInput((p) => ({ ...p, category: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {input.category === 'Other / Custom' && (
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Enter your custom business category..."
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
            />
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Business / Application Idea (One sentence or full description)
            </span>
            <textarea
              rows={3}
              value={input.businessIdea}
              onChange={(e) => setInput((p) => ({ ...p, businessIdea: e.target.value }))}
              placeholder="Example: My application helps students learn difficult subjects using AI tutors, voice learning, flashcards, educational games, and exam preparation."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 resize-y"
            />
          </label>

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => setShowDetailsFields((v) => !v)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
            >
              {showDetailsFields ? 'Hide optional details' : 'Add optional details (audience, problem, features)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setInput({ ...DEFAULT_INPUT, language: input.language });
                setCustomCategory('');
                setErrorMsg(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              Clear inputs
            </button>
          </div>

          {showDetailsFields && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Product or Service Description
                </span>
                <textarea
                  rows={2}
                  value={input.description}
                  onChange={(e) => setInput((p) => ({ ...p, description: e.target.value }))}
                  placeholder="How does it work day to day for customers?"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 resize-y"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target Customers
                </span>
                <textarea
                  rows={2}
                  value={input.targetCustomers}
                  onChange={(e) => setInput((p) => ({ ...p, targetCustomers: e.target.value }))}
                  placeholder="e.g. School & college students, teachers, young founders"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 resize-y"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Main Problem Being Solved
                </span>
                <textarea
                  rows={2}
                  value={input.mainProblem}
                  onChange={(e) => setInput((p) => ({ ...p, mainProblem: e.target.value }))}
                  placeholder="What frustration or gap exists today?"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 resize-y"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Unique Features &amp; Benefits
                </span>
                <textarea
                  rows={2}
                  value={input.uniqueFeatures}
                  onChange={(e) => setInput((p) => ({ ...p, uniqueFeatures: e.target.value }))}
                  placeholder="What makes your solution better or different?"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 resize-y"
                />
              </label>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={loadingPitch || loadingTags}
              onClick={() => void handleOneClickGenerateAll()}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-white text-xs sm:text-sm font-bold shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
              style={{ backgroundColor: accentHex }}
            >
              {loadingPitch && loadingTags ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Generate Pitch + Tags</span>
            </button>

            <button
              type="button"
              disabled={loadingPitch}
              onClick={() => void handleGeneratePitch()}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loadingPitch ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>Generate Business Pitch</span>
            </button>

            <button
              type="button"
              disabled={loadingTags}
              onClick={() => void handleGenerateTags()}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loadingTags ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Hash className="w-3.5 h-3.5" />
              )}
              <span>Generate Pitch Tags</span>
            </button>

            {anyOutput && (
              <>
                <button
                  type="button"
                  disabled={loadingPitch || loadingTags}
                  onClick={() => void handleOneClickGenerateAll()}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void copyText('all', formatFullPitchAsText(effectiveInput, pitch, tags, toolOutput))
                  }
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'all' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'all' ? 'Copied All' : 'Copy All'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>

                {onSaveAsNote && (
                  <button
                    type="button"
                    onClick={handleSaveToStudyNotes}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>{savedNotice ? 'Saved to Notes' : 'Save Note'}</span>
                  </button>
                )}
              </>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-500 hover:text-rose-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Output Grid: Pitch Generator Card + Pitch Tags Generator Card */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Business Pitch Generator Card (2 cols) */}
        <section className="xl:col-span-2 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" style={{ color: accentHex }} />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Business Pitch Deck Content
              </h3>
            </div>
            {pitch && (
              <button
                type="button"
                onClick={() => void copyText('pitch-only', formatFullPitchAsText(effectiveInput, pitch, null, null))}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                {copiedKey === 'pitch-only' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'pitch-only' ? 'Copied' : 'Copy Pitch'}</span>
              </button>
            )}
          </div>

          {loadingPitch && !pitch ? (
            <div className="py-12 flex flex-col items-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: accentHex }} />
              <p className="text-xs font-medium">
                Crafting your full 12-section business pitch in {input.language.toUpperCase()}...
              </p>
            </div>
          ) : !pitch ? (
            <div className="py-12 text-center space-y-2">
              <Lightbulb className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Your AI-generated pitch deck will appear here
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Enter your business or application idea above and click Generate Business Pitch or
                Generate Pitch + Tags. Every generated section is fully editable.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                type="text"
                value={pitch.title}
                onChange={(e) => updatePitchField('title', e.target.value)}
                aria-label="Pitch headline title"
                className="w-full text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white bg-transparent border-b border-slate-200 dark:border-slate-800 pb-2 focus:outline-none focus:border-emerald-500"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {pitchTextSections.map((sec) => (
                  <div
                    key={sec.key}
                    className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-1.5 ${
                      sec.key === 'professionalPitch' || sec.key === 'detailedDescription'
                        ? 'md:col-span-2'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {sec.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(sec.key, pitch[sec.key])}
                        aria-label={`Copy ${sec.label}`}
                        className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                      >
                        {copiedKey === sec.key ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <textarea
                      rows={sec.rows}
                      value={pitch[sec.key]}
                      onChange={(e) => updatePitchField(sec.key, e.target.value)}
                      className="w-full bg-transparent text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none resize-y"
                    />
                  </div>
                ))}

                {/* Editable Features List */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Main Features (one per line)
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText('features', pitch.mainFeatures.join('\n'))}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                    >
                      {copiedKey === 'features' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={pitch.mainFeatures.join('\n')}
                    onChange={(e) =>
                      updatePitchField(
                        'mainFeatures',
                        e.target.value.split('\n').map((l) => l.trimEnd())
                      )
                    }
                    className="w-full bg-transparent text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none resize-y"
                  />
                </div>

                {/* Editable Benefits List */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Benefits &amp; Advantages (one per line)
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText('benefits', pitch.benefitsAndAdvantages.join('\n'))}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                    >
                      {copiedKey === 'benefits' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={pitch.benefitsAndAdvantages.join('\n')}
                    onChange={(e) =>
                      updatePitchField(
                        'benefitsAndAdvantages',
                        e.target.value.split('\n').map((l) => l.trimEnd())
                      )
                    }
                    className="w-full bg-transparent text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none resize-y"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Pitch Tags Generator Card (1 col) */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pitch Tags &amp; Hashtags
              </h3>
              {tags && (
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  · {tags.allTags.length}
                </span>
              )}
            </div>
            {tags && (
              <button
                type="button"
                onClick={() => void copyText('all-tags', visibleTags.join(' '))}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {copiedKey === 'all-tags' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'all-tags' ? 'Copied' : 'Copy Visible'}</span>
              </button>
            )}
          </div>

          {loadingTags && !tags ? (
            <div className="py-12 flex flex-col items-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              <p className="text-xs font-medium text-center">
                Generating 10–30 tailored tags, hashtags &amp; SEO keywords...
              </p>
            </div>
          ) : !tags ? (
            <div className="py-12 text-center space-y-2">
              <Hash className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No tags generated yet
              </p>
              <p className="text-xs text-slate-500">
                Click Generate Pitch Tags to get categorized startup, marketing, social, SEO, and
                innovation tags tailored strictly to your idea.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTagFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    activeTagFilter === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  All ({tags.allTags.length})
                </button>
                {TAG_CATEGORY_META.map((meta) => {
                  const count = tags.categories[meta.key]?.length || 0;
                  if (count === 0) return null;
                  const active = activeTagFilter === meta.key;
                  return (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => setActiveTagFilter(meta.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {meta.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Interactive Copyable Tags List */}
              <div className="flex flex-wrap gap-2">
                {visibleTags.map((tagVal) => {
                  const isCopied = copiedKey === `tag-${tagVal}`;
                  return (
                    <div
                      key={tagVal}
                      className="inline-flex items-center rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/75 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 text-xs font-medium overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => void copyText(`tag-${tagVal}`, tagVal)}
                        title="Click to copy tag"
                        className="px-2.5 py-1.5 inline-flex items-center gap-1 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors"
                      >
                        {isCopied && <Check className="w-3 h-3 text-emerald-500" />}
                        <span>{tagVal}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${tagVal}`}
                        onClick={() => handleRemoveTag(tagVal)}
                        className="px-1.5 py-1.5 text-indigo-400 hover:text-rose-500 hover:bg-indigo-100/60 dark:hover:bg-indigo-900/50"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add Custom Tag */}
              <form onSubmit={handleAddCustomTag} className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <input
                  type="text"
                  value={newCustomTag}
                  onChange={(e) => setNewCustomTag(e.target.value)}
                  placeholder="Add custom #tag or keyword..."
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Additional Business Tools (All 10 Requested Tools) */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Wand2 className="w-4 h-4" style={{ color: accentHex }} />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Additional AI Business Tools (10)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick any tool to generate names, slogans, taglines, logo prompts, slide decks,
                investor pitches, proposals, or launch campaigns from your idea above.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingTool}
            onClick={() => void handleRunTool(activeTool)}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl text-white text-xs font-bold disabled:opacity-60 whitespace-nowrap shrink-0"
            style={{ backgroundColor: accentHex }}
          >
            {loadingTool ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>
              Run{' '}
              {input.language === 'te'
                ? activeToolMeta.teluguLabel
                : input.language === 'hi'
                ? activeToolMeta.hindiLabel
                : activeToolMeta.label}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {BUSINESS_TOOLS_LIST.map((tool) => {
            const active = activeTool === tool.id;
            const label =
              input.language === 'te'
                ? tool.teluguLabel
                : input.language === 'hi'
                ? tool.hindiLabel
                : tool.label;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => void handleRunTool(tool.id)}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block text-xs font-bold truncate">{label}</span>
                <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                  {tool.shortDesc}
                </span>
              </button>
            );
          })}
        </div>

        {loadingTool && (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: accentHex }} />
            <span>Running {activeToolMeta.label}...</span>
          </div>
        )}

        {!loadingTool && toolOutput && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {toolOutput.title}
              </h4>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    'tool-all',
                    `${toolOutput.title}\n\n${toolOutput.items
                      .map((it) => `${it.heading}\n${it.content}`)
                      .join('\n\n')}`
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                {copiedKey === 'tool-all' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'tool-all' ? 'Copied' : 'Copy Tool Output'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {toolOutput.items.map((item, idx) => (
                <div
                  key={`${item.heading}-${idx}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {item.heading}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText(`tool-item-${idx}`, `${item.heading}: ${item.content}`)}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 shrink-0"
                    >
                      {copiedKey === `tool-item-${idx}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={item.content}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setToolOutput((prev) =>
                        prev
                          ? {
                              ...prev,
                              items: prev.items.map((it, i) =>
                                i === idx ? { ...it, content: nextVal } : it
                              ),
                            }
                          : prev
                      );
                    }}
                    className="w-full bg-transparent text-xs leading-relaxed text-slate-700 dark:text-slate-200 focus:outline-none resize-y"
                  />
                </div>
              ))}
            </div>

            {toolOutput.summaryNote && (
              <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                {toolOutput.summaryNote}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
