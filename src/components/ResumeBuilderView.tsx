import { useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  Check,
  Download,
  FileText,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { LanguageCode } from '../i18n/types';

interface ResumeBuilderViewProps {
  language: LanguageCode;
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

interface AIResumeResult {
  professionalSummary: string;
  bulletPoints: string[];
  recommendedSkills: string[];
  interviewTips: string[];
}

export function ResumeBuilderView({ language, onSaveAsNote }: ResumeBuilderViewProps) {
  const [fullName, setFullName] = useState<string>('Alex Johnson');
  const [targetRole, setTargetRole] = useState<string>('Software Engineer & Full Stack Developer');
  const [email, setEmail] = useState<string>('alex.johnson@example.com');
  const [phone, setPhone] = useState<string>('+91 98765 43210');
  const [location, setLocation] = useState<string>('Visakhapatnam, AP, India');
  const [linkedin, setLinkedin] = useState<string>('linkedin.com/in/alexjohnson');
  const [currentSummary, setCurrentSummary] = useState<string>(
    'Motivated graduate with strong foundation in web development, problem-solving, and modern JavaScript frameworks.'
  );
  const [experiences, setExperiences] = useState<string>(
    'Software Intern at Tech Solutions (2025): Developed React frontend features, optimized SQL database queries, and collaborated in Agile sprints.'
  );
  const [skillsInput, setSkillsInput] = useState<string>('TypeScript, React, Node.js, Express, PostgreSQL, Git, Tailwind CSS');
  const [resumeLang, setResumeLang] = useState<string>(language);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AIResumeResult | null>(null);
  const [savedNoteNotice, setSavedNoteNotice] = useState<boolean>(false);

  const handleGenerateResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) {
      setErrorMsg('Please specify a target job role.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setSavedNoteNotice(false);

    try {
      const resp = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: targetRole.trim(),
          fullName: fullName.trim(),
          currentSummary: currentSummary.trim(),
          experiences: experiences.trim(),
          skills: skillsInput.trim(),
          targetLanguage: resumeLang,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Unable to generate resume right now.');
      }

      setAiResult({
        professionalSummary: typeof data?.professionalSummary === 'string' ? data.professionalSummary : currentSummary,
        bulletPoints: Array.isArray(data?.bulletPoints) ? data.bulletPoints.filter((b: unknown): b is string => typeof b === 'string') : [],
        recommendedSkills: Array.isArray(data?.recommendedSkills) ? data.recommendedSkills.filter((s: unknown): s is string => typeof s === 'string') : [],
        interviewTips: Array.isArray(data?.interviewTips) ? data.interviewTips.filter((t: unknown): t is string => typeof t === 'string') : [],
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate resume profile.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToNotes = () => {
    if (!aiResult) return;
    const body = [
      `# ${fullName} — ${targetRole}`,
      `Contact: ${email} | ${phone} | ${location} | ${linkedin}`,
      '',
      '## Professional Summary',
      aiResult.professionalSummary,
      '',
      '## Key Achievement Bullet Points',
      ...aiResult.bulletPoints.map((bp) => `- ${bp}`),
      '',
      '## Core Skills',
      aiResult.recommendedSkills.join(', '),
      '',
      '## Interview Preparation Tips',
      ...aiResult.interviewTips.map((tip) => `- ${tip}`),
    ].join('\n');

    onSaveAsNote({
      title: `${fullName} — ${targetRole} Resume`.slice(0, 120),
      subject: 'Career & Resume',
      cues: targetRole,
      body,
      summary: aiResult.professionalSummary,
    });
    setSavedNoteNotice(true);
  };

  const handleDownloadMarkdown = () => {
    const summaryText = aiResult?.professionalSummary || currentSummary;
    const bullets = aiResult?.bulletPoints || [experiences];
    const skills = aiResult?.recommendedSkills || skillsInput.split(',').map((s) => s.trim());

    const markdown = [
      `# ${fullName}`,
      `**Target Role:** ${targetRole}`,
      `📧 ${email} | 📞 ${phone} | 📍 ${location} | 🔗 ${linkedin}`,
      '',
      '---',
      '',
      '## PROFESSIONAL SUMMARY',
      summaryText,
      '',
      '## EXPERIENCE & PROJECTS',
      ...bullets.map((b) => `- ${b}`),
      '',
      '## SKILLS & TECHNOLOGIES',
      skills.join(', '),
      '',
    ].join('\n');

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-resume.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-sky-400">
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>Professional Career Center</span>
        </div>
        <h2 className="text-xl font-display font-medium text-slate-900 dark:text-slate-50">
          AI Resume Builder & Job CV Creator
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Enter your background and target job role to generate an ATS-optimized professional resume, achievement bullet points, and interview preparation tips.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 cols: Candidate Input Form */}
        <form
          onSubmit={handleGenerateResume}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
            Candidate Details & Target Job
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Full Name
              </span>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Priya Sharma"
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Job Role / Industry
              </span>
              <div className="relative">
                <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g., Data Analyst, Bank Officer, Nurse"
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Email
              </span>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Phone
              </span>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Location
              </span>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                LinkedIn / Portfolio Link
              </span>
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Resume Language
              </span>
              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={resumeLang}
                  onChange={(e) => setResumeLang(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} · {l.englishName}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Initial Summary / About You
            </span>
            <textarea
              rows={2}
              value={currentSummary}
              onChange={(e) => setCurrentSummary(e.target.value)}
              placeholder="Brief summary of your education or career background..."
              className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 resize-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Work Experience, Internships & Projects
            </span>
            <textarea
              rows={3}
              value={experiences}
              onChange={(e) => setExperiences(e.target.value)}
              placeholder="List roles, college projects, internships, or achievements..."
              className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 resize-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Skills & Technologies (comma separated)
            </span>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="Python, Communication, Excel, React, Accounting..."
              className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full py-3 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Crafting Professional Resume with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>AI Enhance & Generate Resume</span>
              </>
            )}
          </button>
        </form>

        {/* Right 6 cols: ATS-Optimized Resume Preview & Export */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                ATS-Optimized Resume Preview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tailored for {targetRole}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CV</span>
              </button>

              <button
                type="button"
                disabled={!aiResult || savedNoteNotice}
                onClick={handleSaveToNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-60 transition-colors"
              >
                {savedNoteNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Saved to Notes</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>Save to Notes</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!aiResult ? (
            <div className="py-16 text-center space-y-3 text-slate-500 dark:text-slate-400">
              <Briefcase className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-sm">Click "AI Enhance & Generate Resume" to build your professional job CV.</p>
            </div>
          ) : (
            <div className="space-y-5 text-sm">
              <div className="text-center space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-lg font-display font-bold text-slate-900 dark:text-slate-50">
                  {fullName}
                </h4>
                <p className="text-xs font-medium text-blue-700 dark:text-sky-400">
                  {targetRole}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {email} · {phone} · {location} · {linkedin}
                </p>
              </div>

              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Professional Summary
                </h5>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {aiResult.professionalSummary}
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Key Achievement Bullet Points
                </h5>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  {aiResult.bulletPoints.map((bp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-700 dark:text-sky-400 font-bold shrink-0 mt-0.5">•</span>
                      <span className="leading-relaxed">{bp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Core Skills & Technologies
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {aiResult.recommendedSkills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-sky-400 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  <span>Interview Preparation Tips</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {aiResult.interviewTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono-tabular text-slate-400 shrink-0">{idx + 1}.</span>
                      <span className="leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
