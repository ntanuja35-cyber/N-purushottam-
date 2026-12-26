import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Beaker,
  BookOpen,
  Box,
  Dna,
  GitBranch,
  Loader2,
  Pause,
  Play,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { ActiveTab, LevelCompletionRecord } from '../types/study';
import {
  THREE_EXHIBITS,
  ThreeModelId,
  UNIVERSAL_EXPERIMENTS,
} from '../data/knowledgeUniverseData';
import { ThreeModelViewport } from './three/ThreeModelViewport';
import { WonderLab3DStudioPanel } from './WonderLab3DStudioPanel';
import { useGameUniverse } from '../hooks/useGameUniverse';
import { LanguageCode } from '../i18n/types';
import {
  loadStudioProfile,
  saveStudioProfile,
  StudioProfileSettings,
} from '../data/studioProfiles';

interface ScienceLab3DViewProps {
  levelProgress: Record<string, LevelCompletionRecord>;
  onNavigateTab?: (tab: ActiveTab) => void;
  language?: LanguageCode;
  isDark?: boolean;
  studioProfile?: StudioProfileSettings;
  onToggleDark?: () => void;
  onUpdateStudioProfile?: (patch: Partial<StudioProfileSettings>) => void;
  onOpenSettings?: () => void;
  initialSubTab?: 'studio' | 'virtual-lab' | 'models-3d' | 'experiment-encyclopedia' | 'knowledge-graph';
  initialLabBranch?: 'physics' | 'chemistry' | 'biology';
}

const PERIODIC_ELEMENTS = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: '1.008', group: 'Nonmetal', shells: '1' },
  { z: 2, sym: 'He', name: 'Helium', mass: '4.0026', group: 'Noble Gas', shells: '2' },
  { z: 3, sym: 'Li', name: 'Lithium', mass: '6.94', group: 'Alkali Metal', shells: '2, 1' },
  { z: 6, sym: 'C', name: 'Carbon', mass: '12.011', group: 'Nonmetal', shells: '2, 4' },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: '14.007', group: 'Nonmetal', shells: '2, 5' },
  { z: 8, sym: 'O', name: 'Oxygen', mass: '15.999', group: 'Nonmetal', shells: '2, 6' },
  { z: 10, sym: 'Ne', name: 'Neon', mass: '20.180', group: 'Noble Gas', shells: '2, 8' },
  { z: 11, sym: 'Na', name: 'Sodium', mass: '22.990', group: 'Alkali Metal', shells: '2, 8, 1' },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: '24.305', group: 'Alkaline Earth', shells: '2, 8, 2' },
  { z: 14, sym: 'Si', name: 'Silicon', mass: '28.085', group: 'Metalloid', shells: '2, 8, 4' },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: '35.45', group: 'Halogen', shells: '2, 8, 7' },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: '40.078', group: 'Alkaline Earth', shells: '2, 8, 8, 2' },
  { z: 26, sym: 'Fe', name: 'Iron', mass: '55.845', group: 'Transition Metal', shells: '2, 8, 14, 2' },
  { z: 29, sym: 'Cu', name: 'Copper', mass: '63.546', group: 'Transition Metal', shells: '2, 8, 18, 1' },
  { z: 79, sym: 'Au', name: 'Gold', mass: '196.97', group: 'Transition Metal', shells: '2, 8, 18, 32, 18, 1' },
  { z: 92, sym: 'U', name: 'Uranium', mass: '238.03', group: 'Actinide', shells: '2, 8, 18, 32, 21, 9, 2' },
];

const CELL_ORGANELLES = [
  { id: 'nucleus', name: 'Nucleus', role: 'Stores genomic DNA and coordinates transcription & cell division.', plantOnly: false },
  { id: 'mitochondria', name: 'Mitochondria', role: 'Powerhouse generating ATP via cellular respiration & Krebs cycle.', plantOnly: false },
  { id: 'ribosome', name: 'Ribosomes (80S)', role: 'Translates mRNA codons into polypeptide chains and enzymes.', plantOnly: false },
  { id: 'golgi', name: 'Golgi Apparatus', role: 'Modifies, sorts, and packages proteins into secretory vesicles.', plantOnly: false },
  { id: 'chloroplast', name: 'Chloroplast', role: 'Captures sunlight in chlorophyll to synthesize glucose via photosynthesis.', plantOnly: true },
  { id: 'cellwall', name: 'Cellulose Cell Wall', role: 'Provides rigid structural turgor support around plant plasma membrane.', plantOnly: true },
];

export function ScienceLab3DView({
  levelProgress,
  onNavigateTab,
  language = 'en',
  isDark = false,
  studioProfile,
  onToggleDark,
  onUpdateStudioProfile,
  onOpenSettings,
  initialSubTab = 'studio',
  initialLabBranch = 'physics',
}: ScienceLab3DViewProps) {
  const { examResults, publicProfile, awardPoints } = useFirebase();
  const { gameState, toggleSavedModel } = useGameUniverse();
  const [localProfile, setLocalProfile] = useState<StudioProfileSettings>(() => loadStudioProfile());
  const effectiveProfile = studioProfile ?? localProfile;

  const handleProfilePatch = (patch: Partial<StudioProfileSettings>) => {
    if (onUpdateStudioProfile) {
      onUpdateStudioProfile(patch);
    } else {
      setLocalProfile((prev) => {
        const next = { ...prev, ...patch };
        saveStudioProfile(next);
        return next;
      });
    }
  };

  const [subTab, setSubTab] = useState<
    'studio' | 'virtual-lab' | 'models-3d' | 'experiment-encyclopedia' | 'knowledge-graph'
  >(initialSubTab);
  const [labBranch, setLabBranch] = useState<'physics' | 'chemistry' | 'biology'>(initialLabBranch);

  // Physics Lab 1: Pendulum
  const [pendLength, setPendLength] = useState(1.4);
  const [gravity, setGravity] = useState(9.81);
  const [pendAmpDeg, setPendAmpDeg] = useState(20);
  const [pendRunning, setPendRunning] = useState(true);
  const pendCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Physics Lab 2: Ohm's Law Circuit
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);
  const circuitCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Chemistry Lab: pH & Periodic Table
  const [phVal, setPhVal] = useState(7.0);
  const [selectedElem, setSelectedElem] = useState(PERIODIC_ELEMENTS[3]); // Carbon

  // Biology Lab: Cell & DNA
  const [cellType, setCellType] = useState<'animal' | 'plant'>('plant');
  const [selectedOrg, setSelectedOrg] = useState(CELL_ORGANELLES[0]);
  const [dnaSeq, setDnaSeq] = useState('ATGCGATCA');

  // Real Three.js 3D Models Viewer
  const [selectedThreeModel, setSelectedThreeModel] = useState<ThreeModelId>('volcano');
  const [modelDomainFilter, setModelDomainFilter] = useState<string>('all');

  // Universal Science Experiment Encyclopedia
  const [expSearch, setExpSearch] = useState('');
  const [expBranch, setExpBranch] = useState('all');
  const [selectedExpId, setSelectedExpId] = useState(UNIVERSAL_EXPERIMENTS[0].id);
  const [expQuizPick, setExpQuizPick] = useState<number | null>(null);
  const [aiGuideLoading, setAiGuideLoading] = useState(false);
  const [aiGuideErr, setAiGuideErr] = useState<string | null>(null);
  const [aiGuideData, setAiGuideData] = useState<{
    summary: string;
    hypothesis: string;
    stepByStepProcedure: string[];
    expectedObservations: string[];
    vivaQuestions: string[];
    safetyAndAccuracyTips: string[];
  } | null>(null);

  // Knowledge Graph
  const [selectedNodeId, setSelectedNodeId] = useState<string>('secondary');

  // Animate Pendulum
  useEffect(() => {
    if (subTab !== 'virtual-lab' || labBranch !== 'physics') return;
    const canvas = pendCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (pendRunning) t += dt;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const omega = Math.sqrt(gravity / pendLength);
      const maxRad = (pendAmpDeg * Math.PI) / 180;
      const theta = maxRad * Math.cos(omega * t);

      const pivotX = w / 2;
      const pivotY = 24;
      const pxLength = 65 + pendLength * 55;
      const bobX = pivotX + Math.sin(theta) * pxLength;
      const bobY = pivotY + Math.cos(theta) * pxLength;

      // Support beam
      ctx.fillStyle = '#475569';
      ctx.fillRect(pivotX - 60, 14, 120, 10);

      // Arc guide
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, pxLength, Math.PI / 2 - maxRad, Math.PI / 2 + maxRad);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // String
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bob
      ctx.beginPath();
      ctx.arc(bobX, bobY, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [subTab, labBranch, pendLength, gravity, pendAmpDeg, pendRunning]);

  // Animate Ohm's Law Circuit Electrons
  useEffect(() => {
    if (subTab !== 'virtual-lab' || labBranch !== 'physics') return;
    const canvas = circuitCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let phase = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = voltage / resistance;
      phase = (phase + dt * Math.min(8, Math.max(0.4, current * 0.35))) % 1;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const x0 = 55;
      const y0 = 40;
      const x1 = w - 55;
      const y1 = h - 40;

      // Wire loop
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);

      // Battery (Left)
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x0 - 16, h / 2 - 18, 32, 36);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(`${voltage}V`, x0 - 11, h / 2 + 4);

      // Resistor (Right)
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(x1 - 18, h / 2 - 22, 36, 44);
      ctx.fillStyle = '#fff';
      ctx.fillText(`${resistance}Ω`, x1 - 12, h / 2 + 4);

      // Moving electrons along perimeter
      const perim = 2 * ((x1 - x0) + (y1 - y0));
      const count = 14;
      for (let i = 0; i < count; i++) {
        const d = ((i / count + phase) % 1) * perim;
        let ex = x0;
        let ey = y0;
        const topW = x1 - x0;
        const sideH = y1 - y0;
        if (d < topW) {
          ex = x0 + d;
          ey = y0;
        } else if (d < topW + sideH) {
          ex = x1;
          ey = y0 + (d - topW);
        } else if (d < 2 * topW + sideH) {
          ex = x1 - (d - topW - sideH);
          ey = y1;
        } else {
          ex = x0;
          ey = y1 - (d - 2 * topW - sideH);
        }
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [subTab, labBranch, voltage, resistance]);

  const filteredLabExhibits = useMemo(() => {
    if (modelDomainFilter === 'all') return THREE_EXHIBITS;
    return THREE_EXHIBITS.filter((e) => e.category === modelDomainFilter);
  }, [modelDomainFilter]);

  const filteredExperiments = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return UNIVERSAL_EXPERIMENTS.filter((ex) => {
      if (expBranch !== 'all' && ex.branch !== expBranch) return false;
      if (!q) return true;
      return `${ex.title} ${ex.branch} ${ex.principle} ${ex.formula}`.toLowerCase().includes(q);
    });
  }, [expSearch, expBranch]);

  const activeExperiment =
    UNIVERSAL_EXPERIMENTS.find((e) => e.id === selectedExpId) || UNIVERSAL_EXPERIMENTS[0];

  const handleLoadAiExperimentGuide = async () => {
    setAiGuideLoading(true);
    setAiGuideErr(null);
    try {
      const resp = await fetch('/api/universal-experiment-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentTitle: activeExperiment.title,
          branch: activeExperiment.branch,
          targetLanguage: 'en',
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.summary) {
        throw new Error(data?.error || 'Could not load AI experiment guide.');
      }
      setAiGuideData(data);
      awardPoints(15);
    } catch (err) {
      setAiGuideErr(err instanceof Error ? err.message : 'Unable to reach AI Guide.');
    } finally {
      setAiGuideLoading(false);
    }
  };

  // Knowledge Graph Nodes computed dynamically from real progress
  const knowledgeNodes = useMemo(() => {
    const countTierGroup = (tierIds: string[]) => {
      const done = new Set(
        Object.values(levelProgress)
          .filter((r) => tierIds.includes(r.tierId) && r.attempts > 0)
          .map((r) => `${r.tierId}:${r.level}`)
      ).size;
      return Math.min(100, Math.round((done / (tierIds.length * 10)) * 100));
    };

    const avgExam =
      examResults.length > 0
        ? Math.round(examResults.reduce((acc, e) => acc + e.scorePercent, 0) / examResults.length)
        : 0;

    return [
      {
        id: 'primary',
        label: 'Classes 1–5 Foundation',
        x: 90,
        y: 120,
        mastery: countTierGroup(['class-1', 'class-2', 'class-3', 'class-4', 'class-5']),
        actionTab: 'syllabus' as ActiveTab,
        summary: 'Core numeracy, Telugu/English literacy & environmental concepts.',
      },
      {
        id: 'middle',
        label: 'Classes 6–8 Bridge',
        x: 250,
        y: 120,
        mastery: countTierGroup(['class-6', 'class-7', 'class-8']),
        actionTab: 'syllabus' as ActiveTab,
        summary: 'Fractions, algebra basics, force, cells & Indian history.',
      },
      {
        id: 'secondary',
        label: 'Classes 9–10 Board Mastery',
        x: 410,
        y: 120,
        mastery: countTierGroup(['class-9', 'class-10']),
        actionTab: 'exams' as ActiveTab,
        summary: 'Quadratic equations, trigonometry, optics, carbon & genetics.',
      },
      {
        id: 'stem',
        label: 'IIT-JEE / NEET / Inter STEM',
        x: 570,
        y: 65,
        mastery: Math.max(countTierGroup(['ncert', 'neet', 'intermediate']), avgExam),
        actionTab: 'exams' as ActiveTab,
        summary: 'Calculus, electrodynamics, organic mechanisms & human physiology.',
      },
      {
        id: 'degree',
        label: 'Degree & UPSC Research',
        x: 570,
        y: 175,
        mastery: countTierGroup(['degree', 'upsc']),
        actionTab: 'universe' as ActiveTab,
        summary: 'Engineering systems, quantum computing, polity & space tech.',
      },
    ];
  }, [levelProgress, examResults]);

  const activeNode = knowledgeNodes.find((n) => n.id === selectedNodeId) || knowledgeNodes[2];
  const weakTopics = Array.from(
    new Set([...(publicProfile?.weakTopics || []), ...examResults.flatMap((e) => e.weakTopics)])
  ).slice(0, 8);

  const periodSec = 2 * Math.PI * Math.sqrt(pendLength / gravity);
  const currentAmp = voltage / resistance;
  const powerWatts = voltage * currentAmp;

  const phColor =
    phVal < 3
      ? '#ef4444'
      : phVal < 6
      ? '#f97316'
      : phVal < 8
      ? '#10b981'
      : phVal < 11
      ? '#3b82f6'
      : '#7c3aed';

  const dnaComplement = dnaSeq
    .toUpperCase()
    .replace(/[^ATCG]/g, '')
    .split('')
    .map((b) => (b === 'A' ? 'T' : b === 'T' ? 'A' : b === 'C' ? 'G' : 'C'))
    .join('');

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="3D Science Lab Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {(
            [
              { id: 'studio', label: '3D Science Studio', Icon: Sparkles },
              { id: 'virtual-lab', label: 'Virtual Science Lab', Icon: Beaker },
              { id: 'models-3d', label: '3D Study Lab (Volcano, Body, Physics, Bio)', Icon: Box },
              { id: 'experiment-encyclopedia', label: 'Universal Experiment Encyclopedia', Icon: BookOpen },
              { id: 'knowledge-graph', label: 'Knowledge Graph & Learning Path', Icon: GitBranch },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 0: 3D SCIENCE STUDIO (3+3+3 WORKSPACE) */}
      {subTab === 'studio' && (
        <WonderLab3DStudioPanel
          language={language}
          isDark={isDark}
          profile={effectiveProfile}
          onToggleDark={onToggleDark ?? (() => {})}
          onUpdateProfile={handleProfilePatch}
          onOpenSettings={onOpenSettings ?? (() => {})}
          onEarnXp={(xp, meta) => awardPoints(xp, meta ?? {})}
          onAskStudyFlowAi={onNavigateTab ? () => onNavigateTab('study-flow-ai') : undefined}
        />
      )}

      {/* TAB 1: VIRTUAL SCIENCE LAB */}
      {subTab === 'virtual-lab' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'physics', label: 'Physics Lab (Pendulum & Circuits)', Icon: Zap },
                { id: 'chemistry', label: 'Chemistry Lab (pH & Periodic Table)', Icon: Beaker },
                { id: 'biology', label: 'Biology Lab (Cells & DNA Helix)', Icon: Dna },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLabBranch(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  labBranch === id
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {labBranch === 'physics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Simple Pendulum Simulator */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Simple Pendulum & Gravity Simulator
                  </h2>
                  <button
                    type="button"
                    onClick={() => setPendRunning((r) => !r)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    {pendRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{pendRunning ? 'Pause' : 'Swing'}</span>
                  </button>
                </div>

                <canvas ref={pendCanvasRef} width={440} height={240} className="w-full rounded-xl block" />

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl text-xs">
                  <div>
                    <p className="text-slate-500">Time Period (T)</p>
                    <p className="font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                      {periodSec.toFixed(2)} s
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Frequency (f)</p>
                    <p className="font-mono-tabular font-semibold">{(1 / periodSec).toFixed(2)} Hz</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Gravity (g)</p>
                    <p className="font-mono-tabular font-semibold">{gravity} m/s²</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>String Length (L)</span>
                      <span className="font-mono-tabular">{pendLength.toFixed(2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.6}
                      step={0.1}
                      value={pendLength}
                      onChange={(e) => setPendLength(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>Release Angle</span>
                      <span className="font-mono-tabular">{pendAmpDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={35}
                      step={1}
                      value={pendAmpDeg}
                      onChange={(e) => setPendAmpDeg(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Earth (9.81)', g: 9.81 },
                      { label: 'Moon (1.62)', g: 1.62 },
                      { label: 'Mars (3.72)', g: 3.72 },
                      { label: 'Jupiter (24.8)', g: 24.8 },
                    ].map((pl) => (
                      <button
                        key={pl.label}
                        type="button"
                        onClick={() => setGravity(pl.g)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                          gravity === pl.g
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {pl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Ohm's Law DC Circuit Lab */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ohm's Law & Electron Flow Circuit (V = I × R)
                </h2>

                <canvas ref={circuitCanvasRef} width={440} height={240} className="w-full rounded-xl block" />

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl text-xs">
                  <div>
                    <p className="text-slate-500">Current (I = V/R)</p>
                    <p className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                      {currentAmp.toFixed(2)} A
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Power (P = VI)</p>
                    <p className="font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                      {powerWatts.toFixed(1)} W
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Voltage / Load</p>
                    <p className="font-mono-tabular font-semibold">
                      {voltage}V / {resistance}Ω
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>Battery Voltage (V)</span>
                      <span className="font-mono-tabular">{voltage} V</span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={24}
                      step={0.5}
                      value={voltage}
                      onChange={(e) => setVoltage(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>Resistor Value (R)</span>
                      <span className="font-mono-tabular">{resistance} Ω</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={50}
                      step={1}
                      value={resistance}
                      onChange={(e) => setResistance(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </label>
                </div>
              </section>
            </div>
          )}

          {labBranch === 'chemistry' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Acid-Base pH & Titration Colorimeter
                </h2>
                <div className="flex items-center gap-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div
                    className="w-20 h-28 rounded-b-2xl rounded-t-md border-4 border-slate-400 dark:border-slate-500 relative overflow-hidden shrink-0"
                  >
                    <div
                      className="absolute bottom-0 inset-x-0 h-3/4 transition-colors duration-300"
                      style={{ backgroundColor: phColor }}
                    />
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="text-2xl font-mono-tabular font-semibold">pH {phVal.toFixed(1)}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {phVal < 6.5 ? 'Acidic Solution (Turns Blue Litmus Red)' : phVal > 7.5 ? 'Basic / Alkaline (Turns Red Litmus Blue)' : 'Neutral Solution (H⁺ = OH⁻)'}
                    </p>
                    <p className="font-mono-tabular text-slate-500">
                      [H⁺] ≈ 10^(-{phVal.toFixed(1)}) mol/L
                    </p>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={14}
                  step={0.2}
                  value={phVal}
                  onChange={(e) => setPhVal(Number(e.target.value))}
                  className="w-full accent-blue-700"
                />

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { name: 'HCl (1.0)', val: 1.0 },
                    { name: 'Lemon (2.4)', val: 2.4 },
                    { name: 'Pure Water (7.0)', val: 7.0 },
                    { name: 'Baking Soda (8.4)', val: 8.4 },
                    { name: 'NaOH (13.2)', val: 13.2 },
                  ].map((r) => (
                    <button
                      key={r.name}
                      type="button"
                      onClick={() => setPhVal(r.val)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium hover:bg-blue-50 dark:hover:bg-sky-900/40"
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              </section>

              <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Interactive Periodic Table Inspector
                  </h2>
                  <span className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400">
                    Z={selectedElem.z} · {selectedElem.name} ({selectedElem.mass} u)
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {PERIODIC_ELEMENTS.map((el) => {
                    const active = selectedElem.z === el.z;
                    return (
                      <button
                        key={el.z}
                        type="button"
                        onClick={() => setSelectedElem(el)}
                        className={`p-2 rounded-xl border text-center transition-colors ${
                          active
                            ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                        }`}
                      >
                        <p className="text-[10px] font-mono-tabular opacity-75">{el.z}</p>
                        <p className="text-sm font-bold">{el.sym}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Element</p>
                    <p className="font-semibold">{selectedElem.name}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Atomic Mass</p>
                    <p className="font-mono-tabular font-semibold">{selectedElem.mass} g/mol</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Family</p>
                    <p className="font-semibold">{selectedElem.group}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Electron Shells</p>
                    <p className="font-mono-tabular font-semibold">{selectedElem.shells}</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {labBranch === 'biology' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Eukaryotic Cell Organelle Inspector
                  </h2>
                  <div className="inline-flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                    {(['plant', 'animal'] as const).map((ct) => (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => setCellType(ct)}
                        className={`px-2.5 py-1 rounded-md capitalize ${
                          cellType === ct ? 'bg-white dark:bg-slate-950 font-semibold shadow-xs' : 'text-slate-500'
                        }`}
                      >
                        {ct} Cell
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {CELL_ORGANELLES.filter((o) => (cellType === 'plant' ? true : !o.plantOnly)).map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => setSelectedOrg(org)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        selectedOrg.id === org.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {org.name}
                    </button>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5 text-xs">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-300">{selectedOrg.name}</p>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{selectedOrg.role}</p>
                </div>
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  DNA Base-Pairing & Replication Lab (A↔T, G↔C)
                </h2>
                <label className="block text-xs">
                  <span className="block text-slate-500 mb-1">Template DNA Strand (5' → 3')</span>
                  <input
                    type="text"
                    value={dnaSeq}
                    onChange={(e) => setDnaSeq(e.target.value.toUpperCase().replace(/[^ATCG]/g, '').slice(0, 24))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tracking-widest uppercase"
                  />
                </label>

                <div className="p-4 rounded-xl bg-slate-950 text-sky-300 font-mono text-xs space-y-2 overflow-x-auto">
                  <p>5'- {dnaSeq.split('').join(' ')} -3'</p>
                  <p className="text-slate-500">    {dnaSeq.split('').map(() => '|').join(' ')}</p>
                  <p className="text-emerald-400">3'- {dnaComplement.split('').join(' ')} -5'</p>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REAL THREE.JS INTERACTIVE 3D STUDY LAB (VOLCANO, BODY, CHEM, PHYSICS, BIO, MATH) */}
      {subTab === 'models-3d' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All 3D Labs (32)' },
                { id: 'volcano-earth', label: 'Volcano & Earth' },
                { id: 'human-body', label: 'Human Body' },
                { id: 'chemistry', label: 'Chemistry' },
                { id: 'physics', label: 'Physics' },
                { id: 'biology', label: 'Biology' },
                { id: 'math', label: '3D Math' },
                { id: 'space', label: 'Space' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setModelDomainFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  modelDomainFilter === cat.id
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <ThreeModelViewport
                modelId={selectedThreeModel}
                heightClass="h-[460px]"
                isSaved={gameState.savedModels.includes(selectedThreeModel)}
                onToggleSave={toggleSavedModel}
                onEarnXp={(xp, meta) => awardPoints(xp, meta)}
                onAskStudyFlowAi={onNavigateTab ? () => onNavigateTab('study-flow-ai') : undefined}
              />
            </div>

            <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col h-[540px]">
              <div className="flex items-center gap-2 mb-3">
                <Atom className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Interactive 3D Lab Models ({filteredLabExhibits.length})
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredLabExhibits.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedThreeModel(m.id)}
                    className={`w-full text-start p-3 rounded-xl border transition-colors ${
                      selectedThreeModel === m.id
                        ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                    }`}
                  >
                    <p className="text-xs font-semibold">{m.title}</p>
                    <p
                      className={`text-[11px] mt-0.5 line-clamp-2 ${
                        selectedThreeModel === m.id
                          ? 'text-blue-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m.summary}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: UNIVERSAL SCIENCE EXPERIMENT ENCYCLOPEDIA */}
      {subTab === 'experiment-encyclopedia' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="search"
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Search Physics, Chemistry, Biology, or Volcano experiments..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <select
              value={expBranch}
              onChange={(e) => setExpBranch(e.target.value)}
              aria-label="Filter experiment branch"
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
            >
              <option value="all">All Science Branches</option>
              {Array.from(new Set(UNIVERSAL_EXPERIMENTS.map((e) => e.branch))).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 max-h-[680px] overflow-y-auto">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
                Virtual Experiments ({filteredExperiments.length})
              </p>
              {filteredExperiments.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setSelectedExpId(ex.id);
                    setExpQuizPick(null);
                    setAiGuideData(null);
                    setAiGuideErr(null);
                  }}
                  className={`w-full text-start p-3 rounded-xl border transition-colors ${
                    activeExperiment.id === ex.id
                      ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  <p className="text-[10px] font-mono-tabular opacity-80">
                    {ex.branch} · {ex.difficulty}
                  </p>
                  <p className="text-xs font-semibold mt-0.5">{ex.title}</p>
                </button>
              ))}
            </aside>

            <div className="lg:col-span-8 space-y-5">
              <ThreeModelViewport
                modelId={activeExperiment.linkedModelId}
                heightClass="h-[360px]"
                isSaved={gameState.savedModels.includes(activeExperiment.linkedModelId)}
                onToggleSave={toggleSavedModel}
                onEarnXp={(xp, meta) => awardPoints(xp, meta)}
              />

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                      {activeExperiment.branch} · {activeExperiment.difficulty}
                    </p>
                    <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {activeExperiment.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={aiGuideLoading}
                    onClick={handleLoadAiExperimentGuide}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white font-semibold disabled:opacity-50"
                  >
                    {aiGuideLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>AI Lab Guide & Viva Prep</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 text-sky-300 font-mono text-xs">
                  Formula: {activeExperiment.formula}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Principle & Materials
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeExperiment.principle}
                    </p>
                    <p className="text-slate-500">
                      <strong>Apparatus:</strong> {activeExperiment.materials.join(', ')}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Procedure & Sample Readings
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                      {activeExperiment.procedureSteps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeExperiment.sampleObservations.map((ob, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                    >
                      <p className="text-[11px] text-slate-500">{ob.param}</p>
                      <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        {ob.measured} {ob.unit}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Practice MCQ */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Experiment Check: {activeExperiment.practiceQuestion.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeExperiment.practiceQuestion.options.map((opt, idx) => {
                      const picked = expQuizPick === idx;
                      const correct = idx === activeExperiment.practiceQuestion.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={expQuizPick !== null}
                          onClick={() => {
                            setExpQuizPick(idx);
                            if (correct) awardPoints(15, { quizzesPlayed: 1 });
                          }}
                          className={`text-start px-3 py-2 rounded-lg border text-xs ${
                            expQuizPick === null
                              ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                              : correct
                              ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                              : picked
                              ? 'bg-rose-600 text-white border-rose-500'
                              : 'opacity-60'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {expQuizPick !== null && (
                    <p className="text-blue-700 dark:text-sky-300">
                      {activeExperiment.practiceQuestion.explanation}
                    </p>
                  )}
                </div>

                {aiGuideErr && <p className="text-rose-600">{aiGuideErr}</p>}

                {aiGuideData && (
                  <div className="p-4 rounded-xl bg-slate-950 text-slate-100 border border-sky-500/40 space-y-2.5">
                    <p className="font-semibold text-sky-400">AI Experiment Supervisor Guide</p>
                    <p className="text-slate-200 leading-relaxed">{aiGuideData.summary}</p>
                    <p className="text-amber-300">
                      <strong>Hypothesis:</strong> {aiGuideData.hypothesis}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <p className="font-semibold text-emerald-400 mb-1">Viva Questions</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                          {aiGuideData.vivaQuestions.map((vq, idx) => (
                            <li key={idx}>{vq}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-sky-300 mb-1">Accuracy & Safety Tips</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                          {aiGuideData.safetyAndAccuracyTips.map((tip, idx) => (
                            <li key={idx}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SMART KNOWLEDGE GRAPH & PERSONALIZED LEARNING PATH */}
      {subTab === 'knowledge-graph' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Interactive Curriculum Knowledge Graph (Click any node)
            </h2>

            <div className="w-full overflow-x-auto bg-slate-950 rounded-xl p-4">
              <svg viewBox="0 0 680 240" className="w-full min-w-[540px] h-60">
                {/* Prerequisite Edges */}
                <line x1="90" y1="120" x2="250" y2="120" stroke="#334155" strokeWidth="3" />
                <line x1="250" y1="120" x2="410" y2="120" stroke="#334155" strokeWidth="3" />
                <line x1="410" y1="120" x2="570" y2="65" stroke="#334155" strokeWidth="3" />
                <line x1="410" y1="120" x2="570" y2="175" stroke="#334155" strokeWidth="3" />

                {knowledgeNodes.map((node) => {
                  const selected = node.id === activeNode.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={selected ? 34 : 29}
                        fill={node.mastery >= 50 ? '#059669' : '#0284c7'}
                        stroke={selected ? '#fde047' : '#e2e8f0'}
                        strokeWidth={selected ? 3 : 1.5}
                      />
                      <text
                        x={node.x}
                        y={node.y + 4}
                        textAnchor="middle"
                        className="fill-white text-xs font-mono font-bold"
                      >
                        {node.mastery}%
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 48}
                        textAnchor="middle"
                        className="fill-slate-200 text-[11px] font-medium"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <p className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                {activeNode.mastery}% Readiness
              </p>
              <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {activeNode.label}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {activeNode.summary}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Detected Weak Topics from Exams
              </p>
              {weakTopics.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Complete an Online Mock Test to detect weak topics automatically.
                </p>
              ) : (
                <ul className="text-xs text-rose-600 dark:text-rose-400 space-y-1 list-disc pl-4">
                  {weakTopics.map((wt) => (
                    <li key={wt}>{wt}</li>
                  ))}
                </ul>
              )}
            </div>

            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab(activeNode.actionTab)}
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>Launch Recommended Practice</span>
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
