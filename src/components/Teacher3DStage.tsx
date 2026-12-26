import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  addStudioLightingRig,
  applyStudioEnvironment,
  createContactShadowPlane,
  createStudioRenderer,
  detectSoftwareGl,
  disposeThreeObject,
  startPacedLoop,
} from '../utils/threeStudio';
import {
  AVATAR_TEACHER_PROFILES,
  AvatarExpression,
  AvatarTeacherId,
} from '../services/avatarLessonService';

export type AvatarCameraPreset = 'portrait' | 'classroom' | 'board';

interface Teacher3DStageProps {
  teacherId: AvatarTeacherId;
  isSpeaking: boolean;
  isPaused?: boolean;
  isListening?: boolean;
  expression: AvatarExpression;
  speechSpeed: 'slow' | 'normal' | 'fast';
  boardTitle?: string;
  boardFormula?: string;
  boardSubject?: string;
  cameraPreset: AvatarCameraPreset;
  className?: string;
}

const _camTargetPos = new THREE.Vector3();
const _orbitTargetPos = new THREE.Vector3();

function paintMiniSmartboard(
  canvas: HTMLCanvasElement,
  subject: string,
  title: string,
  formula: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#052e2b');
  bg.addColorStop(1, '#0b3b36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle chalk grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Border glow
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subject badge
  ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.fillRect(28, 26, Math.min(240, subject.length * 12 + 32), 30);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(subject.toUpperCase().slice(0, 22), 42, 47);

  // Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, "Noto Sans Telugu", sans-serif';
  const cleanTitle = (title || 'StudyFlow AI Live Class').slice(0, 38);
  ctx.fillText(cleanTitle, 28, 98);

  // Accent divider
  ctx.fillStyle = '#34d399';
  ctx.fillRect(28, 114, 160, 4);

  // Formula box
  if (formula) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.fillRect(28, 140, w - 56, 72);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 140, w - 56, 72);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 24px ui-monospace, "Noto Sans Telugu", monospace';
    ctx.fillText(formula.slice(0, 34), 46, 184);
  } else {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px system-ui, "Noto Sans Telugu", sans-serif';
    ctx.fillText('Interactive Whiteboard Synchronized', 28, 178);
  }
}

export function Teacher3DStage({
  teacherId,
  isSpeaking,
  isPaused = false,
  isListening = false,
  expression,
  speechSpeed,
  boardTitle = 'Live 3D Classroom',
  boardFormula = '',
  boardSubject = 'StudyFlow AI',
  cameraPreset,
  className = '',
}: Teacher3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    teacherId,
    isSpeaking,
    isPaused,
    isListening,
    expression,
    speechSpeed,
    cameraPreset,
    manualControl: false,
  });
  const boardTexRef = useRef<{ canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } | null>(null);
  const applyProfileRef = useRef<((id: AvatarTeacherId) => void) | null>(null);

  useEffect(() => {
    const prevPreset = stateRef.current.cameraPreset;
    stateRef.current.teacherId = teacherId;
    stateRef.current.isSpeaking = isSpeaking && !isPaused;
    stateRef.current.isPaused = isPaused;
    stateRef.current.isListening = isListening;
    stateRef.current.expression = expression;
    stateRef.current.speechSpeed = speechSpeed;
    stateRef.current.cameraPreset = cameraPreset;
    if (prevPreset !== cameraPreset) {
      stateRef.current.manualControl = false;
    }
    applyProfileRef.current?.(teacherId);
  }, [teacherId, isSpeaking, isPaused, isListening, expression, speechSpeed, cameraPreset]);

  useEffect(() => {
    if (boardTexRef.current) {
      paintMiniSmartboard(boardTexRef.current.canvas, boardSubject, boardTitle, boardFormula);
      boardTexRef.current.tex.needsUpdate = true;
    }
  }, [boardSubject, boardTitle, boardFormula]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1224);
    scene.fog = new THREE.FogExp2(0x0b1224, 0.055);

    const w = Math.max(260, container.clientWidth || 440);
    const h = Math.max(220, container.clientHeight || 340);
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
    camera.position.set(0.15, 2.05, 4.15);

    const envTex = applyStudioEnvironment(renderer, scene);
    addStudioLightingRig(scene, 9);

    // Subtle warm bounce light from smartboard/desk
    const deskFill = new THREE.PointLight(0x38bdf8, 0.85, 8, 2);
    deskFill.position.set(0.9, 1.5, 1.4);
    scene.add(deskFill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.target.set(0, 1.82, -0.05);
    controls.minDistance = 2.1;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minAzimuthAngle = -Math.PI * 0.35;
    controls.maxAzimuthAngle = Math.PI * 0.35;
    controls.update();

    const onControlStart = () => {
      stateRef.current.manualControl = true;
    };
    controls.addEventListener('start', onControlStart);

    // ---- 3D CLASSROOM ENVIRONMENT ----
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.8, 0.2, 36),
      new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.55, metalness: 0.18 })
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    const stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.025, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = 0.02;
    scene.add(stageRing);

    const contactShadow = createContactShadowPlane(1.15, 0.52);
    contactShadow.position.set(-0.22, 0.02, 0);
    scene.add(contactShadow);

    // Back architectural wall panel
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(11, 5.2, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82 })
    );
    backWall.position.set(0, 2.5, -1.75);
    scene.add(backWall);

    // Smartboard behind teacher with live CanvasTexture
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 640;
    boardCanvas.height = 280;
    paintMiniSmartboard(boardCanvas, boardSubject, boardTitle, boardFormula);
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    boardTexRef.current = { canvas: boardCanvas, tex: boardTex };

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 2.25, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.3 })
    );
    boardFrame.position.set(0.35, 2.32, -1.45);
    boardFrame.castShadow = true;

    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.62, 1.98),
      new THREE.MeshStandardMaterial({
        map: boardTex,
        emissiveMap: boardTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.38,
        roughness: 0.45,
      })
    );
    boardScreen.position.set(0.35, 2.32, -1.38);

    const boardTray = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.06, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.25 })
    );
    boardTray.position.set(0.35, 1.21, -1.33);
    scene.add(boardFrame, boardScreen, boardTray);

    // Sleek podium + holographic floating emblem
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(1.22, 0, 0.32);
    const podiumBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 })
    );
    podiumBase.position.y = 0.04;
    const podiumBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.96, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 })
    );
    podiumBody.position.y = 0.54;
    podiumBody.castShadow = true;
    const podiumTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.06, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 })
    );
    podiumTop.position.y = 1.04;
    podiumTop.rotation.x = 0.12;
    const holoOrb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.2, 1),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.0,
        wireframe: true,
      })
    );
    holoOrb.position.set(0, 1.44, 0);
    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.012, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0x818cf8,
        emissive: 0x6366f1,
        emissiveIntensity: 0.85,
      })
    );
    holoRing.position.set(0, 1.44, 0);
    podiumGroup.add(podiumBase, podiumBody, podiumTop, holoOrb, holoRing);
    scene.add(podiumGroup);

    // ---- ARTICULATED MULTI-PART 3D TEACHER AVATAR ----
    const teacherRoot = new THREE.Group();
    teacherRoot.position.set(-0.22, 0, 0);

    const coatMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.46, metalness: 0.08 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32, metalness: 0.35 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c6a0, roughness: 0.54, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.68, metalness: 0.06 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.3, metalness: 0.25 });
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xb45353, roughness: 0.42 });
    const mouthInnerMat = new THREE.MeshBasicMaterial({ color: 0x3b0d14 });
    const teethMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const irisMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 });
    const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.2 });

    // Lower body (grounded at y = 0)
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.72, 6, 12), pantsMat);
    legL.position.set(-0.13, 0.48, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.72, 6, 12), pantsMat);
    legR.position.set(0.13, 0.48, 0);
    legR.castShadow = true;

    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.25), shoeMat);
    shoeL.position.set(-0.13, 0.04, 0.05);
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.25), shoeMat);
    shoeR.position.set(0.13, 0.04, 0.05);

    // Traditional saree drape skirt (shown for Triveni Madam)
    const sareeSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.94, 20),
      coatMat
    );
    sareeSkirt.position.set(0, 0.5, 0);
    sareeSkirt.castShadow = true;
    const sareeHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.335, 0.345, 0.08, 20),
      accentMat
    );
    sareeHem.position.set(0, 0.07, 0);

    // Upper body pivot (breathing & posture sway)
    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.96, 0);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.78, 20), coatMat);
    torso.position.y = 0.42;
    torso.scale.set(1.12, 1, 0.72);
    torso.castShadow = true;

    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.56, 8, 14), coatMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.76, 0);
    shoulders.castShadow = true;

    const shirtPanel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.42, 12), shirtMat);
    shirtPanel.position.set(0, 0.62, 0.16);
    shirtPanel.scale.set(1, 1, 0.45);

    // Tie / Pendant / Saree pallu accents
    const tieMesh = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 6), accentMat);
    tieMesh.rotation.x = Math.PI;
    tieMesh.position.set(0, 0.54, 0.215);

    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.04), coatMat);
    lapelL.position.set(-0.11, 0.62, 0.185);
    lapelL.rotation.z = -0.24;
    const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.04), coatMat);
    lapelR.position.set(0.11, 0.62, 0.185);
    lapelR.rotation.z = 0.24;

    const sareePallu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.05), accentMat);
    sareePallu.position.set(-0.04, 0.46, 0.21);
    sareePallu.rotation.z = -0.38;

    const badgePin = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.045, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.75, roughness: 0.2 })
    );
    badgePin.position.set(0.18, 0.64, 0.21);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.2, 14), skinMat);
    neck.position.set(0, 0.9, 0.01);

    // Head Pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.15, 0.02);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 22), skinMat);
    cranium.scale.set(0.92, 1.08, 0.95);
    cranium.castShadow = true;

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), skinMat);
    chin.position.set(0, -0.15, 0.09);
    chin.scale.set(1.05, 0.82, 0.9);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.048, 10, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.225, -0.01, -0.01);
    earL.scale.set(0.48, 1.1, 0.7);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.225, -0.01, -0.01);
    earR.scale.set(0.48, 1.1, 0.7);

    // Nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 10), skinMat);
    nose.position.set(0, -0.02, 0.24);
    nose.rotation.x = Math.PI * 0.42;

    // Hair cap + female layered bob + bun (toggled by teacher profile)
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairTop.position.set(0, 0.035, -0.015);
    hairTop.scale.set(0.95, 1.08, 0.99);
    hairTop.rotation.x = -0.18;

    const hairBackFemale = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.34, 18, 1, false, Math.PI * 0.15, Math.PI * 1.7),
      hairMat
    );
    hairBackFemale.position.set(0, -0.11, -0.04);

    const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), hairMat);
    hairBun.position.set(0, -0.08, -0.26);
    const jasmineRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.018, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.4 })
    );
    jasmineRing.position.set(0, -0.08, -0.23);

    // Subtle traditional bindi for Triveni Madam
    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    bindi.position.set(0, 0.075, 0.228);

    // Eyes with eyelids & movable pupils
    const eyeGroupL = new THREE.Group();
    eyeGroupL.position.set(-0.082, 0.035, 0.205);
    const scleraL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), scleraMat);
    scleraL.scale.set(1.1, 0.85, 0.6);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), irisMat);
    pupilL.position.z = 0.016;
    const lidL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), skinMat);
    lidL.scale.set(1.18, 0.1, 0.72);
    lidL.position.set(0, 0.028, 0.005);
    eyeGroupL.add(scleraL, pupilL, lidL);

    const eyeGroupR = new THREE.Group();
    eyeGroupR.position.set(0.082, 0.035, 0.205);
    const scleraR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), scleraMat);
    scleraR.scale.set(1.1, 0.85, 0.6);
    const pupilR = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), irisMat);
    pupilR.position.z = 0.016;
    const lidR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), skinMat);
    lidR.scale.set(1.18, 0.1, 0.72);
    lidR.position.set(0, 0.028, 0.005);
    eyeGroupR.add(scleraR, pupilR, lidR);

    // Expressive Eyebrows
    const browL = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.068, 4, 8), hairMat);
    browL.rotation.z = Math.PI / 2;
    browL.position.set(-0.082, 0.09, 0.215);
    const browR = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.068, 4, 8), hairMat);
    browR.rotation.z = Math.PI / 2;
    browR.position.set(0.082, 0.09, 0.215);

    // Glasses (toggled per teacher)
    const glassesGroup = new THREE.Group();
    const rimGeo = new THREE.TorusGeometry(0.052, 0.007, 8, 22);
    const rimL = new THREE.Mesh(rimGeo, glassFrameMat);
    rimL.position.set(-0.082, 0.035, 0.238);
    const rimR = new THREE.Mesh(rimGeo, glassFrameMat);
    rimR.position.set(0.082, 0.035, 0.238);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.009, 0.009), glassFrameMat);
    bridge.position.set(0, 0.04, 0.24);
    glassesGroup.add(rimL, rimR, bridge);

    // Multi-part Lip-Sync Mouth (upper lip, dark interior, teeth, articulated lower lip)
    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.105, 0.212);
    const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.072, 4, 10), lipMat);
    upperLip.rotation.z = Math.PI / 2;
    upperLip.position.y = 0.012;
    const mouthCavity = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.042), mouthInnerMat);
    mouthCavity.position.set(0, -0.002, -0.002);
    mouthCavity.scale.y = 0.05;
    const teethRow = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.006), teethMat);
    teethRow.position.set(0, 0.006, 0.001);
    teethRow.visible = false;
    const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.066, 4, 10), lipMat);
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.y = -0.008;
    mouthGroup.add(upperLip, mouthCavity, teethRow, lowerLip);

    headPivot.add(
      cranium,
      chin,
      earL,
      earR,
      nose,
      hairTop,
      hairBackFemale,
      hairBun,
      jasmineRing,
      bindi,
      eyeGroupL,
      eyeGroupR,
      browL,
      browR,
      glassesGroup,
      mouthGroup
    );

    // Articulated Left Arm (shoulder + elbow + hand)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.37, 0.74, 0);
    const upperArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.28, 6, 12), coatMat);
    upperArmL.position.y = -0.18;
    upperArmL.castShadow = true;
    const elbowLPivot = new THREE.Group();
    elbowLPivot.position.set(0, -0.35, 0);
    const foreArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.26, 6, 12), coatMat);
    foreArmL.position.y = -0.16;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
    handL.position.y = -0.33;
    handL.scale.set(0.85, 1.15, 0.65);
    elbowLPivot.add(foreArmL, handL);
    armLPivot.add(upperArmL, elbowLPivot);

    // Articulated Right Arm (shoulder + elbow + hand + stylus/pointer)
    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.37, 0.74, 0);
    const upperArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.28, 6, 12), coatMat);
    upperArmR.position.y = -0.18;
    upperArmR.castShadow = true;
    const elbowRPivot = new THREE.Group();
    elbowRPivot.position.set(0, -0.35, 0);
    const foreArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.26, 6, 12), coatMat);
    foreArmR.position.y = -0.16;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
    handR.position.y = -0.33;
    handR.scale.set(0.85, 1.15, 0.65);
    const pointerStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.011, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.15 })
    );
    pointerStick.position.set(0.04, -0.46, 0.14);
    pointerStick.rotation.x = Math.PI * 0.34;
    const pointerTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    pointerTip.position.set(0, -0.21, 0);
    pointerStick.add(pointerTip);
    elbowRPivot.add(foreArmR, handR, pointerStick);
    armRPivot.add(upperArmR, elbowRPivot);

    upperBody.add(
      torso,
      shoulders,
      shirtPanel,
      tieMesh,
      lapelL,
      lapelR,
      sareePallu,
      badgePin,
      neck,
      headPivot,
      armLPivot,
      armRPivot
    );

    teacherRoot.add(legL, legR, shoeL, shoeR, sareeSkirt, sareeHem, upperBody);
    scene.add(teacherRoot);

    const applyProfile = (id: AvatarTeacherId) => {
      const profile =
        AVATAR_TEACHER_PROFILES.find((p) => p.id === id) || AVATAR_TEACHER_PROFILES[0];
      coatMat.color.setHex(profile.coatColor);
      accentMat.color.setHex(profile.accentColor);
      shirtMat.color.setHex(profile.shirtColor);
      skinMat.color.setHex(profile.skinColor);
      hairMat.color.setHex(profile.hairColor);

      const isFemale = profile.gender === 'female';
      const isSaree = Boolean(profile.isTraditionalSaree);

      hairBackFemale.visible = isFemale && !isSaree;
      hairBun.visible = isSaree;
      jasmineRing.visible = isSaree;
      bindi.visible = Boolean(profile.hasBindi);
      glassesGroup.visible = profile.hasGlasses;
      tieMesh.visible = !isFemale;
      lapelL.visible = !isSaree;
      lapelR.visible = !isSaree;
      sareePallu.visible = isSaree;
      sareeSkirt.visible = isSaree;
      sareeHem.visible = isSaree;
      legL.visible = !isSaree;
      legR.visible = !isSaree;
      torso.scale.set(isFemale ? 1.02 : 1.16, 1, isFemale ? 0.68 : 0.76);
      shoulders.scale.set(isFemale ? 0.88 : 1.04, 1, 1);
      lipMat.color.setHex(isFemale ? 0xb84a5b : 0x9c5a4f);
    };
    applyProfileRef.current = applyProfile;
    applyProfile(stateRef.current.teacherId);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let elapsed = 0;
    let blinkTimer = 2.6;
    let blinkAmount = 0;

    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(240, container.clientWidth || 440);
      const nh = Math.max(200, container.clientHeight || 340);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const stopLoop = startPacedLoop(renderer, isSoftwareGl, (delta) => {
      const dt = Math.min(delta, 0.08);
      elapsed += dt;

      const {
        isSpeaking: speaking,
        isListening: listening,
        expression: expr,
        speechSpeed: spd,
        cameraPreset: preset,
        manualControl,
      } = stateRef.current;

      const speedMult = spd === 'fast' ? 1.32 : spd === 'slow' ? 0.78 : 1.0;

      // Hologram ambient motion
      holoOrb.rotation.y += dt * 0.65;
      holoOrb.rotation.x += dt * 0.35;
      holoOrb.position.y = 1.44 + Math.sin(elapsed * 2.1) * 0.045;
      holoRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.4) * 0.15;
      holoRing.rotation.z -= dt * 0.8;

      // Smooth camera presets (cancelled if user manually orbits)
      if (!manualControl) {
        if (preset === 'portrait') {
          _camTargetPos.set(-0.18, 2.08, 2.75);
          _orbitTargetPos.set(-0.22, 1.98, 0);
        } else if (preset === 'board') {
          _camTargetPos.set(0.55, 2.25, 3.85);
          _orbitTargetPos.set(0.28, 2.2, -1.1);
        } else {
          _camTargetPos.set(0.18, 2.04, 4.15);
          _orbitTargetPos.set(0.02, 1.78, -0.1);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _orbitTargetPos.x, 4.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _orbitTargetPos.y, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _orbitTargetPos.z, 4.5, dt);
      }

      // Natural breathing & upper body sway
      upperBody.position.y = 0.96 + Math.sin(elapsed * 1.9) * 0.012;
      const targetBodyTurn = expr === 'pointing' ? 0.32 : speaking ? Math.sin(elapsed * 0.9) * 0.08 : 0;
      teacherRoot.rotation.y = THREE.MathUtils.damp(teacherRoot.rotation.y, targetBodyTurn, 4.0, dt);

      // Head tilt, nods & listening engagement
      const targetHeadY =
        expr === 'pointing'
          ? 0.26 + Math.sin(elapsed * 1.5) * 0.08
          : speaking
          ? Math.sin(elapsed * 1.7 * speedMult) * 0.11
          : listening
          ? Math.sin(elapsed * 1.1) * 0.05
          : Math.sin(elapsed * 0.6) * 0.04;
      const targetHeadX =
        speaking
          ? Math.sin(elapsed * 3.1 * speedMult) * 0.055 - 0.02
          : listening
          ? 0.06 + Math.sin(elapsed * 2.2) * 0.03
          : expr === 'thinking'
          ? -0.08
          : Math.sin(elapsed * 0.8) * 0.02;
      const targetHeadZ =
        listening ? 0.09 : expr === 'friendly' ? 0.05 : expr === 'thinking' ? -0.07 : 0;

      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetHeadY, 6, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, targetHeadX, 6, dt);
      headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, targetHeadZ, 5, dt);

      // Eye blinking
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkAmount = 1;
        blinkTimer = 2.4 + (Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 2.8;
      }
      blinkAmount = THREE.MathUtils.damp(blinkAmount, 0, 18, dt);
      const lidScaleY = 0.08 + blinkAmount * 0.95;
      lidL.scale.y = lidScaleY;
      lidR.scale.y = lidScaleY;
      lidL.position.y = 0.028 - blinkAmount * 0.024;
      lidR.position.y = 0.028 - blinkAmount * 0.024;

      // Subtle pupil gaze tracking
      const gazeX = expr === 'pointing' ? 0.012 : Math.sin(elapsed * 0.7) * 0.005;
      pupilL.position.x = THREE.MathUtils.damp(pupilL.position.x, gazeX, 8, dt);
      pupilR.position.x = THREE.MathUtils.damp(pupilR.position.x, gazeX, 8, dt);

      // Expressive eyebrows
      let browLY = 0.09;
      let browRY = 0.09;
      let browLZ = Math.PI / 2;
      let browRZ = Math.PI / 2;
      if (expr === 'excited') {
        browLY = 0.106;
        browRY = 0.106;
      } else if (expr === 'thinking') {
        browLY = 0.082;
        browRY = 0.104;
        browLZ = Math.PI / 2 - 0.16;
        browRZ = Math.PI / 2 + 0.08;
      } else if (expr === 'friendly') {
        browLY = 0.098;
        browRY = 0.098;
        browLZ = Math.PI / 2 + 0.07;
        browRZ = Math.PI / 2 - 0.07;
      } else if (speaking) {
        const emphasis = Math.max(0, Math.sin(elapsed * 4.2 * speedMult)) * 0.01;
        browLY = 0.092 + emphasis;
        browRY = 0.092 + emphasis;
      }
      browL.position.y = THREE.MathUtils.damp(browL.position.y, browLY, 8, dt);
      browR.position.y = THREE.MathUtils.damp(browR.position.y, browRY, 8, dt);
      browL.rotation.z = THREE.MathUtils.damp(browL.rotation.z, browLZ, 8, dt);
      browR.rotation.z = THREE.MathUtils.damp(browR.rotation.z, browRZ, 8, dt);

      // Multi-part Lip-Sync Animation (natural syllable envelope)
      let jawOpen = 0;
      let mouthWidth = 1.0;
      if (speaking) {
        const t = elapsed * speedMult;
        const syllable =
          Math.abs(Math.sin(t * 9.8)) * 0.52 +
          Math.abs(Math.sin(t * 15.3 + 0.9)) * 0.34 +
          Math.max(0, Math.sin(t * 3.7)) * 0.25;
        const pauseGate = Math.sin(t * 2.1) > -0.78 ? 1 : 0.15;
        jawOpen = Math.min(1, syllable * pauseGate);
        mouthWidth = 0.88 + Math.sin(t * 7.4) * 0.14;
      } else if (expr === 'friendly' || expr === 'excited') {
        jawOpen = expr === 'excited' ? 0.22 : 0.06;
        mouthWidth = 1.14;
      }
      const nextJaw = THREE.MathUtils.damp(mouthCavity.scale.y, 0.06 + jawOpen * 1.15, 22, dt);
      mouthCavity.scale.y = nextJaw;
      lowerLip.position.y = -0.008 - nextJaw * 0.024;
      upperLip.position.y = 0.011 + nextJaw * 0.004;
      mouthGroup.scale.x = THREE.MathUtils.damp(mouthGroup.scale.x, mouthWidth, 12, dt);
      teethRow.visible = nextJaw > 0.28;

      // Articulated Hand & Arm Gestures
      let rShX = -0.15;
      let rShZ = -0.14;
      let rElX = -0.35;
      let lShX = -0.1;
      let lShZ = 0.14;
      let lElX = -0.28;

      if (expr === 'pointing') {
        rShX = -1.05 + Math.sin(elapsed * 2.2) * 0.1;
        rShZ = -0.58;
        rElX = -0.45 + Math.sin(elapsed * 3.0) * 0.08;
        lShX = -0.25;
        lElX = -0.6;
      } else if (speaking) {
        const t = elapsed * speedMult;
        rShX = -0.55 + Math.sin(t * 2.7) * 0.26;
        rShZ = -0.25 - Math.abs(Math.sin(t * 1.4)) * 0.16;
        rElX = -0.82 + Math.cos(t * 3.2) * 0.22;
        lShX = -0.42 + Math.cos(t * 2.3) * 0.2;
        lShZ = 0.22 + Math.abs(Math.cos(t * 1.3)) * 0.12;
        lElX = -0.72 + Math.sin(t * 2.8) * 0.18;
      } else if (expr === 'excited') {
        rShX = -0.75 + Math.sin(elapsed * 4) * 0.1;
        rShZ = -0.36;
        rElX = -0.9;
        lShX = -0.68 + Math.cos(elapsed * 4) * 0.1;
        lShZ = 0.34;
        lElX = -0.85;
      } else if (expr === 'thinking') {
        rShX = -0.92;
        rShZ = 0.15;
        rElX = -1.35;
        lShX = -0.2;
        lElX = -0.55;
      } else if (listening) {
        rShX = -0.28;
        rElX = -0.62;
        lShX = -0.26;
        lElX = -0.6;
      }

      armRPivot.rotation.x = THREE.MathUtils.damp(armRPivot.rotation.x, rShX, 5.5, dt);
      armRPivot.rotation.z = THREE.MathUtils.damp(armRPivot.rotation.z, rShZ, 5.5, dt);
      elbowRPivot.rotation.x = THREE.MathUtils.damp(elbowRPivot.rotation.x, rElX, 6.0, dt);
      armLPivot.rotation.x = THREE.MathUtils.damp(armLPivot.rotation.x, lShX, 5.5, dt);
      armLPivot.rotation.z = THREE.MathUtils.damp(armLPivot.rotation.z, lShZ, 5.5, dt);
      elbowLPivot.rotation.x = THREE.MathUtils.damp(elbowLPivot.rotation.x, lElX, 6.0, dt);

      pointerStick.visible = expr === 'pointing' || speaking;
      stageRing.material.emissiveIntensity = speaking ? 1.15 : listening ? 0.95 : 0.45;
      stageRing.material.color.setHex(listening ? 0x34d399 : speaking ? 0x38bdf8 : 0x6366f1);

      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      boardTex.dispose();
      envTex.dispose();
      disposeThreeObject(scene);
      renderer.dispose();
      boardTexRef.current = null;
      applyProfileRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full select-none cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D AI Teacher Avatar Classroom"
    />
  );
}
