import { Award, GraduationCap, Laptop, School, Users } from 'lucide-react';

export interface GuidingTeacherInfo {
  id: string;
  name: string;
  designation: string;
  role: string;
  school: string;
  initials: string;
  accentBg: string;
}

export const OFFICIAL_GUIDING_TEACHERS: GuidingTeacherInfo[] = [
  {
    id: 'principal-chinnaji-varma',
    name: 'Chinnaji Varma',
    designation: 'Principal',
    role: 'Educational Guidance and Academic Support',
    school: 'AP Model School, Sompeta',
    initials: 'CV',
    accentBg: 'from-indigo-600 to-blue-700',
  },
  {
    id: 'it-guide-triveni-madam',
    name: 'Triveni Madam',
    designation: 'IT Guide Teacher',
    role: 'Technology Guidance, IT Support and Digital Learning Guidance',
    school: 'AP Model School, Sompeta',
    initials: 'TM',
    accentBg: 'from-emerald-600 to-teal-700',
  },
];

export const OFFICIAL_CREATORS = ['Purushottam', 'Rajaram', 'Sudheer'];
export const OFFICIAL_SCHOOL = 'AP Model School, Sompeta';

export function GuidingTeachersSection({
  variant = 'full',
}: {
  variant?: 'full' | 'welcome' | 'talk';
}) {
  if (variant === 'talk') {
    return (
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/70 bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/80 dark:from-indigo-950/50 dark:via-slate-900 dark:to-emerald-950/40 p-3 text-left space-y-2">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          <span className="inline-flex items-center gap-1">
            <Award className="w-3 h-3" />
            Official Guiding Teachers
          </span>
          <span className="text-slate-500 dark:text-slate-400 font-medium normal-case">
            {OFFICIAL_SCHOOL}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {OFFICIAL_GUIDING_TEACHERS.map((gt) => (
            <div
              key={gt.id}
              className="flex items-start gap-2.5 p-2 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800"
            >
              <div
                className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gt.accentBg} text-white text-[11px] font-bold flex items-center justify-center shrink-0`}
              >
                {gt.initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {gt.name}
                </p>
                <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {gt.designation}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                  {gt.role}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'welcome') {
    return (
      <div className="mt-6 max-w-2xl mx-auto rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/85 backdrop-blur-md p-4 sm:p-5 shadow-sm text-left space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-sky-400">
            <Award className="w-3.5 h-3.5" />
            <span>Official Guiding Teachers</span>
          </p>
          <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <School className="w-3.5 h-3.5" />
            <span>{OFFICIAL_SCHOOL}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OFFICIAL_GUIDING_TEACHERS.map((gt) => (
            <div
              key={gt.id}
              className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800"
            >
              <div
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gt.accentBg} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs`}
              >
                {gt.initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{gt.name}</p>
                <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">
                  {gt.designation}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {gt.role}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 pt-0.5">
          Created by <strong className="text-slate-700 dark:text-slate-200">{OFFICIAL_CREATORS.join(', ')}</strong> · {OFFICIAL_SCHOOL}
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="About StudyFlow AI and Official Guiding Teachers"
      className="rounded-3xl bg-white/90 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            <Award className="w-3.5 h-3.5" />
            <span>About &amp; Official Credits</span>
          </p>
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
            Official Guiding Teachers · StudyFlow AI
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Guided with academic vision and digital mentorship at {OFFICIAL_SCHOOL}.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <School className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>{OFFICIAL_SCHOOL}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {OFFICIAL_GUIDING_TEACHERS.map((gt, idx) => (
          <div
            key={gt.id}
            className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800"
          >
            <div
              className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gt.accentBg} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm`}
            >
              {idx === 0 ? (
                <GraduationCap className="w-6 h-6" />
              ) : (
                <Laptop className="w-6 h-6" />
              )}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {gt.name}
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
                  {gt.designation}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {gt.role}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">{gt.school}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-2">
          <Users className="w-4 h-4 text-amber-500" />
          <span>
            <strong>Creators / Development Team:</strong> {OFFICIAL_CREATORS.join(', ')}
          </span>
        </span>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          StudyFlow AI · AI-Powered Educational Platform
        </span>
      </div>
    </section>
  );
}
