import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Box,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  GraduationCap,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  ExhibitCategory,
  SKILL_TREE_NODES,
  THREE_EXHIBITS,
  ThreeModelId,
  UNIVERSITY_DEPARTMENTS,
} from '../data/knowledgeUniverseData';
import { useGameUniverse } from '../hooks/useGameUniverse';
import { ThreeModelViewport } from './three/ThreeModelViewport';
import { ActiveTab } from '../types/study';
import { LanguageCode } from '../i18n/types';
import { playInteractiveSound } from '../utils/threeStudio';

interface ScienceMuseumUniverseViewProps {
  language: LanguageCode;
  onNavigateTab: (tab: ActiveTab) => void;
}

const CATEGORY_TABS: Array<{ id: ExhibitCategory; label: string }> = [
  { id: 'all', label: 'All 32 Exhibits' },
  { id: 'volcano-earth', label: 'Volcano & Earth' },
  { id: 'space', label: 'Space & Cosmos' },
  { id: 'human-body', label: 'Human Body' },
  { id: 'chemistry', label: 'Chemistry' },
  { id: 'physics', label: 'Physics' },
  { id: 'biology', label: 'Biology' },
  { id: 'engineering', label: 'Engines, Robots & Aero' },
  { id: 'history-dino', label: 'Dinos & Civilizations' },
  { id: 'math', label: '3D Math' },
];

export function ScienceMuseumUniverseView({
  language,
  onNavigateTab,
}: ScienceMuseumUniverseViewProps) {
  const { gameState, activeXp, awardPoints, unlockSkill, toggleSavedModel } = useGameUniverse();

  const [subTab, setSubTab] = useState<'museum' | 'ai-explorer' | 'skill-tree' | 'university'>(
    'museum'
  );
  const [category, setCategory] = useState<ExhibitCategory>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModelId, setSelectedModelId] = useState<ThreeModelId>('volcano');

  // Custom .glb/.gltf local file preview
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState<string | null>(null);

  // AI Explorer
  const [aiTopicQuery, setAiTopicQuery] = useState('How Jet Aircraft Turbines Generate Thrust');
  const [aiExplorerLoading, setAiExplorerLoading] = useState(false);
  const [aiExplorerError, setAiExplorerError] = useState<string | null>(null);
  const [aiExplorerData, setAiExplorerData] = useState<{
    title: string;
    overview: string;
    partExplanation: string;
    formulas: string[];
    realWorldApplications: string[];
    curriculumNotes: string;
    funFact: string;
  } | null>(null);
  const [aiMatchedModelId, setAiMatchedModelId] = useState<ThreeModelId>('jet-aircraft');

  // Skill Tree Feedback
  const [skillMsg, setSkillMsg] = useState<string | null>(null);

  // Virtual University active department
  const [activeDeptId, setActiveDeptId] = useState(UNIVERSITY_DEPARTMENTS[0].id);

  useEffect(() => {
    return () => {
      if (customUrl) URL.revokeObjectURL(customUrl);
    };
  }, [customUrl]);

  const filteredExhibits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return THREE_EXHIBITS.filter((ex) => {
      if (onlySaved && !gameState.savedModels.includes(ex.id)) return false;
      if (category !== 'all' && ex.category !== category) return false;
      if (!q) return true;
      return `${ex.title} ${ex.categoryLabel} ${ex.summary} ${ex.curriculumTag}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, onlySaved, searchQuery, gameState.savedModels]);

  const handleUploadGltf = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customUrl) URL.revokeObjectURL(customUrl);
    const url = URL.createObjectURL(file);
    setCustomUrl(url);
    setCustomTitle(`Custom Model: ${file.name}`);
  };

  const handleSelectBuiltin = (id: ThreeModelId) => {
    if (customUrl) {
      URL.revokeObjectURL(customUrl);
      setCustomUrl(null);
      setCustomTitle(null);
    }
    setSelectedModelId(id);
  };

  const inferModelForConcept = (topic: string): ThreeModelId => {
    const t = topic.toLowerCase();
    if (/volcan|magma|lava|eruption/.test(t)) return 'volcano';
    if (/planet|solar|orbit|saturn|mars/.test(t)) return 'solar-system';
    if (/black hole|gravity|relativity|horizon/.test(t)) return 'black-hole';
    if (/station|satellite|isro|space/.test(t)) return 'space-station';
    if (/heart|cardiac|blood/.test(t)) return 'human-heart';
    if (/brain|neuron|synapse/.test(t)) return 'human-brain';
    if (/body|organ|anatomy/.test(t)) return 'human-body';
    if (/dna|gene|helix/.test(t)) return 'dna-helix';
    if (/plant|chloroplast|photo/.test(t)) return 'plant-cell';
    if (/virus|phage|bacter/.test(t)) return 'bacteriophage';
    if (/cell|mitochon/.test(t)) return 'animal-cell';
    if (/atom|electron|bohr/.test(t)) return 'atom-bohr';
    if (/water|h2o|covalent/.test(t)) return 'molecule-h2o';
    if (/crystal|salt|nacl|lattice/.test(t)) return 'crystal-lattice';
    if (/acid|reaction|chemistry|beaker/.test(t)) return 'reaction-beaker';
    if (/prism|optics|light|rainbow/.test(t)) return 'physics-prism';
    if (/motor|magnet|electric/.test(t)) return 'physics-motor';
    if (/wave|frequency|sound/.test(t)) return 'physics-wave';
    if (/pendulum|gravity/.test(t)) return 'physics-pendulum';
    if (/engine|piston|car|thermo/.test(t)) return 'v4-engine';
    if (/wind|turbine|solar|renewable/.test(t)) return 'wind-turbine';
    if (/plane|jet|aero|thrust|aircraft/.test(t)) return 'jet-aircraft';
    if (/robot|rover|mars rover/.test(t)) return 'robot-rover';
    if (/microscope|lens/.test(t)) return 'microscope';
    if (/pyramid|egypt/.test(t)) return 'egypt-pyramid';
    if (/temple|indian|architecture/.test(t)) return 'indian-temple';
    if (/dino|t-rex|fossil/.test(t)) return 'dinosaur-trex';
    if (/earth|core|mantle/.test(t)) return 'earth-layers';
    if (/quake|seismic|tectonic/.test(t)) return 'earthquake-fault';
    if (/coord|vector|graph/.test(t)) return 'math-coords';
    return 'math-solids';
  };

  const handleAiConceptExplore = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiTopicQuery.trim() || aiExplorerLoading) return;
    const matched = inferModelForConcept(aiTopicQuery);
    setAiMatchedModelId(matched);
    setAiExplorerLoading(true);
    setAiExplorerError(null);
    try {
      const resp = await fetch('/api/explain-3d-object', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: matched,
          title: aiTopicQuery.trim(),
          question: aiTopicQuery.trim(),
          targetLanguage: language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.overview) {
        throw new Error(data?.error || 'Could not generate AI 3D concept exploration.');
      }
      setAiExplorerData(data);
      awardPoints(15);
    } catch (err) {
      setAiExplorerError(err instanceof Error ? err.message : 'Unable to connect to AI Explorer.');
    } finally {
      setAiExplorerLoading(false);
    }
  };

  const branches = ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Computer Science', 'Space & Earth'] as const;
  const activeDept =
    UNIVERSITY_DEPARTMENTS.find((d) => d.id === activeDeptId) || UNIVERSITY_DEPARTMENTS[0];

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(
            [
              { id: 'museum', label: '3D Science & History Museum', Icon: Box },
              { id: 'ai-explorer', label: 'AI 3D Concept Explorer', Icon: Sparkles },
              { id: 'skill-tree', label: 'Futuristic Skill Tree', Icon: GitBranch },
              { id: 'university', label: '3D Virtual University & Gallery', Icon: GraduationCap },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                subTab === id
                  ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('knowledge-world')}
          className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
        >
          Open 3D World City
        </button>
      </div>

      {/* TAB 1: 3D MUSEUM & EXTRA OBJECTS (32 EXHIBITS + CUSTOM GLB UPLOAD) */}
      {subTab === 'museum' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 32 interactive 3D exhibits (Volcano, T-Rex, Aircraft, DNA, Pyramids, Engine...)..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlySaved((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border text-xs font-semibold ${
                    onlySaved
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Saved ({gameState.savedModels.length})</span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-blue-300 dark:border-sky-700 bg-blue-50 dark:bg-sky-950/50 text-blue-700 dark:text-sky-300 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Load .GLB/.GLTF</span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    onChange={handleUploadGltf}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setCategory(ct.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    category === ct.id
                      ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {ct.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <ThreeModelViewport
                modelId={selectedModelId}
                heightClass="h-[460px]"
                language={language}
                customGltfUrl={customUrl}
                customTitle={customTitle}
                isSaved={gameState.savedModels.includes(selectedModelId)}
                onToggleSave={toggleSavedModel}
                onEarnXp={(xp, meta) => awardPoints(xp, meta)}
                onAskStudyFlowAi={() => onNavigateTab('study-flow-ai')}
              />
            </div>

            <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col h-[560px]">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Museum Exhibit Hall ({filteredExhibits.length})
              </h2>
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredExhibits.map((ex) => {
                  const active = selectedModelId === ex.id && !customUrl;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => handleSelectBuiltin(ex.id)}
                      className={`w-full text-start p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{ex.title}</span>
                        {gameState.savedModels.includes(ex.id) && (
                          <Bookmark className="w-3 h-3 shrink-0 text-amber-400" />
                        )}
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 truncate ${
                          active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {ex.categoryLabel} · {ex.curriculumTag}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: AI 3D CONCEPT EXPLORER */}
      {subTab === 'ai-explorer' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAiConceptExplore}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3"
          >
            <input
              type="text"
              value={aiTopicQuery}
              onChange={(e) => setAiTopicQuery(e.target.value)}
              placeholder="Search any concept to inspect in 3D (e.g. Black Hole Event Horizon, Human Heart Valves, Solar Wind Turbine)..."
              className="flex-1 min-w-[240px] h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              disabled={aiExplorerLoading}
              className="h-10 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
            >
              {aiExplorerLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{aiExplorerLoading ? 'Synthesizing...' : 'Generate 3D Concept Guide'}</span>
            </button>
          </form>

          {aiExplorerError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-300">
              {aiExplorerError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <ThreeModelViewport
                modelId={aiMatchedModelId}
                heightClass="h-[430px]"
                language={language}
                isSaved={gameState.savedModels.includes(aiMatchedModelId)}
                onToggleSave={toggleSavedModel}
                onEarnXp={(xp, meta) => awardPoints(xp, meta)}
              />
            </div>

            <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {aiExplorerData ? aiExplorerData.title : `Paired Interactive 3D Stage`}
              </h3>
              {aiExplorerData ? (
                <div className="space-y-3">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiExplorerData.overview}
                  </p>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="font-semibold text-blue-700 dark:text-sky-400">Structural Deep-Dive</p>
                    <p className="text-slate-600 dark:text-slate-300">{aiExplorerData.partExplanation}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="font-semibold text-amber-600 dark:text-amber-400">Key Formulas</p>
                    <ul className="font-mono-tabular space-y-0.5">
                      {aiExplorerData.formulas.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    <strong>Curriculum Link:</strong> {aiExplorerData.curriculumNotes}
                  </p>
                </div>
              ) : (
                <p className="text-slate-500 leading-relaxed">
                  Type any topic above and click Generate 3D Concept Guide to automatically pair the closest interactive 3D exhibit with a live Gemini study guide, formulas, and curriculum takeaways.
                </p>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: FUTURISTIC EDUCATIONAL SKILL TREE */}
      {subTab === 'skill-tree' && (
        <div className="space-y-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <h2 className="text-sm font-semibold text-sky-400">
                Futuristic STEM & Space Mastery Skill Tree
              </h2>
              <p className="text-slate-400">
                Unlock Tier 2 & Tier 3 mastery nodes sequentially using your earned XP ({activeXp} XP) or Coins ({gameState.coins} Coins).
              </p>
            </div>
            <span className="font-mono-tabular px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-400">
              {gameState.unlockedSkills.length} / {SKILL_TREE_NODES.length} Nodes Unlocked
            </span>
          </div>

          {skillMsg && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-sky-950/50 border border-blue-200 dark:border-sky-800 text-xs font-medium text-blue-800 dark:text-sky-300">
              {skillMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((branch) => {
              const nodes = SKILL_TREE_NODES.filter((n) => n.branch === branch);
              return (
                <section
                  key={branch}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {branch}
                  </h3>
                  <div className="space-y-2.5">
                    {nodes.map((node) => {
                      const unlocked = gameState.unlockedSkills.includes(node.id);
                      const prereqMet = !node.prereqId || gameState.unlockedSkills.includes(node.prereqId);
                      return (
                        <div
                          key={node.id}
                          className={`p-3 rounded-xl border text-xs space-y-2 ${
                            unlocked
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                              : prereqMet
                              ? 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                              : 'bg-slate-100/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-65'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-tabular text-[10px] uppercase text-blue-700 dark:text-sky-400 font-semibold">
                              Tier {node.tier}
                            </span>
                            {unlocked ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{node.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{node.summary}</p>
                          {!unlocked && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = unlockSkill(node.id);
                                if (res.ok) {
                                  playInteractiveSound('quest');
                                  setSkillMsg(`Unlocked "${node.title}" (+25 XP, +1 Gem)!`);
                                } else {
                                  setSkillMsg(res.reason || 'Cannot unlock yet.');
                                }
                              }}
                              className="w-full py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-[11px] font-semibold"
                            >
                              Unlock ({node.xpCost} XP or 80 Coins)
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: 3D VIRTUAL UNIVERSITY & STUDENT GALLERY */}
      {subTab === 'university' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {UNIVERSITY_DEPARTMENTS.map((dept) => {
              const selected = dept.id === activeDept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setActiveDeptId(dept.id)}
                  className={`text-start p-4 rounded-2xl border transition-colors ${
                    selected
                      ? 'bg-slate-950 text-white border-sky-500 shadow-lg'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  <p className={`text-[11px] font-mono-tabular font-semibold ${dept.accentClass}`}>
                    {dept.credits} Credits · {dept.chairAvatarName}
                  </p>
                  <h3 className="text-xs sm:text-sm font-semibold mt-1">{dept.name}</h3>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <ThreeModelViewport
                modelId={activeDept.linkedModelId}
                heightClass="h-[390px]"
                language={language}
                isSaved={gameState.savedModels.includes(activeDept.linkedModelId)}
                onToggleSave={toggleSavedModel}
                onEarnXp={(xp, meta) => awardPoints(xp, meta)}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                <p className="text-[11px] font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                  Department Chair: {activeDept.chairTitle}
                </p>
                <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  {activeDept.name}
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-700 dark:text-slate-300">
                  {activeDept.courses.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('avatar-classroom')}
                    className="flex-1 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold"
                  >
                    Enter 3D Lecture Hall
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('exams')}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>University Exams</span>
                  </button>
                </div>
              </section>

              {/* Student Achievement Gallery */}
              <section className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-white space-y-3 text-xs">
                <div className="flex items-center gap-2 text-amber-400 font-semibold">
                  <Award className="w-4 h-4" />
                  <span>Student 3D Achievement Showcase</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 font-mono-tabular">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-slate-400 text-[10px]">Missions Cleared</p>
                    <p className="text-sm font-bold text-emerald-400">{gameState.completedMissions.length} / 7</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-slate-400 text-[10px]">Science Races Won</p>
                    <p className="text-sm font-bold text-sky-400">{gameState.racesWon}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-slate-400 text-[10px]">Skills Mastered</p>
                    <p className="text-sm font-bold text-violet-400">{gameState.unlockedSkills.length}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <p className="text-slate-400 text-[10px]">Saved 3D Exhibits</p>
                    <p className="text-sm font-bold text-amber-400">{gameState.savedModels.length}</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
