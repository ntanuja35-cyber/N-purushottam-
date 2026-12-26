import { useEffect, useMemo, useRef, useState } from 'react';
import { speakClearVoice, stopNaturalVoice } from '../../services/naturalVoiceService';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  HelpCircle,
  Loader2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { THREE_EXHIBITS, ThreeExhibitSpec, ThreeModelId } from '../../data/knowledgeUniverseData';
import { buildExhibitModel, BuiltExhibitHandle, ExhibitAnimationParams } from '../../three/buildExhibitModel';
import {
  addStudioLightingRig,
  applyStudioEnvironment,
  createContactShadowPlane,
  createStudioRenderer,
  detectSoftwareGl,
  disposeThreeObject,
  playInteractiveSound,
  startPacedLoop,
} from '../../utils/threeStudio';
import { LanguageCode } from '../../i18n/types';

interface SelectedPartInfo {
  id: string;
  name: string;
  role: string;
  metric: string;
}

interface AiObjectExplanation {
  title: string;
  overview: string;
  partExplanation: string;
  formulas: string[];
  realWorldApplications: string[];
  curriculumNotes: string;
  funFact: string;
  quickQuiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface Procedural3DPart {
  id: string;
  label: string;
  role: string;
  shape: 'sphere' | 'box' | 'cylinder' | 'cone' | 'torus' | 'octahedron';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  glow?: boolean;
  spinSpeed?: number;
}

export interface Procedural3DBlueprint {
  title: string;
  summary: string;
  suggestedBackdrop?: string;
  parts: Procedural3DPart[];
}

export type StudioLightingMood = 'night' | 'daylight' | 'sunset';

interface ThreeModelViewportProps {
  modelId: ThreeModelId;
  heightClass?: string;
  language?: LanguageCode;
  customGltfUrl?: string | null;
  customBlueprint?: Procedural3DBlueprint | null;
  customTitle?: string | null;
  modelTintColor?: string;
  backdropColor?: string;
  lightingMood?: StudioLightingMood;
  isSaved?: boolean;
  onToggleSave?: (id: ThreeModelId) => void;
  onEarnXp?: (xp: number, meta?: { quizzesPlayed?: number }) => void;
  onAskStudyFlowAi?: () => void;
}

function isSafeHexColor(hex?: string): hex is string {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function ThreeModelViewport({
  modelId,
  heightClass = 'h-[430px] sm:h-[490px]',
  language = 'en',
  customGltfUrl = null,
  customBlueprint = null,
  customTitle = null,
  modelTintColor = '',
  backdropColor = '',
  lightingMood = 'night',
  isSaved = false,
  onToggleSave,
  onEarnXp,
  onAskStudyFlowAi,
}: ThreeModelViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const activeGroupRef = useRef<THREE.Object3D | null>(null);
  const moodLightRef = useRef<THREE.HemisphereLight | null>(null);
  const defaultCamRef = useRef<{ pos: [number, number, number]; target: [number, number, number] }>({
    pos: [5.8, 4.2, 6.4],
    target: [0, 1.4, 0],
  });

  const spec: ThreeExhibitSpec = useMemo(
    () => THREE_EXHIBITS.find((e) => e.id === modelId) || THREE_EXHIBITS[0],
    [modelId]
  );

  const [playing, setPlaying] = useState(true);
  const [intensity, setIntensity] = useState<number>(spec.defaultParams?.intensity ?? 0.65);
  const [explode, setExplode] = useState<number>(spec.defaultParams?.cutaway ? 0.35 : 0);
  const [wireframe, setWireframe] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [selectedPart, setSelectedPart] = useState<SelectedPartInfo | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // AI Tutor panel inside viewport
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiData, setAiData] = useState<AiObjectExplanation | null>(null);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizRewarded, setQuizRewarded] = useState(false);
  const [gltfStatus, setGltfStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const paramsRef = useRef<ExhibitAnimationParams>({
    intensity,
    explode,
    playing,
    wireframe,
  });

  useEffect(() => {
    paramsRef.current = { intensity, explode, playing, wireframe };
  }, [intensity, explode, playing, wireframe]);

  useEffect(() => {
    setSelectedPart(
      spec.parts[0]
        ? {
            id: spec.parts[0].id,
            name: spec.parts[0].name,
            role: spec.parts[0].role,
            metric: spec.parts[0].formulaOrMetric,
          }
        : null
    );
    setIntensity(spec.defaultParams?.intensity ?? 0.65);
    setExplode(spec.defaultParams?.cutaway ? 0.35 : 0);
    setAiData(null);
    setAiError(null);
    setQuizChoice(null);
    setQuizRewarded(false);
  }, [modelId, spec]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    const initBg = isSafeHexColor(backdropColor)
      ? backdropColor
      : lightingMood === 'daylight'
      ? '#dbeafe'
      : lightingMood === 'sunset'
      ? '#2d1424'
      : '#060b18';
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.014);
    sceneRef.current = scene;

    const w = Math.max(240, container.clientWidth || 640);
    const h = Math.max(220, container.clientHeight || 440);
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 160);
    cameraRef.current = camera;

    const envTex = applyStudioEnvironment(renderer, scene);
    addStudioLightingRig(scene, 12);
    const moodHemi = new THREE.HemisphereLight(
      lightingMood === 'daylight' ? 0xffffff : lightingMood === 'sunset' ? 0xffb38a : 0x93c5fd,
      lightingMood === 'daylight' ? 0x94a3b8 : 0x0f172a,
      lightingMood === 'daylight' ? 1.15 : lightingMood === 'sunset' ? 0.75 : 0.35
    );
    scene.add(moodHemi);
    moodLightRef.current = moodHemi;

    const contactShadow = createContactShadowPlane(4.8, 0.45);
    scene.add(contactShadow);

    // Subtle ground grid ring for spatial grounding
    const ringGeo = new THREE.RingGeometry(3.8, 3.88, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isSafeHexColor(modelTintColor) ? modelTintColor : 0x38bdf8,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    ringMatRef.current = ringMat;
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.6;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.94;
    controlsRef.current = controls;

    let exhibitHandle: BuiltExhibitHandle | null = null;
    let customGroup: THREE.Group | null = null;
    let customClickables: THREE.Object3D[] = [];
    let isDisposed = false;

    if (customGltfUrl) {
      setGltfStatus('loading');
      camera.position.set(5.2, 3.6, 5.6);
      controls.target.set(0, 1.2, 0);
      defaultCamRef.current = { pos: [5.2, 3.6, 5.6], target: [0, 1.2, 0] };
      const loader = new GLTFLoader();
      loader.load(
        customGltfUrl,
        (gltf) => {
          if (isDisposed) {
            disposeThreeObject(gltf.scene);
            return;
          }
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 3.8 / maxSpan;
          model.scale.setScalar(scale);
          box.setFromObject(model);
          const center = new THREE.Vector3();
          box.getCenter(center);
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= box.min.y;

          let idx = 1;
          model.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.userData.partId = `mesh-${idx}`;
              mesh.userData.partName = mesh.name || `Mesh Component #${idx}`;
              mesh.userData.partRole = 'Imported 3D geometry mesh loaded in the PBR studio viewer.';
              mesh.userData.partMetric = `Vertices: ${mesh.geometry?.attributes?.position?.count ?? 0}`;
              customClickables.push(mesh);
              idx += 1;
            }
          });
          customGroup = model;
          activeGroupRef.current = model;
          scene.add(model);
          setGltfStatus('idle');
        },
        undefined,
        () => {
          if (!isDisposed) setGltfStatus('error');
        }
      );
    } else if (customBlueprint && customBlueprint.parts.length > 0) {
      setGltfStatus('idle');
      const bpGroup = new THREE.Group();
      customBlueprint.parts.forEach((p, idx) => {
        let geo: THREE.BufferGeometry;
        switch (p.shape) {
          case 'box':
            geo = new THREE.BoxGeometry(1, 1, 1);
            break;
          case 'cylinder':
            geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
            break;
          case 'cone':
            geo = new THREE.ConeGeometry(0.55, 1, 28);
            break;
          case 'torus':
            geo = new THREE.TorusGeometry(0.55, 0.16, 18, 42);
            break;
          case 'octahedron':
            geo = new THREE.OctahedronGeometry(0.6, 0);
            break;
          default:
            geo = new THREE.SphereGeometry(0.55, 28, 20);
        }
        const safeCol = isSafeHexColor(p.color) ? p.color : '#4f46e5';
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(safeCol),
          metalness: typeof p.metalness === 'number' ? Math.max(0, Math.min(1, p.metalness)) : 0.25,
          roughness: typeof p.roughness === 'number' ? Math.max(0.08, Math.min(0.98, p.roughness)) : 0.45,
          emissive: p.glow ? new THREE.Color(safeCol) : new THREE.Color(0x000000),
          emissiveIntensity: p.glow ? 0.65 : 0,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(p.position[0] || 0, p.position[1] || 1, p.position[2] || 0);
        mesh.rotation.set(p.rotation[0] || 0, p.rotation[1] || 0, p.rotation[2] || 0);
        mesh.scale.set(
          Math.max(0.08, p.scale[0] || 0.6),
          Math.max(0.08, p.scale[1] || 0.6),
          Math.max(0.08, p.scale[2] || 0.6)
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.partId = p.id || `bp-${idx + 1}`;
        mesh.userData.partName = p.label;
        mesh.userData.partRole = p.role;
        mesh.userData.partMetric = `Direct 3D · ${p.shape}`;
        mesh.userData.spinSpeed = typeof p.spinSpeed === 'number' ? p.spinSpeed : 0;
        bpGroup.add(mesh);
        customClickables.push(mesh);
      });
      const box = new THREE.Box3().setFromObject(bpGroup);
      if (Number.isFinite(box.min.y)) {
        bpGroup.position.y -= box.min.y;
      }
      customGroup = bpGroup;
      activeGroupRef.current = bpGroup;
      scene.add(bpGroup);
      camera.position.set(5.4, 3.8, 5.8);
      controls.target.set(0, 1.35, 0);
      defaultCamRef.current = { pos: [5.4, 3.8, 5.8], target: [0, 1.35, 0] };
    } else {
      setGltfStatus('idle');
      exhibitHandle = buildExhibitModel(modelId, renderer);
      activeGroupRef.current = exhibitHandle.group;
      scene.add(exhibitHandle.group);
      camera.position.set(...exhibitHandle.cameraPos);
      controls.target.set(...exhibitHandle.targetPos);
      defaultCamRef.current = { pos: exhibitHandle.cameraPos, target: exhibitHandle.targetPos };
    }
    controls.update();

    const applyTintToGroup = (root: THREE.Object3D | null, hex: string) => {
      if (!root) return;
      const useTint = isSafeHexColor(hex);
      const tintColor = useTint ? new THREE.Color(hex) : null;
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (!std || !std.color) return;
          // Preserve textured floors/terrain/water planes so lighting stays natural
          const nameLower = `${mesh.name || ''} ${String(mesh.userData?.partName || '')}`.toLowerCase();
          if (nameLower.includes('floor') || nameLower.includes('ocean') || nameLower.includes('water')) {
            return;
          }
          if (!std.userData.__origColor) {
            std.userData.__origColor = std.color.clone();
          }
          if (std.emissive && !std.userData.__origEmissive) {
            std.userData.__origEmissive = std.emissive.clone();
          }
          const origCol = std.userData.__origColor as THREE.Color;
          if (tintColor) {
            std.color.copy(origCol).lerp(tintColor, 0.72);
            if (std.emissive && std.emissiveIntensity > 0) {
              std.emissive.copy(tintColor);
            }
          } else {
            std.color.copy(origCol);
            if (std.emissive && std.userData.__origEmissive) {
              std.emissive.copy(std.userData.__origEmissive as THREE.Color);
            }
          }
          std.needsUpdate = true;
        });
      });
    };

    if (isSafeHexColor(modelTintColor)) {
      applyTintToGroup(activeGroupRef.current, modelTintColor);
    }

    // Raycast click handler (only triggers on short click, not camera orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const targets = customGltfUrl || customBlueprint ? customClickables : exhibitHandle?.clickables || [];
      if (targets.length === 0) return;
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.partName) {
          obj = obj.parent;
        }
        if (obj?.userData?.partName) {
          setSelectedPart({
            id: String(obj.userData.partId || 'part'),
            name: String(obj.userData.partName),
            role: String(obj.userData.partRole || ''),
            metric: String(obj.userData.partMetric || ''),
          });
          playInteractiveSound('select');
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver keeps WebGL crisp on layout transitions
    const handleResize = () => {
      if (!mountRef.current) return;
      const nw = Math.max(240, mountRef.current.clientWidth);
      const nh = Math.max(220, mountRef.current.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const stopLoop = startPacedLoop(renderer, isSoftwareGl, (dt, elapsed) => {
      const p = paramsRef.current;
      if (exhibitHandle) {
        exhibitHandle.update(dt, elapsed, p);
      } else if (customGroup) {
        if (p.playing) {
          customGroup.rotation.y += dt * (0.25 + p.intensity * 0.9);
        }
        customGroup.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (p.playing && typeof mesh.userData?.spinSpeed === 'number' && mesh.userData.spinSpeed !== 0) {
            mesh.rotation.y += dt * mesh.userData.spinSpeed;
          }
          const m = mesh.material;
          if (m && !Array.isArray(m) && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = p.wireframe;
          }
        });
      }
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      isDisposed = true;
      stopLoop();
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      if (exhibitHandle) disposeThreeObject(exhibitHandle.group);
      if (customGroup) disposeThreeObject(customGroup);
      disposeThreeObject(contactShadow);
      disposeThreeObject(ring);
      sceneRef.current = null;
      activeGroupRef.current = null;
      ringMatRef.current = null;
      moodLightRef.current = null;
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [modelId, customGltfUrl, customBlueprint]);

  // Live 3D Backdrop & Lighting Mood updates (no scene rebuild flicker!)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const bgHex = isSafeHexColor(backdropColor)
      ? backdropColor
      : lightingMood === 'daylight'
      ? '#dbeafe'
      : lightingMood === 'sunset'
      ? '#2d1424'
      : '#060b18';
    const nextColor = new THREE.Color(bgHex);
    scene.background = nextColor;
    scene.fog = new THREE.FogExp2(bgHex, 0.014);

    const hemi = moodLightRef.current;
    if (hemi) {
      if (lightingMood === 'daylight') {
        hemi.color.setHex(0xffffff);
        hemi.groundColor.setHex(0x94a3b8);
        hemi.intensity = 1.25;
      } else if (lightingMood === 'sunset') {
        hemi.color.setHex(0xffb38a);
        hemi.groundColor.setHex(0x3b1d2e);
        hemi.intensity = 0.85;
      } else {
        hemi.color.setHex(0x93c5fd);
        hemi.groundColor.setHex(0x0f172a);
        hemi.intensity = 0.4;
      }
    }
  }, [backdropColor, lightingMood]);

  // Live 3D Model Color Tint & Glowing Parts Recoloring
  useEffect(() => {
    const root = activeGroupRef.current;
    if (ringMatRef.current) {
      ringMatRef.current.color.set(isSafeHexColor(modelTintColor) ? modelTintColor : '#38bdf8');
    }
    if (!root) return;
    const useTint = isSafeHexColor(modelTintColor);
    const tintColor = useTint ? new THREE.Color(modelTintColor) : null;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const nameLower = `${mesh.name || ''} ${String(mesh.userData?.partName || '')}`.toLowerCase();
      if (nameLower.includes('floor') || nameLower.includes('ocean') || nameLower.includes('water')) {
        return;
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (!std || !std.color) return;
        if (!std.userData.__origColor) {
          std.userData.__origColor = std.color.clone();
        }
        if (std.emissive && !std.userData.__origEmissive) {
          std.userData.__origEmissive = std.emissive.clone();
        }
        const origCol = std.userData.__origColor as THREE.Color;
        if (tintColor) {
          std.color.copy(origCol).lerp(tintColor, 0.72);
          if (std.emissive && std.emissiveIntensity > 0) {
            std.emissive.copy(tintColor);
          }
        } else {
          std.color.copy(origCol);
          if (std.emissive && std.userData.__origEmissive) {
            std.emissive.copy(std.userData.__origEmissive as THREE.Color);
          }
        }
        std.needsUpdate = true;
      });
    });
  }, [modelTintColor, modelId, customBlueprint]);

  useEffect(() => {
    return () => {
      stopNaturalVoice();
    };
  }, [modelId]);

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(...defaultCamRef.current.pos);
    controlsRef.current.target.set(...defaultCamRef.current.target);
    controlsRef.current.update();
  };

  const handleSpeak = () => {
    if (speaking) {
      stopNaturalVoice();
      setSpeaking(false);
      return;
    }
    const text = selectedPart
      ? `${customTitle || spec.title}. Selected component: ${selectedPart.name}. ${selectedPart.role}. Key metric: ${selectedPart.metric}.`
      : `${customTitle || spec.title}. ${spec.summary}`;
    void speakClearVoice(text, {
      language,
      speed: 'normal',
      voiceName: 'Kore',
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleAskAi = async () => {
    setShowAiPanel(true);
    setAiLoading(true);
    setAiError(null);
    setQuizChoice(null);
    setQuizRewarded(false);
    try {
      const resp = await fetch('/api/explain-3d-object', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId,
          title: customTitle || spec.title,
          selectedPart: selectedPart?.name,
          question: aiQuestion.trim() || undefined,
          targetLanguage: language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.overview) {
        throw new Error(data?.error || 'Could not load 3D AI explanation.');
      }
      setAiData(data as AiObjectExplanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to connect to AI Tutor.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Main Interactive WebGL Stage */}
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-xl`}
      >
        {/* Dedicated Empty Three.js Canvas Mount */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Top-Left Compact Header Tag (Solid surface — zero backdrop-blur) */}
        <div className="absolute top-3 left-3 max-w-[68%] pointer-events-auto">
          <div className="px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-800 text-slate-100 shadow-lg">
            <p className="text-[10px] font-mono-tabular uppercase tracking-wider text-sky-400">
              {spec.categoryLabel} · {spec.curriculumTag}
            </p>
            <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
              {customTitle || spec.title}
            </h3>
          </div>
        </div>

        {/* Top-Right Quick Actions (Solid surface) */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 pointer-events-auto">
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(modelId)}
              title={isSaved ? 'Saved in 3D Favorites' : 'Save 3D Model'}
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-medium transition-colors ${
                isSaved
                  ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold'
                  : 'bg-slate-950/92 border-slate-700 text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-700 bg-slate-950/92 text-slate-100 hover:bg-slate-900 text-xs font-medium"
          >
            {speaking ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-sky-400" />}
            <span className="hidden sm:inline">{speaking ? 'Stop Voice' : 'Voice Guide'}</span>
          </button>
          <button
            type="button"
            onClick={handleAskAi}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Tutor</span>
          </button>
        </div>

        {gltfStatus === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 pointer-events-none">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-sky-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading custom 3D model (.glb/.gltf)...</span>
            </div>
          </div>
        )}
        {gltfStatus === 'error' && (
          <div className="absolute inset-x-4 top-16 p-3 rounded-xl bg-rose-950/95 border border-rose-700 text-xs text-rose-200">
            Could not parse that `.glb`/`.gltf` file. Try a standard binary `.glb` model with embedded textures.
          </div>
        )}

        {/* Selected Component Callout Pill-Free Card */}
        {selectedPart && (
          <div className="absolute left-3 bottom-16 sm:bottom-14 max-w-sm pointer-events-auto">
            <div className="p-2.5 rounded-xl bg-slate-950/92 border border-sky-500/40 text-xs text-slate-200 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sky-300">{selectedPart.name}</span>
                <span className="font-mono-tabular text-[10px] text-amber-300">{selectedPart.metric}</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug line-clamp-2">{selectedPart.role}</p>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Controls Dock (Zero backdrop-blur) */}
        <div className="absolute bottom-3 right-3 left-3 flex flex-col items-end pointer-events-none">
          {showControls && (
            <div className="pointer-events-auto w-full sm:w-auto bg-slate-950/92 border border-slate-800 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200 shadow-xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? 'Pause' : 'Animate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs ${
                    wireframe ? 'bg-sky-600 border-sky-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Wire</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCamera}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    {modelId === 'volcano' ? 'Eruption' : 'Speed/Power'}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value))}
                    className="w-20 accent-sky-500"
                  />
                </label>

                <label className="inline-flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Explode / Layer</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explode}
                    onChange={(e) => setExplode(Number(e.target.value))}
                    className="w-20 accent-violet-500"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setShowControls(false)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Hide Controls</span>
                </button>
              </div>
            </div>
          )}

          {!showControls && (
            <button
              type="button"
              onClick={() => setShowControls(true)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/92 border border-slate-700 text-xs text-slate-200 hover:bg-slate-900"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
              <span>Show Controls</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clickable Parts Quick Strip & Formula */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            Drag to rotate 360° · Scroll to zoom · Right-drag to pan · Click any 3D part or chip below:
          </span>
          <span className="font-mono-tabular text-[11px] text-blue-700 dark:text-sky-400 font-semibold">
            {spec.keyFormula}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {spec.parts.map((part) => {
            const active = selectedPart?.id === part.id;
            return (
              <button
                key={part.id}
                type="button"
                onClick={() => {
                  setSelectedPart({
                    id: part.id,
                    name: part.name,
                    role: part.role,
                    metric: part.formulaOrMetric,
                  });
                  playInteractiveSound('select');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                  active
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 font-semibold'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                }`}
              >
                {part.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Interactive Tutor & Quiz Drawer */}
      {showAiPanel && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 text-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <h4 className="text-sm font-semibold">
                AI 3D Concept Tutor · {customTitle || spec.title}
                {selectedPart ? ` (${selectedPart.name})` : ''}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              {onAskStudyFlowAi && (
                <button
                  type="button"
                  onClick={onAskStudyFlowAi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-sky-300"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Full Chat AI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAiPanel(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder={`Ask about ${selectedPart?.name || spec.title}...`}
              className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAskAi}
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-semibold text-white"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{aiLoading ? 'Analyzing...' : 'Explain in 3D'}</span>
            </button>
          </div>

          {aiError && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-700 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          {aiData && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-slate-200 leading-relaxed">{aiData.overview}</p>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <p className="font-semibold text-sky-400">Selected Part Deep-Dive</p>
                  <p className="text-slate-300 leading-relaxed">{aiData.partExplanation}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <p className="font-semibold text-amber-300">Key Formulas</p>
                    <ul className="space-y-1 font-mono-tabular text-[11px] text-slate-300">
                      {aiData.formulas.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <p className="font-semibold text-emerald-400">Real-World Uses</p>
                    <ul className="space-y-1 text-slate-300 list-disc pl-4">
                      {aiData.realWorldApplications.map((app, i) => (
                        <li key={i}>{app}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  <strong className="text-slate-200">Exam Note:</strong> {aiData.curriculumNotes} ·{' '}
                  <strong className="text-amber-300">Fun Fact:</strong> {aiData.funFact}
                </p>
              </div>

              <div className="lg:col-span-5 p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5 h-fit">
                <div className="flex items-center gap-1.5 text-sky-400 font-semibold">
                  <HelpCircle className="w-4 h-4" />
                  <span>Quick 3D Knowledge Check (+15 XP)</span>
                </div>
                <p className="text-slate-100 font-medium leading-snug">{aiData.quickQuiz.question}</p>
                <div className="space-y-1.5">
                  {aiData.quickQuiz.options.map((opt, idx) => {
                    const picked = quizChoice === idx;
                    const isCorrect = idx === aiData.quickQuiz.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={quizChoice !== null}
                        onClick={() => {
                          setQuizChoice(idx);
                          if (isCorrect && !quizRewarded) {
                            setQuizRewarded(true);
                            playInteractiveSound('quest');
                            onEarnXp?.(15, { quizzesPlayed: 1 });
                          }
                        }}
                        className={`w-full text-start px-3 py-2 rounded-lg border text-xs transition-colors ${
                          quizChoice === null
                            ? 'bg-slate-950 border-slate-700 hover:border-sky-500 text-slate-200'
                            : isCorrect
                            ? 'bg-emerald-950 border-emerald-500 text-emerald-200 font-semibold'
                            : picked
                            ? 'bg-rose-950 border-rose-500 text-rose-200'
                            : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizChoice !== null && (
                  <p className="text-[11px] text-sky-300 bg-slate-950 p-2 rounded-lg border border-slate-800">
                    {aiData.quickQuiz.explanation}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
