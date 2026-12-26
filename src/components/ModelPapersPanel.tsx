import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Globe,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AP_CURRICULUM_TIERS } from '../data/apSyllabus';
import {
  EXAM_PATTERN_OPTIONS,
  getModelPapersForTier,
} from '../data/modelPapersCatalog';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { CurriculumTierId, ModelQuestionPaper } from '../types/study';

interface ModelPapersPanelProps {
  language: LanguageCode;
  tierId: CurriculumTierId;
  selectedSubject: string;
  onChangeSubject: (subject: string) => void;
  onSavePaperAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

const EXTRA_PAPER_LANGUAGES = [
  { code: 'ur', label: 'اردو · Urdu' },
  { code: 'sa', label: 'संस्कृतम् · Sanskrit' },
  { code: 'or', label: 'ଓଡ଼ିଆ · Odia' },
] as const;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ModelPapersPanel({
  language,
  tierId,
  selectedSubject,
  onChangeSubject,
  onSavePaperAsNote,
}: ModelPapersPanelProps) {
  const st = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const tierSpec = AP_CURRICULUM_TIERS[tierId];

  const [patternFilter, setPatternFilter] = useState<string>('All Exam Patterns');
  const [paperLang, setPaperLang] = useState<string>(language);
  const [generatedPapers, setGeneratedPapers] = useState<ModelQuestionPaper[]>([]);
  const [selectedPaperId, setSelectedPaperId] = useState<string>('');
  const [revealAllAnswers, setRevealAllAnswers] = useState<boolean>(false);
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});
  const [mcqGuesses, setMcqGuesses] = useState<Record<string, number>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    setPaperLang(language);
  }, [language]);

  const builtInPapers = useMemo(
    () => getModelPapersForTier(tierId, selectedSubject, patternFilter),
    [tierId, selectedSubject, patternFilter]
  );

  const papersList = useMemo(() => {
    const customForTier = generatedPapers.filter((p) => {
      if (p.tierId !== tierId) return false;
      const matchesSubj =
        selectedSubject === 'All Subjects' ||
        p.subject.toLowerCase() === selectedSubject.toLowerCase();
      const matchesPattern =
        patternFilter === 'All Exam Patterns' || p.examPattern === patternFilter;
      return matchesSubj && matchesPattern;
    });
    return [...customForTier, ...builtInPapers];
  }, [generatedPapers, builtInPapers, tierId, selectedSubject, patternFilter]);

  const activePaper = useMemo(
    () => papersList.find((p) => p.id === selectedPaperId) || papersList[0] || null,
    [papersList, selectedPaperId]
  );

  useEffect(() => {
    if (papersList.length > 0 && !papersList.some((p) => p.id === selectedPaperId)) {
      setSelectedPaperId(papersList[0].id);
    }
    setRevealAllAnswers(false);
    setRevealedQuestions({});
    setMcqGuesses({});
  }, [tierId, selectedSubject, patternFilter, papersList, selectedPaperId]);

  const handleGeneratePaper = async () => {
    setIsGenerating(true);
    setGenError(null);
    const chosenSubject =
      selectedSubject !== 'All Subjects'
        ? selectedSubject
        : tierSpec.subjects[0] || 'All Subjects';
    const chosenPattern =
      patternFilter !== 'All Exam Patterns'
        ? patternFilter
        : tierId === 'class-10'
        ? 'SSC Public Exam (100 Marks)'
        : tierId.startsWith('class-')
        ? 'SA-2 / Annual Final'
        : 'Board / Semester Model Paper';

    try {
      const resp = await fetch('/api/generate-model-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId,
          subject: chosenSubject,
          examPattern: chosenPattern,
          targetLanguage: paperLang,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Unable to generate model paper.'
        );
      }

      const newPaper: ModelQuestionPaper = {
        id: `mp-ai-${Date.now()}`,
        tierId,
        subject: chosenSubject,
        examPattern: String(data.examPattern || chosenPattern),
        title: String(data.title || `${st.tierNames[tierId]} ${chosenSubject} Model Paper`),
        board: String(data.board || tierSpec.board),
        duration: String(data.duration || '3 Hours'),
        maxMarks: Number(data.maxMarks) || 100,
        medium: String(data.medium || 'Multilingual'),
        generalInstructions: Array.isArray(data.generalInstructions)
          ? data.generalInstructions.map(String)
          : [],
        sections: Array.isArray(data.sections) ? data.sections : [],
        isGenerated: true,
      };

      setGeneratedPapers((prev) => [newPaper, ...prev]);
      setSelectedPaperId(newPaper.id);
      setRevealAllAnswers(false);
      setRevealedQuestions({});
      setMcqGuesses({});
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate model paper.');
    } finally {
      setIsGenerating(false);
    }
  };

  const buildPaperMarkdown = (paper: ModelQuestionPaper): string => {
    const lines: string[] = [
      `# ${paper.title}`,
      `${paper.board} · ${paper.examPattern} · Max Marks: ${paper.maxMarks} · Time: ${paper.duration}`,
      '',
      '## General Instructions',
      ...paper.generalInstructions.map((inst) => `- ${inst}`),
      '',
    ];

    paper.sections.forEach((sec) => {
      lines.push(`## ${sec.title} (${sec.totalMarks} Marks)`);
      if (sec.instructions) lines.push(sec.instructions);
      lines.push('');
      sec.questions.forEach((q) => {
        lines.push(`**Q${q.number}. [${q.marks}M · ${q.questionType}]** ${q.question}`);
        if (q.options && q.options.length > 0) {
          q.options.forEach((opt, idx) => {
            lines.push(`   ${OPTION_LETTERS[idx] || idx + 1}) ${opt}`);
          });
        }
        lines.push(`*Model Answer:* ${q.modelAnswer}`);
        if (q.markingTip) lines.push(`*Marking Tip:* ${q.markingTip}`);
        lines.push('');
      });
    });
    return lines.join('\n');
  };

  const handleExportPaper = (paper: ModelQuestionPaper) => {
    const md = buildPaperMarkdown(paper);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paper.title.toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToNotes = (paper: ModelQuestionPaper) => {
    const cues = paper.sections
      .map((s) => `${s.title} (${s.totalMarks}M)`)
      .concat(paper.generalInstructions.slice(0, 2))
      .join('\n');

    const body = paper.sections
      .map((sec) => {
        const qs = sec.questions
          .map(
            (q) =>
              `Q${q.number} (${q.marks}M): ${q.question}\nAnswer: ${q.modelAnswer}${
                q.markingTip ? `\nTip: ${q.markingTip}` : ''
              }`
          )
          .join('\n\n');
        return `=== ${sec.title} ===\n${qs}`;
      })
      .join('\n\n');

    onSavePaperAsNote({
      title: paper.title,
      subject: paper.subject,
      cues,
      body,
      summary: `${paper.board} · ${paper.examPattern} · ${paper.maxMarks} Marks (${paper.duration}).`,
    });
    setSavedNoticeId(paper.id);
    window.setTimeout(() => setSavedNoticeId(null), 2600);
  };

  return (
    <div className="space-y-5">
      {/* Model Papers Controls & AI Generator Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <label className="lg:col-span-3 block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {st.subjectLabel}
            </span>
            <select
              value={selectedSubject}
              onChange={(e) => onChangeSubject(e.target.value)}
              className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              <option value="All Subjects">{st.allSubjects}</option>
              {tierSpec.subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </label>

          <label className="lg:col-span-4 block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Exam Pattern (FA / SA / Board / Entrance)
            </span>
            <select
              value={patternFilter}
              onChange={(e) => setPatternFilter(e.target.value)}
              className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {EXAM_PATTERN_OPTIONS.map((pat) => (
                <option key={pat} value={pat}>
                  {pat}
                </option>
              ))}
            </select>
          </label>

          <label className="lg:col-span-2 block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Paper Language
            </span>
            <select
              value={paperLang}
              onChange={(e) => setPaperLang(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} · {l.englishName}
                </option>
              ))}
              {EXTRA_PAPER_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <div className="lg:col-span-3">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGeneratePaper}
              className="w-full h-9 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating Paper...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate AI Model Paper</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Subject Chips for instant switching */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onChangeSubject('All Subjects')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              selectedSubject === 'All Subjects'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {st.allSubjects}
          </button>
          {tierSpec.subjects
            .filter((s) => !s.toLowerCase().includes('current affairs'))
            .map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => onChangeSubject(subj)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
        </div>

        {genError && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{genError}</span>
          </div>
        )}
      </section>

      {/* Master-Detail Exam Papers Browser & Interactive Paper Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-blue-700 dark:text-sky-400" />
              <span>{st.tierNames[tierId]} Model Papers</span>
            </h2>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              {papersList.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
            {papersList.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No model papers match this filter. Try All Exam Patterns or generate a fresh AI paper above.
              </div>
            ) : (
              papersList.map((paper) => {
                const isSelected = activePaper?.id === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => setSelectedPaperId(paper.id)}
                    className={`w-full text-start p-4 transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-sky-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-blue-700 dark:text-sky-400">
                      <span className="truncate">{paper.examPattern}</span>
                      <span className="font-mono-tabular shrink-0">{paper.maxMarks}M</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 line-clamp-2">
                      {paper.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <span>{paper.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{paper.duration}</span>
                      {paper.isGenerated && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            AI Generated
                          </span>
                        </>
                      )}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {!activePaper ? (
            <div className="p-14 text-center text-sm text-slate-500 dark:text-slate-400">
              Select a model question paper to view sections and model answers.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Official Question Paper Header */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-sky-400">
                      {activePaper.board} · {activePaper.examPattern}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-display font-medium text-slate-900 dark:text-slate-50 mt-1">
                      {activePaper.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRevealAllAnswers((r) => !r)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      {revealAllAnswers ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {revealAllAnswers ? 'Hide All Answers' : 'Reveal All Answers'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportPaper(activePaper)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export .md</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveToNotes(activePaper)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors"
                    >
                      {savedNoticeId === activePaper.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Saved to Notes</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>Save to Notes</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Time / Marks / Medium Meta Strip */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Time: <strong className="text-slate-900 dark:text-slate-100">{activePaper.duration}</strong>
                  </span>
                  <span className="font-mono-tabular">
                    Max Marks: <strong className="text-slate-900 dark:text-slate-100">{activePaper.maxMarks}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    Medium: <strong className="text-slate-900 dark:text-slate-100">{activePaper.medium}</strong>
                  </span>
                </div>

                {activePaper.generalInstructions.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      General Instructions
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {activePaper.generalInstructions.map((inst, idx) => (
                        <li key={idx}>{inst}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Paper Sections */}
              <div className="p-5 sm:p-6 space-y-7">
                {activePaper.sections.map((section, sIdx) => (
                  <div key={sIdx} className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                      <div>
                        <h3 className="text-base font-display font-medium text-slate-900 dark:text-slate-100">
                          {section.title}
                        </h3>
                        {section.instructions && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {section.instructions}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                        {section.totalMarks} Marks
                      </span>
                    </div>

                    <div className="space-y-4">
                      {section.questions.map((q) => {
                        const qKey = `${activePaper.id}:${sIdx}:${q.number}`;
                        const isAnswerVisible = revealAllAnswers || Boolean(revealedQuestions[qKey]);
                        const chosenOpt = mcqGuesses[qKey];

                        return (
                          <div
                            key={qKey}
                            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                                <span className="font-mono-tabular font-semibold text-blue-700 dark:text-sky-400 mr-2">
                                  Q{q.number}.
                                </span>
                                {q.question}
                              </p>
                              <span className="shrink-0 text-xs font-mono-tabular font-medium text-slate-500 dark:text-slate-400">
                                [{q.marks}M · {q.questionType}]
                              </span>
                            </div>

                            {q.options && q.options.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt, optIdx) => {
                                  const isPicked = chosenOpt === optIdx;
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() => {
                                        setMcqGuesses((prev) => ({ ...prev, [qKey]: optIdx }));
                                        setRevealedQuestions((prev) => ({ ...prev, [qKey]: true }));
                                      }}
                                      className={`text-start p-2.5 rounded-lg border text-xs flex items-start gap-2 transition-colors ${
                                        isPicked
                                          ? 'bg-blue-50 dark:bg-sky-950/50 border-blue-600 dark:border-sky-400 text-slate-900 dark:text-slate-100'
                                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                      }`}
                                    >
                                      <span className="font-mono-tabular font-semibold text-blue-700 dark:text-sky-400 shrink-0">
                                        {OPTION_LETTERS[optIdx] || optIdx + 1})
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedQuestions((prev) => ({
                                    ...prev,
                                    [qKey]: !prev[qKey],
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline"
                              >
                                {isAnswerVisible ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {isAnswerVisible
                                    ? 'Hide Model Answer'
                                    : 'Show Model Answer & Marking Key'}
                                </span>
                              </button>
                            </div>

                            {isAnswerVisible && (
                              <div className="p-3.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 space-y-1.5">
                                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                  Model Answer Key
                                </p>
                                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                                  {q.modelAnswer}
                                </p>
                                {q.markingTip && (
                                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-emerald-200/60 dark:border-emerald-900/50">
                                    <strong>Examiner Tip:</strong> {q.markingTip}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
