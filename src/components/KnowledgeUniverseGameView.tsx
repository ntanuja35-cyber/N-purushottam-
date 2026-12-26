import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  CloudRain,
  CloudSnow,
  Coins,
  Compass,
  Flag,
  Gem,
  Home,
  Moon,
  Navigation,
  Rocket,
  ShoppingBag,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  RACING_QUESTIONS,
  SHOP_ITEMS,
  WORLD_LOCATIONS,
  WorldLocationNode,
} from '../data/knowledgeUniverseData';
import { useGameUniverse, WeatherMode } from '../hooks/useGameUniverse';
import {
  addStudioLightingRig,
  applyStudioEnvironment,
  createEarthAlbedoTexture,
  createGridFloorTexture,
  createStudioRenderer,
  detectSoftwareGl,
  disposeThreeObject,
  playInteractiveSound,
  startPacedLoop,
} from '../utils/threeStudio';
import { ThreeModelViewport } from './three/ThreeModelViewport';
import { ActiveTab } from '../types/study';
import { LanguageCode } from '../i18n/types';

interface KnowledgeUniverseGameViewProps {
  language: LanguageCode;
  onNavigateTab: (tab: ActiveTab) => void;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

export function KnowledgeUniverseGameView({
  language,
  onNavigateTab,
}: KnowledgeUniverseGameViewProps) {
  const {
    gameState,
    activeXp,
    awardPoints,
    completeMission,
    buyShopItem,
    toggleRoomItem,
    equipOutfit,
    toggleSavedModel,
    recordRaceFinish,
    setWeatherMode,
  } = useGameUniverse();

  const [mode, setMode] = useState<'world' | 'racing' | 'home'>('world');

  // Open-World City refs & state
  const worldMountRef = useRef<HTMLDivElement | null>(null);
  const playerPosRef = useRef({ x: 0, z: 9, yaw: Math.PI });
  const keysRef = useRef<Record<string, boolean>>({});
  const weatherRef = useRef<WeatherMode>(gameState.weatherMode);
  const outfitColorRef = useRef<string>('#38bdf8');

  const [playerUiPos, setPlayerUiPos] = useState({ x: 0, z: 9 });
  const [nearestLoc, setNearestLoc] = useState<WorldLocationNode | null>(WORLD_LOCATIONS[0]);
  const [activeLocModal, setActiveLocModal] = useState<WorldLocationNode | null>(null);
  const [questChoice, setQuestChoice] = useState<number | null>(null);
  const [questFeedback, setQuestFeedback] = useState<string | null>(null);

  // Racing state
  const raceMountRef = useRef<HTMLDivElement | null>(null);
  const raceSteerRef = useRef({ left: false, right: false, boostTimer: 0 });
  const [raceRunning, setRaceRunning] = useState(true);
  const [raceScore, setRaceScore] = useState(0);
  const [raceCheckpoint, setRaceCheckpoint] = useState(0);
  const [raceQuestionIdx, setRaceQuestionIdx] = useState<number | null>(null);
  const [raceSpeedKmh, setRaceSpeedKmh] = useState(118);
  const [raceBanner, setRaceBanner] = useState<string | null>(null);

  // Student Home & Shop state
  const homeMountRef = useRef<HTMLDivElement | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const equippedOutfit = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === gameState.equippedOutfitId) || SHOP_ITEMS[0],
    [gameState.equippedOutfitId]
  );

  useEffect(() => {
    weatherRef.current = gameState.weatherMode;
  }, [gameState.weatherMode]);

  useEffect(() => {
    outfitColorRef.current = equippedOutfit.colorHex;
  }, [equippedOutfit.colorHex]);

  // Keyboard movement listeners for World & Racing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'arrowleft' || k === 'a') raceSteerRef.current.left = true;
      if (k === 'arrowright' || k === 'd') raceSteerRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
      if (k === 'arrowleft' || k === 'a') raceSteerRef.current.left = false;
      if (k === 'arrowright' || k === 'd') raceSteerRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // 1. 3D OPEN-WORLD LEARNING CITY RENDERER
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (mode !== 'world') return;
    const container = worldMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x091326);
    scene.fog = new THREE.FogExp2(0x091326, 0.011);

    const w = Math.max(280, container.clientWidth || 720);
    const h = Math.max(260, container.clientHeight || 480);
    const camera = new THREE.PerspectiveCamera(52, w / h, 0.2, 180);

    const envTex = applyStudioEnvironment(renderer, scene);
    const { keyLight, hemiLight } = addStudioLightingRig(scene, 42);

    // Textured Grid World Floor
    const floorTex = createGridFloorTexture(renderer, '#0b1428', 'rgba(56, 189, 248, 0.2)');
    floorTex.repeat.set(36, 36);
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.15 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Glowing Pathway Roads from Central Plaza to each biome landmark
    const roadMat = new THREE.MeshBasicMaterial({ color: 0x1e3a5f });
    for (const loc of WORLD_LOCATIONS) {
      if (loc.x === 0 && loc.z === 0) continue;
      const dist = Math.hypot(loc.x, loc.z);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(2.2, dist), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -Math.atan2(loc.x, loc.z);
      road.position.set(loc.x / 2, 0.02, loc.z / 2);
      scene.add(road);
    }

    // Build 7 Distinct Landmark Buildings
    const animatedProps: Array<{ mesh: THREE.Object3D; speed: number; bob?: number }> = [];
    const beacons: THREE.Mesh[] = [];
    for (const loc of WORLD_LOCATIONS) {
      const bGroup = new THREE.Group();
      bGroup.position.set(loc.x, 0, loc.z);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 5.1, 0.3, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
      );
      pad.position.y = 0.15;
      pad.receiveShadow = true;
      bGroup.add(pad);

      const ringBeacon = new THREE.Mesh(
        new THREE.RingGeometry(4.7, 5.2, 36),
        new THREE.MeshBasicMaterial({ color: loc.accentHex, side: THREE.DoubleSide })
      );
      ringBeacon.rotation.x = -Math.PI / 2;
      ringBeacon.position.y = 0.05;
      bGroup.add(ringBeacon);
      beacons.push(ringBeacon);

      const accentMat = new THREE.MeshStandardMaterial({
        color: loc.accentHex,
        emissive: loc.accentHex,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.4,
      });

      if (loc.id === 'science-city') {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 12, 36, Math.PI), accentMat);
        arch.position.y = 0.3;
        bGroup.add(arch);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 16), accentMat);
        globe.position.y = 2.6;
        bGroup.add(globe);
        animatedProps.push({ mesh: globe, speed: 0.8, bob: 0.25 });
      } else if (loc.id === 'physics-island') {
        const prism = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.5, 3), accentMat);
        prism.position.y = 2.6;
        prism.castShadow = true;
        bGroup.add(prism);
        animatedProps.push({ mesh: prism, speed: 0.5 });
      } else if (loc.id === 'biology-forest') {
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(3.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshPhysicalMaterial({ color: 0x10b981, transmission: 0.65, opacity: 0.72, transparent: true, roughness: 0.15 })
        );
        dome.position.y = 0.3;
        bGroup.add(dome);
        const treeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.5, 10), accentMat);
        treeCore.position.y = 1.5;
        bGroup.add(treeCore);
      } else if (loc.id === 'chemistry-kingdom') {
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), accentMat);
        spire.position.y = 2.8;
        bGroup.add(spire);
        animatedProps.push({ mesh: spire, speed: 0.7, bob: 0.3 });
      } else if (loc.id === 'volcano-ridge') {
        const cone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 3.6, 3.4, 24),
          new THREE.MeshStandardMaterial({ color: 0x574238, roughness: 0.9 })
        );
        cone.position.y = 1.9;
        bGroup.add(cone);
        const lavaCap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), accentMat);
        lavaCap.position.y = 3.55;
        bGroup.add(lavaCap);
        animatedProps.push({ mesh: lavaCap, speed: 1.5, bob: 0.15 });
      } else if (loc.id === 'space-launchpad') {
        const rocket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 4.6, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.25 }));
        rocket.position.y = 2.6;
        bGroup.add(rocket);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 16), accentMat);
        nose.position.y = 5.55;
        bGroup.add(nose);
      } else {
        const step1 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 4.8), new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.85 }));
        step1.position.y = 0.85;
        const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 3.2), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 }));
        step2.position.y = 1.95;
        const crystal = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.4, 4), accentMat);
        crystal.position.y = 3.2;
        bGroup.add(step1, step2, crystal);
      }

      scene.add(bGroup);
    }

    // 3rd-Person Composite Student Avatar
    const avatarGroup = new THREE.Group();
    const suitMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(outfitColorRef.current),
      roughness: 0.35,
      metalness: 0.25,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.72, 6, 12), suitMat);
    torso.position.y = 1.25;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skinMat);
    head.position.y = 2.08;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.16, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
    );
    visor.position.set(0, 2.1, 0.22);
    const jetpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.62, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    jetpack.position.set(0, 1.32, -0.35);

    const legGeo = new THREE.CapsuleGeometry(0.14, 0.48, 4, 8);
    const legL = new THREE.Mesh(legGeo, suitMat);
    legL.position.set(-0.2, 0.45, 0);
    const legR = new THREE.Mesh(legGeo, suitMat);
    legR.position.set(0.2, 0.45, 0);
    avatarGroup.add(torso, head, visor, jetpack, legL, legR);
    scene.add(avatarGroup);

    // Instanced Weather Particles (Rain / Snow)
    const WEATHER_COUNT = 260;
    const weatherMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 });
    const weatherMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), weatherMat, WEATHER_COUNT);
    weatherMesh.visible = false;
    const dropCoords = Array.from({ length: WEATHER_COUNT }, (_, i) => ({
      x: ((i * 73) % 80) - 40,
      y: ((i * 41) % 24) + 1,
      z: ((i * 97) % 80) - 40,
    }));
    scene.add(weatherMesh);

    const onResize = () => {
      if (!worldMountRef.current) return;
      const nw = Math.max(280, worldMountRef.current.clientWidth);
      const nh = Math.max(260, worldMountRef.current.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let uiSyncTimer = 0;
    const stopLoop = startPacedLoop(renderer, isSoftwareGl, (dt, elapsed) => {
      // Update weather & day/night colors
      const wMode = weatherRef.current;
      if (wMode === 'night') {
        (scene.background as THREE.Color).setHex(0x020617);
        (scene.fog as THREE.FogExp2).color.setHex(0x020617);
        keyLight.intensity = 0.7;
        hemiLight.intensity = 0.45;
        weatherMesh.visible = false;
      } else if (wMode === 'rain') {
        (scene.background as THREE.Color).setHex(0x0c192c);
        (scene.fog as THREE.FogExp2).color.setHex(0x0c192c);
        keyLight.intensity = 1.1;
        weatherMat.color.setHex(0x7dd3fc);
        weatherMesh.visible = true;
      } else if (wMode === 'snow') {
        (scene.background as THREE.Color).setHex(0x162238);
        (scene.fog as THREE.FogExp2).color.setHex(0x162238);
        keyLight.intensity = 1.45;
        weatherMat.color.setHex(0xf8fafc);
        weatherMesh.visible = true;
      } else {
        (scene.background as THREE.Color).setHex(0x0d1b36);
        (scene.fog as THREE.FogExp2).color.setHex(0x0d1b36);
        keyLight.intensity = 1.85;
        hemiLight.intensity = 0.78;
        weatherMesh.visible = false;
      }

      if (weatherMesh.visible) {
        const fallSpeed = wMode === 'snow' ? 4.2 : 18.0;
        const scaleY = wMode === 'snow' ? 0.25 : 1.0;
        for (let i = 0; i < WEATHER_COUNT; i++) {
          const d = dropCoords[i];
          d.y -= dt * fallSpeed;
          if (d.y < 0.2) {
            d.y = 24;
            d.x = playerPosRef.current.x + (((i * 37) % 54) - 27);
            d.z = playerPosRef.current.z + (((i * 59) % 54) - 27);
          }
          _pos.set(d.x, d.y, d.z);
          _scale.set(wMode === 'snow' ? 2.2 : 1, scaleY, wMode === 'snow' ? 2.2 : 1);
          _mat4.compose(_pos, _quat, _scale);
          weatherMesh.setMatrixAt(i, _mat4);
        }
        weatherMesh.instanceMatrix.needsUpdate = true;
      }

      // Update suit color smoothly if changed
      suitMat.color.set(outfitColorRef.current);

      // Movement vector from keyboard + D-pad
      const keys = keysRef.current;
      let moveX = 0;
      let moveZ = 0;
      if (keys['w'] || keys['arrowup']) moveZ -= 1;
      if (keys['s'] || keys['arrowdown']) moveZ += 1;
      if (keys['a'] || keys['arrowleft']) moveX -= 1;
      if (keys['d'] || keys['arrowright']) moveX += 1;

      const moving = moveX !== 0 || moveZ !== 0;
      if (moving) {
        const len = Math.hypot(moveX, moveZ);
        moveX /= len;
        moveZ /= len;
        const speed = 13.5;
        playerPosRef.current.x = Math.max(-44, Math.min(44, playerPosRef.current.x + moveX * speed * dt));
        playerPosRef.current.z = Math.max(-44, Math.min(44, playerPosRef.current.z + moveZ * speed * dt));
        playerPosRef.current.yaw = Math.atan2(moveX, moveZ);
        legL.rotation.x = Math.sin(elapsed * 12) * 0.55;
        legR.rotation.x = -Math.sin(elapsed * 12) * 0.55;
      } else {
        legL.rotation.x *= 0.85;
        legR.rotation.x *= 0.85;
      }

      avatarGroup.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
      avatarGroup.rotation.y = playerPosRef.current.yaw;

      // Animate city props
      for (const p of animatedProps) {
        p.mesh.rotation.y += dt * p.speed;
        if (p.bob) p.mesh.position.y += Math.sin(elapsed * 2.4) * dt * p.bob;
      }
      beacons.forEach((b, idx) => {
        const sc = 1 + Math.sin(elapsed * 2.5 + idx) * 0.06;
        b.scale.set(sc, sc, 1);
      });

      // Smooth 3rd-person chase camera
      const targetCamX = playerPosRef.current.x;
      const targetCamY = 8.4;
      const targetCamZ = playerPosRef.current.z + 13.5;
      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 6);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 6);
      camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 6);
      camera.lookAt(playerPosRef.current.x, 1.8, playerPosRef.current.z);

      uiSyncTimer += dt;
      if (uiSyncTimer > 0.14) {
        uiSyncTimer = 0;
        const px = playerPosRef.current.x;
        const pz = playerPosRef.current.z;
        setPlayerUiPos({ x: px, z: pz });
        let found: WorldLocationNode | null = null;
        let bestD = 999;
        for (const loc of WORLD_LOCATIONS) {
          const d = Math.hypot(px - loc.x, pz - loc.z);
          if (d < 9.5 && d < bestD) {
            bestD = d;
            found = loc;
          }
        }
        setNearestLoc(found);
      }

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      resizeObs.disconnect();
      disposeThreeObject(floorMesh);
      beacons.forEach((b) => disposeThreeObject(b));
      disposeThreeObject(avatarGroup);
      disposeThreeObject(weatherMesh);
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [mode]);

  // ---------------------------------------------------------------------------
  // 2. 3D SCIENCE RACING ARENA RENDERER
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (mode !== 'racing') return;
    const container = raceMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050914, 0.014);

    const w = Math.max(280, container.clientWidth || 720);
    const h = Math.max(260, container.clientHeight || 440);
    const camera = new THREE.PerspectiveCamera(56, w / h, 0.2, 160);
    const envTex = applyStudioEnvironment(renderer, scene);
    addStudioLightingRig(scene, 30);

    const trackRadius = 18;
    const trackFloor = new THREE.Mesh(
      new THREE.RingGeometry(trackRadius - 3.6, trackRadius + 3.6, 72),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25, side: THREE.DoubleSide })
    );
    trackFloor.rotation.x = -Math.PI / 2;
    scene.add(trackFloor);

    const outerCurb = new THREE.Mesh(
      new THREE.TorusGeometry(trackRadius + 3.7, 0.22, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    outerCurb.rotation.x = Math.PI / 2;
    const innerCurb = new THREE.Mesh(
      new THREE.TorusGeometry(trackRadius - 3.7, 0.22, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    innerCurb.rotation.x = Math.PI / 2;
    scene.add(outerCurb, innerCurb);

    // 4 Checkpoint Gates at 0, PI/2, PI, 3PI/2
    const gates: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const gate = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.2, 10, 24, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.6 })
      );
      gate.position.set(Math.cos(ang) * trackRadius, 0, Math.sin(ang) * trackRadius);
      gate.rotation.y = -ang;
      scene.add(gate);
      gates.push(gate);
    }

    // Hover Science Racer Kart
    const kart = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 2.8),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(outfitColorRef.current), metalness: 0.55, roughness: 0.25 })
    );
    chassis.position.y = 0.55;
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 })
    );
    canopy.position.set(0, 0.9, -0.15);
    kart.add(chassis, canopy);
    scene.add(kart);

    let trackAngle = 0.15;
    let laneOffset = 0;
    let nextGateIdx = 1;

    const onResize = () => {
      if (!raceMountRef.current) return;
      const nw = Math.max(280, raceMountRef.current.clientWidth);
      const nh = Math.max(260, raceMountRef.current.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    const stopLoop = startPacedLoop(renderer, isSoftwareGl, (dt, elapsed) => {
      if (raceRunning) {
        const boosted = raceSteerRef.current.boostTimer > 0;
        if (boosted) {
          raceSteerRef.current.boostTimer = Math.max(0, raceSteerRef.current.boostTimer - dt);
        }
        const angularVel = boosted ? 0.85 : 0.48;
        trackAngle = (trackAngle + angularVel * dt) % (Math.PI * 2);
        setRaceSpeedKmh(boosted ? 215 : 122);

        if (raceSteerRef.current.left) laneOffset = Math.max(-2.6, laneOffset - dt * 5.2);
        if (raceSteerRef.current.right) laneOffset = Math.min(2.6, laneOffset + dt * 5.2);

        // Check next checkpoint crossing
        const targetAng = (nextGateIdx / 4) * Math.PI * 2;
        const diff = Math.abs(((trackAngle - targetAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff < 0.08) {
          const completedGate = nextGateIdx;
          nextGateIdx = (nextGateIdx + 1) % 4;
          setRaceCheckpoint((prev) => prev + 1);
          if (completedGate === 0) {
            setRaceScore((prev) => {
              const next = prev + 60;
              recordRaceFinish(next, 65, 2);
              return next;
            });
            setRaceBanner('Lap Complete! +65 Coins, +2 Gems, +XP awarded!');
            playInteractiveSound('quest');
          } else {
            setRaceQuestionIdx(Math.floor(Math.random() * RACING_QUESTIONS.length));
            setRaceRunning(false);
          }
        }
      }

      const r = trackRadius + laneOffset;
      const kx = Math.cos(trackAngle) * r;
      const kz = Math.sin(trackAngle) * r;
      kart.position.set(kx, Math.sin(elapsed * 6) * 0.08, kz);
      kart.rotation.y = -trackAngle;

      const camBackAngle = trackAngle - 0.42;
      camera.position.set(
        Math.cos(camBackAngle) * (r + 1.5),
        4.6,
        Math.sin(camBackAngle) * (r + 1.5)
      );
      camera.lookAt(kx, 0.9, kz);

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      resizeObs.disconnect();
      disposeThreeObject(trackFloor);
      disposeThreeObject(outerCurb);
      disposeThreeObject(innerCurb);
      disposeThreeObject(kart);
      gates.forEach((g) => disposeThreeObject(g));
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [mode, raceRunning]);

  // ---------------------------------------------------------------------------
  // 3. 3D VIRTUAL STUDENT HOME ROOM RENDERER
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (mode !== 'home') return;
    const container = homeMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1020);

    const w = Math.max(260, container.clientWidth || 640);
    const h = Math.max(240, container.clientHeight || 420);
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 80);
    camera.position.set(6.2, 4.4, 6.8);

    const envTex = applyStudioEnvironment(renderer, scene);
    addStudioLightingRig(scene, 10);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.target.set(0, 1.3, 0);
    controls.update();

    // Room floor & walls
    const roomFloor = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.25, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
    );
    roomFloor.position.y = -0.125;
    roomFloor.receiveShadow = true;
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 4.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    backWall.position.set(0, 2.1, -3.62);
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 4.2, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.85 })
    );
    leftWall.position.set(-4.12, 2.1, 0);
    scene.add(roomFloor, backWall, leftWall);

    const placed = gameState.placedRoomItems;
    const animated: THREE.Object3D[] = [];

    if (placed.includes('room-desk')) {
      const deskTop = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.16, 1.5),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.4 })
      );
      deskTop.position.set(0, 1.15, -2.1);
      const holoScreen = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
      );
      holoScreen.position.set(0, 1.85, -2.35);
      scene.add(deskTop, holoScreen);
    }

    if (placed.includes('room-bookshelf')) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 3.0, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
      );
      shelf.position.set(-3.1, 1.5, -2.9);
      scene.add(shelf);
    }

    if (placed.includes('room-globe')) {
      const earthTex = createEarthAlbedoTexture(renderer);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 18),
        new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.5 })
      );
      globe.position.set(1.15, 1.72, -1.9);
      scene.add(globe);
      animated.push(globe);
    }

    if (placed.includes('room-telescope')) {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.6, 14),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 })
      );
      tube.position.set(2.8, 1.65, 1.2);
      tube.rotation.set(0.55, 0, 0.45);
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.45, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 })
      );
      stand.position.set(2.8, 0.75, 1.2);
      scene.add(tube, stand);
    }

    if (placed.includes('room-microscope')) {
      const scopeBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: 0x6366f1, metalness: 0.5, roughness: 0.3 })
      );
      scopeBase.position.set(-1.1, 1.58, -1.95);
      scene.add(scopeBase);
    }

    if (placed.includes('room-trophy')) {
      const cup = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.7, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.2 })
      );
      cup.rotation.x = Math.PI;
      cup.position.set(-2.9, 3.35, -2.9);
      scene.add(cup);
      animated.push(cup);
    }

    const onResize = () => {
      if (!homeMountRef.current) return;
      const nw = Math.max(260, homeMountRef.current.clientWidth);
      const nh = Math.max(240, homeMountRef.current.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    const stopLoop = startPacedLoop(renderer, isSoftwareGl, (dt) => {
      animated.forEach((a) => {
        a.rotation.y += dt * 0.9;
      });
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      resizeObs.disconnect();
      controls.dispose();
      disposeThreeObject(scene);
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [mode, gameState.placedRoomItems]);

  const handleTeleport = (loc: WorldLocationNode) => {
    playerPosRef.current = { x: loc.x, z: loc.z + 6.5, yaw: Math.PI };
    setPlayerUiPos({ x: loc.x, z: loc.z + 6.5 });
    setNearestLoc(loc);
    playInteractiveSound('select');
  };

  const openMissionModal = (loc: WorldLocationNode) => {
    setActiveLocModal(loc);
    setQuestChoice(null);
    setQuestFeedback(null);
  };

  const handleSubmitQuest = (idx: number) => {
    if (!activeLocModal || questChoice !== null) return;
    setQuestChoice(idx);
    if (idx === activeLocModal.questCorrectIndex) {
      const res = completeMission(
        activeLocModal.id,
        activeLocModal.rewardXp,
        activeLocModal.rewardCoins,
        activeLocModal.rewardGems
      );
      playInteractiveSound('quest');
      setQuestFeedback(
        res.alreadyDone
          ? `Mission replayed! +${res.xpToAdd} XP and +${res.coinsToAdd} Coins earned.`
          : `Mission Cleared! Earned +${res.xpToAdd} XP, +${res.coinsToAdd} Coins, and +${res.gemsToAdd} Gems!`
      );
    } else {
      setQuestFeedback('Close! Inspect the 3D object above and try another quest zone to earn rewards.');
    }
  };

  const setDPad = (key: string, pressed: boolean) => {
    keysRef.current[key] = pressed;
  };

  return (
    <div className="space-y-6">
      {/* Economy & Mode Header */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'world', label: '3D Open-World City', Icon: Compass },
              { id: 'racing', label: '3D Science Racing', Icon: Flag },
              { id: 'home', label: '3D Student Home & Shop', Icon: Home },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                mode === id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5 text-sky-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{activeXp} XP</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5 text-amber-400">
            <Coins className="w-3.5 h-3.5" />
            <span>{gameState.coins} Coins</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5 text-fuchsia-400">
            <Gem className="w-3.5 h-3.5" />
            <span>{gameState.gems} Gems</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5 text-emerald-400">
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {gameState.completedMissions.length}/{WORLD_LOCATIONS.length} Quests
            </span>
          </div>
        </div>
      </div>

      {/* MODE 1: 3D OPEN-WORLD LEARNING CITY */}
      {mode === 'world' && (
        <div className="space-y-5">
          {/* Weather & Quick Cross-Navigation */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1">
                Atmosphere & Weather:
              </span>
              {(
                [
                  { id: 'clear', label: 'Daylight Lab', Icon: Sun },
                  { id: 'night', label: 'Night Cosmos', Icon: Moon },
                  { id: 'rain', label: 'Monsoon Rain', Icon: CloudRain },
                  { id: 'snow', label: 'Himalayan Snow', Icon: CloudSnow },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setWeatherMode(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                    gameState.weatherMode === id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigateTab('avatar-classroom')}
                className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                3D AI Classroom
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('friends')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Multiplayer Quiz
              </button>
            </div>
          </div>

          {/* 3D Open World Viewport + Solid HUD */}
          <div className="relative h-[460px] sm:h-[520px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
            <div ref={worldMountRef} className="w-full h-full" />

            {/* Top-Left Instruction Banner */}
            <div className="absolute top-3 left-3 max-w-xs px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-800 text-xs text-slate-200">
              <p className="font-semibold text-sky-400">Science City Explorer ({equippedOutfit.name})</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Move with WASD / Arrow Keys or D-Pad. Walk to glowing zones to enter 3D labs & win Gems!
              </p>
            </div>

            {/* Top-Right Live SVG Minimap */}
            <div className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/92 border border-slate-800">
              <svg viewBox="-50 -50 100 100" className="w-28 h-28">
                <rect x="-48" y="-48" width="96" height="96" rx="8" fill="#091326" stroke="#1e293b" />
                {WORLD_LOCATIONS.map((loc) => {
                  const done = gameState.completedMissions.includes(loc.id);
                  return (
                    <g key={loc.id} onClick={() => handleTeleport(loc)} className="cursor-pointer">
                      <circle
                        cx={loc.x}
                        cy={loc.z}
                        r={done ? 4.2 : 3.6}
                        fill={done ? '#10b981' : loc.color}
                        stroke="#fff"
                        strokeWidth="0.8"
                      />
                    </g>
                  );
                })}
                <circle
                  cx={playerUiPos.x}
                  cy={playerUiPos.z}
                  r="3.2"
                  fill="#ffffff"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                />
              </svg>
              <p className="text-[10px] text-center text-slate-400 font-mono-tabular mt-1">
                Tap beacon to warp
              </p>
            </div>

            {/* Bottom-Left Touch D-Pad */}
            <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1 w-28 bg-slate-950/92 border border-slate-800 p-1.5 rounded-xl">
              <div />
              <button
                type="button"
                aria-label="Move Forward"
                onMouseDown={() => setDPad('w', true)}
                onMouseUp={() => setDPad('w', false)}
                onMouseLeave={() => setDPad('w', false)}
                onTouchStart={() => setDPad('w', true)}
                onTouchEnd={() => setDPad('w', false)}
                className="h-8 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left"
                onMouseDown={() => setDPad('a', true)}
                onMouseUp={() => setDPad('a', false)}
                onMouseLeave={() => setDPad('a', false)}
                onTouchStart={() => setDPad('a', true)}
                onTouchEnd={() => setDPad('a', false)}
                className="h-8 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Backward"
                onMouseDown={() => setDPad('s', true)}
                onMouseUp={() => setDPad('s', false)}
                onMouseLeave={() => setDPad('s', false)}
                onTouchStart={() => setDPad('s', true)}
                onTouchEnd={() => setDPad('s', false)}
                className="h-8 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onMouseDown={() => setDPad('d', true)}
                onMouseUp={() => setDPad('d', false)}
                onMouseLeave={() => setDPad('d', false)}
                onTouchStart={() => setDPad('d', true)}
                onTouchEnd={() => setDPad('d', false)}
                className="h-8 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom-Right Proximity Building Prompt */}
            {nearestLoc && (
              <div className="absolute bottom-3 right-3 max-w-sm p-3.5 rounded-xl bg-slate-950/92 border border-sky-500/60 text-white shadow-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-300">{nearestLoc.name}</span>
                  <span className="text-[10px] font-mono-tabular text-amber-300">
                    +{nearestLoc.rewardCoins} Coins
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 line-clamp-2">{nearestLoc.description}</p>
                <button
                  type="button"
                  onClick={() => openMissionModal(nearestLoc)}
                  className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Enter Building & Launch 3D Quest</span>
                </button>
              </div>
            )}
          </div>

          {/* 7 Biomes Quick Teleport & Mission Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {WORLD_LOCATIONS.map((loc) => {
              const done = gameState.completedMissions.includes(loc.id);
              return (
                <div
                  key={loc.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: loc.color }}
                      />
                      <span className="text-[11px] font-mono-tabular text-slate-500 flex-1 truncate">
                        {loc.biome}
                      </span>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {loc.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTeleport(loc)}
                      className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Warp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleTeleport(loc);
                        openMissionModal(loc);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
                    >
                      Enter Quest
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inside Entered Building: Live 3D Exhibit + Mission Challenge */}
          {activeLocModal && (
            <div className="bg-white dark:bg-slate-900 border-2 border-blue-600 dark:border-sky-500 rounded-2xl p-5 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-tabular uppercase tracking-wider text-blue-700 dark:text-sky-400">
                    Inside {activeLocModal.name} · {activeLocModal.biome}
                  </p>
                  <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                    {activeLocModal.questTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLocModal(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Exit Building
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8">
                  <ThreeModelViewport
                    modelId={activeLocModal.linkedModelId}
                    heightClass="h-[380px]"
                    language={language}
                    isSaved={gameState.savedModels.includes(activeLocModal.linkedModelId)}
                    onToggleSave={toggleSavedModel}
                    onEarnXp={(xp, meta) => awardPoints(xp, meta)}
                    onAskStudyFlowAi={() => onNavigateTab('study-flow-ai')}
                  />
                </div>

                <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 h-fit">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      Quest Reward
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      +{activeLocModal.rewardXp} XP · +{activeLocModal.rewardCoins} Coins · +
                      {activeLocModal.rewardGems} Gems
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                    {activeLocModal.questPrompt}
                  </p>
                  <div className="space-y-2">
                    {activeLocModal.questOptions.map((opt, idx) => {
                      const picked = questChoice === idx;
                      const correct = idx === activeLocModal.questCorrectIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={questChoice !== null}
                          onClick={() => handleSubmitQuest(idx)}
                          className={`w-full text-start p-2.5 rounded-xl border text-xs transition-colors ${
                            questChoice === null
                              ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                              : correct
                              ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                              : picked
                              ? 'bg-rose-600 text-white border-rose-500'
                              : 'bg-slate-100 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {questFeedback && (
                    <p className="text-xs font-medium text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-sky-950/60 p-2.5 rounded-lg">
                      {questFeedback}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: 3D SCIENCE RACING GAME */}
      {mode === 'racing' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                3D Hover-Kart Science Grand Prix
              </h2>
              <p className="text-slate-500 dark:text-slate-400">
                Steer with A/D or buttons. Answer checkpoint science boost questions to trigger 215 km/h turbo & earn Coins!
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono-tabular">
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                Speed: <strong className="text-sky-600 dark:text-sky-400">{raceSpeedKmh} km/h</strong>
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                Score: <strong>{raceScore}</strong> (Best: {gameState.bestRaceScore})
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                Gates: <strong>{raceCheckpoint}</strong>
              </span>
            </div>
          </div>

          {raceBanner && (
            <div className="p-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between">
              <span>{raceBanner}</span>
              <button type="button" onClick={() => setRaceBanner(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}

          <div className="relative h-[430px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
            <div ref={raceMountRef} className="w-full h-full" />

            {/* Solid Steering Dock */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onMouseDown={() => (raceSteerRef.current.left = true)}
                  onMouseUp={() => (raceSteerRef.current.left = false)}
                  onMouseLeave={() => (raceSteerRef.current.left = false)}
                  onTouchStart={() => (raceSteerRef.current.left = true)}
                  onTouchEnd={() => (raceSteerRef.current.left = false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-950/92 border border-slate-700 text-white text-xs font-semibold"
                >
                  Steer Inner (A)
                </button>
                <button
                  type="button"
                  onMouseDown={() => (raceSteerRef.current.right = true)}
                  onMouseUp={() => (raceSteerRef.current.right = false)}
                  onMouseLeave={() => (raceSteerRef.current.right = false)}
                  onTouchStart={() => (raceSteerRef.current.right = true)}
                  onTouchEnd={() => (raceSteerRef.current.right = false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-950/92 border border-slate-700 text-white text-xs font-semibold"
                >
                  Steer Outer (D)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setRaceRunning((r) => !r)}
                className="pointer-events-auto px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                {raceRunning ? 'Pause Race' : 'Resume Race'}
              </button>
            </div>

            {/* Checkpoint Boost Question Overlay (Solid Slate-950) */}
            {raceQuestionIdx !== null && (
              <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-slate-900 border border-sky-500 rounded-2xl p-5 space-y-4 text-white">
                  <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                    <Zap className="w-4 h-4" />
                    <span>Checkpoint Turbo Question!</span>
                  </div>
                  <p className="text-sm font-semibold">{RACING_QUESTIONS[raceQuestionIdx].q}</p>
                  <div className="space-y-2">
                    {RACING_QUESTIONS[raceQuestionIdx].options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          const right = idx === RACING_QUESTIONS[raceQuestionIdx].correctIndex;
                          if (right) {
                            raceSteerRef.current.boostTimer = 4.0;
                            setRaceScore((s) => s + 25);
                            playInteractiveSound('boost');
                            setRaceBanner('Correct! Hyper-Turbo Activated (+25 pts)!');
                          } else {
                            setRaceBanner('Missed boost! Keep racing to the next gate.');
                          }
                          setRaceQuestionIdx(null);
                          setRaceRunning(true);
                        }}
                        className="w-full text-start px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-sky-400 text-xs"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 3: 3D VIRTUAL STUDENT HOME & REWARD SHOP */}
      {mode === 'home' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <div className="relative h-[420px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
              <div ref={homeMountRef} className="w-full h-full" />
              <div className="absolute top-3 left-3 px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-800 text-xs text-slate-200">
                <p className="font-semibold text-sky-400">Your 3D Student Study Suite</p>
                <p className="text-[11px] text-slate-400">
                  Drag to orbit · {gameState.placedRoomItems.length} 3D items displayed
                </p>
              </div>
            </div>
          </div>

          <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Reward Shop & Room Customizer
                </h2>
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                {gameState.coins} Coins
              </span>
            </div>

            {shopNotice && (
              <p className="p-2.5 rounded-lg bg-blue-50 dark:bg-sky-950/50 text-xs font-medium text-blue-800 dark:text-sky-300">
                {shopNotice}
              </p>
            )}

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {SHOP_ITEMS.map((item) => {
                const owned = gameState.ownedShopItems.includes(item.id);
                const equipped = gameState.equippedOutfitId === item.id;
                const placed = gameState.placedRoomItems.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-4 h-4 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{item.description}</p>
                      </div>
                    </div>

                    {owned ? (
                      item.category === 'outfit' ? (
                        <button
                          type="button"
                          onClick={() => equipOutfit(item.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {equipped ? 'Equipped' : 'Equip'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleRoomItem(item.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                            placed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {placed ? 'In Room' : 'Place'}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = buyShopItem(item);
                          setShopNotice(res.message);
                          if (res.ok) playInteractiveSound('quest');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold shrink-0 inline-flex items-center gap-1"
                      >
                        <Award className="w-3 h-3" />
                        <span>{item.priceCoins}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
