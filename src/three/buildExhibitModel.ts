import * as THREE from 'three';
import { ThreeModelId } from '../data/knowledgeUniverseData';
import { createEarthAlbedoTexture } from '../utils/threeStudio';

export interface ExhibitAnimationParams {
  intensity: number; // 0..1 (eruption / speed / excitation)
  explode: number; // 0..1 (exploded view / cutaway openness)
  playing: boolean;
  wireframe: boolean;
}

export interface BuiltExhibitHandle {
  group: THREE.Group;
  clickables: THREE.Object3D[];
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
  update: (dt: number, elapsed: number, params: ExhibitAnimationParams) => void;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function tagPart(
  obj: THREE.Object3D,
  partId: string,
  partName: string,
  partRole: string,
  partMetric: string
) {
  obj.traverse((child) => {
    child.userData.partId = partId;
    child.userData.partName = partName;
    child.userData.partRole = partRole;
    child.userData.partMetric = partMetric;
  });
}

function matStd(color: number, roughness = 0.45, metalness = 0.1, extra?: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export function buildExhibitModel(
  modelId: ThreeModelId,
  renderer: THREE.WebGLRenderer
): BuiltExhibitHandle {
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  let cameraPos: [number, number, number] = [5.8, 4.2, 6.4];
  let targetPos: [number, number, number] = [0, 1.4, 0];
  let updater: (dt: number, elapsed: number, params: ExhibitAnimationParams) => void = () => {};

  const reg = (obj: THREE.Object3D, partId: string, name: string, role: string, metric: string) => {
    tagPart(obj, partId, name, role, metric);
    clickables.push(obj);
    return obj;
  };

  if (modelId === 'volcano') {
    cameraPos = [6.4, 4.4, 6.6];
    targetPos = [0, 1.7, 0];

    // Layered bedrock pedestal
    const crust = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.9, 0.55, 32, 1, false, 0, Math.PI * 1.65),
      matStd(0x475569, 0.88, 0.05)
    );
    crust.position.y = 0.275;
    crust.receiveShadow = true;
    reg(crust, 'crust-strata', 'Lithospheric Strata & Cone', 'Layered volcanic tephra and cooled basalt crust surrounding the magma conduit.', 'Density: 2.8 g/cm³');
    root.add(crust);

    // Composite outer volcano cone (cutaway arc so magma & vent are visible)
    const coneMat = matStd(0x574238, 0.9, 0.05, { side: THREE.DoubleSide });
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 3.4, 3.1, 36, 4, false, 0.2, Math.PI * 1.62),
      coneMat
    );
    cone.position.y = 1.95;
    cone.castShadow = true;
    cone.receiveShadow = true;
    reg(cone, 'crust-strata', 'Stratovolcano Cone', 'Alternating hardened ash and cooled lava strata built over successive eruptions.', 'Height Scale: 3,200 m');
    root.add(cone);

    // Internal magma chamber glow
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff5500,
      emissiveIntensity: 1.8,
      roughness: 0.25,
      metalness: 0.0,
    });
    const chamber = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 18), magmaMat);
    chamber.scale.set(1.3, 0.65, 1.15);
    chamber.position.set(0, 0.72, 0);
    reg(chamber, 'magma-chamber', 'Magma Chamber', 'Pressurized molten silicate magma reservoir stored 3–10 km below the cone.', 'Temp: 1,100 °C');
    root.add(chamber);

    // Central conduit pipe
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.85, 18), magmaMat);
    vent.position.set(0, 2.05, 0);
    reg(vent, 'main-vent', 'Main Conduit Vent', 'Central fracture channel driving buoyant gas-rich magma up to the summit crater.', 'Velocity: up to 15 m/s');
    root.add(vent);

    // Summit lava pool & flowing lava stream curve
    const craterLava = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.35, 0.24, 24), magmaMat);
    craterLava.position.set(0, 3.45, 0);
    reg(craterLava, 'crater-lava', 'Summit Crater & Lava Flow', 'Incandescent molten lava overflowing down the volcanic flank.', '1,050–1,180 °C');
    root.add(craterLava);

    const lavaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, 3.42, 0.2),
      new THREE.Vector3(0.95, 2.8, 0.55),
      new THREE.Vector3(1.75, 1.85, 0.95),
      new THREE.Vector3(2.55, 0.95, 1.35),
      new THREE.Vector3(3.15, 0.55, 1.7),
    ]);
    const lavaStream = new THREE.Mesh(new THREE.TubeGeometry(lavaCurve, 28, 0.14, 10, false), magmaMat);
    reg(lavaStream, 'crater-lava', 'Active Lava River', 'Fluid basaltic lava tongue flowing downhill by gravity.', 'Viscosity: ~10³ Pa·s');
    root.add(lavaStream);

    // Instanced ash & lava sparks plume
    const particleCount = 72;
    const ashMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      matStd(0x64748b, 0.95, 0, { transparent: true, opacity: 0.85 }),
      particleCount
    );
    ashMesh.frustumCulled = false;
    reg(ashMesh, 'ash-plume', 'Pyroclastic Ash & Gas Plume', 'Convecting column of pulverized volcanic glass, tephra, and steam.', 'Column: 15–30 km');
    root.add(ashMesh);

    const sparkCount = 40;
    const sparkMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
      sparkCount
    );
    sparkMesh.frustumCulled = false;
    root.add(sparkMesh);

    const pSeeds = Array.from({ length: particleCount }, (_, i) => ({
      phase: (i / particleCount) * 4,
      angle: i * 2.3999,
      radial: 0.15 + (i % 7) * 0.08,
    }));

    const magmaLight = new THREE.PointLight(0xff5500, 3.5, 10);
    magmaLight.position.set(0, 3.8, 0);
    root.add(magmaLight);

    updater = (_dt, elapsed, params) => {
      const inten = 0.25 + params.intensity * 1.15;
      magmaMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 4.5) * 0.45 + params.intensity * 1.2;
      magmaLight.intensity = 1.5 + params.intensity * 3.5 + Math.sin(elapsed * 5) * 0.4;
      cone.rotation.y = params.explode * 0.65;

      for (let i = 0; i < particleCount; i++) {
        const s = pSeeds[i];
        const age = ((elapsed * (0.45 + params.intensity * 0.85) + s.phase) % 3.2) / 3.2;
        const y = 3.55 + age * (2.6 + params.intensity * 2.2);
        const spread = s.radial + age * (0.9 + params.intensity * 0.9);
        const ang = s.angle + elapsed * 0.35;
        _pos.set(Math.cos(ang) * spread, y, Math.sin(ang) * spread);
        const sc = (0.5 + age * 1.7) * inten;
        _scale.set(sc, sc * 0.85, sc);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        ashMesh.setMatrixAt(i, _mat4);
      }
      ashMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < sparkCount; i++) {
        const s = pSeeds[i];
        const age = ((elapsed * (0.9 + params.intensity * 1.2) + s.phase * 0.7) % 1.8) / 1.8;
        const vx = Math.cos(s.angle * 2) * (0.55 + params.intensity * 1.1);
        const vz = Math.sin(s.angle * 2) * (0.55 + params.intensity * 1.1);
        const y = 3.5 + age * (2.5 + params.intensity * 1.8) - 2.6 * age * age;
        _pos.set(vx * age, Math.max(0.6, y), vz * age);
        const sc = Math.max(0.01, (1 - age) * (0.7 + params.intensity));
        _scale.set(sc, sc, sc);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        sparkMesh.setMatrixAt(i, _mat4);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
    };
  } else if (modelId === 'solar-system') {
    cameraPos = [0, 7.2, 11.2];
    targetPos = [0, 1.4, 0];

    const sysGroup = new THREE.Group();
    sysGroup.position.y = 1.6;
    root.add(sysGroup);

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.9,
        roughness: 0.2,
      })
    );
    reg(sun, 'sun', 'Sun (G-Type Star)', 'Thermonuclear fusion core generating solar irradiance & holding planets in elliptical orbits.', 'Temp: 5,778 K surface');
    sysGroup.add(sun);

    const sunLight = new THREE.PointLight(0xffedd5, 4.5, 25);
    sysGroup.add(sunLight);

    const planetSpecs = [
      { id: 'mercury', name: 'Mercury', r: 1.5, size: 0.14, color: 0x94a3b8, speed: 1.7, ring: false },
      { id: 'venus', name: 'Venus', r: 2.05, size: 0.21, color: 0xeab308, speed: 1.25, ring: false },
      { id: 'earth', name: 'Earth & Moon', r: 2.75, size: 0.25, color: 0x38bdf8, speed: 0.95, ring: false },
      { id: 'mars', name: 'Mars', r: 3.4, size: 0.18, color: 0xef4444, speed: 0.72, ring: false },
      { id: 'jupiter', name: 'Jupiter', r: 4.55, size: 0.44, color: 0xfb923c, speed: 0.42, ring: false },
      { id: 'saturn', name: 'Saturn & Ice Rings', r: 5.7, size: 0.36, color: 0xfde047, speed: 0.31, ring: true },
      { id: 'uranus', name: 'Uranus', r: 6.6, size: 0.26, color: 0x67e8f9, speed: 0.22, ring: false },
      { id: 'neptune', name: 'Neptune', r: 7.35, size: 0.25, color: 0x3b82f6, speed: 0.17, ring: false },
    ];

    const planetGroups: Array<{ grp: THREE.Group; radius: number; speed: number; angle: number }> = [];
    const earthTex = createEarthAlbedoTexture(renderer);

    planetSpecs.forEach((spec, idx) => {
      const orbitRing = new THREE.Mesh(
        new THREE.RingGeometry(spec.r - 0.015, spec.r + 0.015, 64),
        new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide })
      );
      orbitRing.rotation.x = -Math.PI / 2;
      sysGroup.add(orbitRing);

      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.size, 20, 16),
        spec.id === 'earth'
          ? matStd(0xffffff, 0.55, 0.05, { map: earthTex })
          : matStd(spec.color, 0.55, 0.1)
      );
      grp.add(mesh);
      if (spec.id === 'earth') {
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), matStd(0xe2e8f0, 0.85, 0.05));
        moon.position.set(0.45, 0.05, 0);
        grp.add(moon);
      }
      if (spec.ring) {
        const satRing = new THREE.Mesh(
          new THREE.RingGeometry(spec.size * 1.35, spec.size * 2.25, 36),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        satRing.rotation.x = Math.PI / 2.6;
        grp.add(satRing);
      }
      reg(grp, spec.id, spec.name, `Orbits Sun at radius ${spec.r.toFixed(1)} scaled AU.`, `Kepler Period Index #${idx + 1}`);
      sysGroup.add(grp);
      planetGroups.push({ grp, radius: spec.r, speed: spec.speed, angle: idx * 1.1 });
    });

    // Instanced Asteroid Belt between Mars & Jupiter
    const astCount = 120;
    const astMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.055, 0),
      matStd(0x94a3b8, 0.9, 0.1),
      astCount
    );
    astMesh.frustumCulled = false;
    reg(astMesh, 'asteroid-belt', 'Main Asteroid Belt', 'Hundreds of rocky protoplanetary fragments orbiting between Mars and Jupiter.', '2.2 – 3.2 AU');
    sysGroup.add(astMesh);

    const astSeeds = Array.from({ length: astCount }, (_, i) => ({
      r: 3.78 + (i % 9) * 0.045,
      ang: (i / astCount) * Math.PI * 2,
      y: Math.sin(i * 1.7) * 0.14,
      s: 0.65 + (i % 5) * 0.22,
    }));

    updater = (_dt, elapsed, params) => {
      const spd = 0.45 + params.intensity * 1.3;
      const spreadScale = 1 + params.explode * 0.25;
      sun.rotation.y = elapsed * 0.25;
      planetGroups.forEach((p) => {
        const a = p.angle + elapsed * p.speed * spd;
        p.grp.position.set(Math.cos(a) * p.radius * spreadScale, 0, Math.sin(a) * p.radius * spreadScale);
        p.grp.rotation.y = elapsed * 1.2;
      });
      for (let i = 0; i < astCount; i++) {
        const a = astSeeds[i];
        const ang = a.ang + elapsed * 0.26 * spd;
        _pos.set(Math.cos(ang) * a.r * spreadScale, a.y, Math.sin(ang) * a.r * spreadScale);
        _scale.setScalar(a.s);
        _quat.setFromEuler(new THREE.Euler(elapsed * 0.4 + i, elapsed * 0.3, 0));
        _mat4.compose(_pos, _quat, _scale);
        astMesh.setMatrixAt(i, _mat4);
      }
      astMesh.instanceMatrix.needsUpdate = true;
    };
  } else if (modelId === 'black-hole') {
    cameraPos = [5.5, 3.2, 6.2];
    targetPos = [0, 1.8, 0];

    const bhGroup = new THREE.Group();
    bhGroup.position.y = 1.9;
    root.add(bhGroup);

    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x02040a })
    );
    reg(horizon, 'event-horizon', 'Event Horizon', 'Boundary where spacetime curvature makes escape velocity exceed speed of light c.', 'Rₛ = 2GM / c²');
    bhGroup.add(horizon);

    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.04, 16, 64),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    bhGroup.add(photonRing);

    const disk = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.42, 16, 64),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.7, roughness: 0.3 })
    );
    disk.scale.set(1, 1, 0.14);
    disk.rotation.x = Math.PI / 2.2;
    reg(disk, 'accretion-disk', 'Superheated Accretion Disk', 'Relativistic plasma spiraling toward the black hole emitting X-rays and orange glow.', '10⁷ – 10⁹ K');
    bhGroup.add(disk);

    const jetGeo = new THREE.ConeGeometry(0.32, 3.2, 20, 1, true);
    const jetMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const topJet = new THREE.Mesh(jetGeo, jetMat);
    topJet.position.y = 2.1;
    topJet.rotation.x = Math.PI;
    const botJet = new THREE.Mesh(jetGeo, jetMat);
    botJet.position.y = -2.1;
    const jets = new THREE.Group();
    jets.add(topJet, botJet);
    reg(jets, 'relativistic-jets', 'Polar Relativistic Jets', 'Magnetically collimated particle streams launched at nearly light speed.', 'v ≈ 0.99c');
    bhGroup.add(jets);

    updater = (_dt, elapsed, params) => {
      const spd = 0.6 + params.intensity * 1.8;
      disk.rotation.z = elapsed * spd;
      photonRing.rotation.y = elapsed * 0.8;
      jets.rotation.y = elapsed * 1.5;
      bhGroup.position.y = 1.9 + Math.sin(elapsed * 1.2) * 0.08;
    };
  } else if (modelId === 'space-station') {
    cameraPos = [5.8, 3.6, 6.2];
    targetPos = [0, 1.8, 0];

    const stGroup = new THREE.Group();
    stGroup.position.y = 1.9;
    root.add(stGroup);

    const truss = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.8, 12), matStd(0xcbd5e1, 0.35, 0.85));
    truss.rotation.z = Math.PI / 2;
    stGroup.add(truss);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.8, 20), matStd(0xe2e8f0, 0.35, 0.6));
    core.rotation.x = Math.PI / 2;
    reg(core, 'core-module', 'Pressurized Science Module', 'Microgravity laboratory truss maintaining 1 atm Earth cabin air.', 'LEO: 408 km');
    stGroup.add(core);

    const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), matStd(0x38bdf8, 0.15, 0.3, { emissive: 0x0284c7, emissiveIntensity: 0.4 }));
    cupola.position.set(0, -0.35, 0);
    stGroup.add(cupola);

    const wings = new THREE.Group();
    const wingMat = matStd(0x1d4ed8, 0.22, 0.75, { emissive: 0x1e3a8a, emissiveIntensity: 0.35 });
    [-2.4, -1.6, 1.6, 2.4].forEach((x) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.04, 3.2), wingMat);
      panel.position.set(x, 0, 0);
      wings.add(panel);
    });
    reg(wings, 'solar-wings', 'Photovoltaic Solar Wings', 'Dual-axis tracking solar arrays supplying 120 kW clean orbital electricity.', 'Output: 120 kW');
    stGroup.add(wings);

    const dock = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.7, 16), matStd(0xf97316, 0.4, 0.5));
    dock.rotation.x = Math.PI / 2;
    dock.position.set(0, 0, 1.65);
    reg(dock, 'docking-node', 'Crew Docking Adapter', 'Hermetic port welcoming Gaganyaan & supply spacecraft.', '15.5 Orbits/Day');
    stGroup.add(dock);

    updater = (_dt, elapsed, params) => {
      stGroup.rotation.y = elapsed * (0.2 + params.intensity * 0.4);
      wings.rotation.x = Math.sin(elapsed * 0.8) * 0.35;
      dock.position.z = 1.65 + params.explode * 0.7;
    };
  } else if (modelId === 'human-body' || modelId === 'human-heart') {
    cameraPos = [4.2, 2.8, 5.4];
    targetPos = [0, 1.9, 0];

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    if (modelId === 'human-body') {
      // Translucent torso + head silhouette
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        roughness: 0.25,
        depthWrite: false,
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.68, 2.1, 24), skinMat);
      torso.position.y = 1.55;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18), skinMat);
      head.position.y = 3.15;
      bodyGroup.add(torso, head);

      // Brain
      const brain = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), matStd(0xf9a8d4, 0.65, 0.05));
      brain.scale.set(1.05, 0.85, 1.15);
      brain.position.y = 3.18;
      reg(brain, 'brain', 'Cerebrum & Brain', '86-billion-neuron cognitive and motor command center.', '~20 W Power');
      bodyGroup.add(brain);

      // Spine + Ribs
      const skeletonGroup = new THREE.Group();
      const boneMat = matStd(0xf1f5f9, 0.6, 0.05);
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.1, 12), boneMat);
      spine.position.set(0, 1.55, -0.35);
      skeletonGroup.add(spine);
      for (let i = 0; i < 5; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.54 - i * 0.03, 0.04, 8, 24, Math.PI * 1.45), boneMat);
        rib.rotation.x = Math.PI / 2;
        rib.rotation.z = -Math.PI * 0.22;
        rib.position.set(0, 2.2 - i * 0.2, 0);
        skeletonGroup.add(rib);
      }
      reg(skeletonGroup, 'skeleton', 'Thoracic Ribcage & Spine', 'Protective calcium-phosphate skeletal frame guarding heart and lungs.', '206 Bones');
      bodyGroup.add(skeletonGroup);

      // Lungs
      const lungs = new THREE.Group();
      const lungMat = matStd(0xfb7185, 0.55, 0.05);
      const leftLung = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.45, 8, 16), lungMat);
      leftLung.position.set(-0.34, 1.95, 0.06);
      const rightLung = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.45, 8, 16), lungMat);
      rightLung.position.set(0.34, 1.95, 0.06);
      lungs.add(leftLung, rightLung);
      reg(lungs, 'lungs', 'Pulmonary Lungs', 'Alveolar air sacs exchanging O₂ and CO₂ with capillary blood.', '~70 m² Surface');
      bodyGroup.add(lungs);

      // Heart
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), matStd(0xdc2626, 0.35, 0.1, { emissive: 0x7f1d1d, emissiveIntensity: 0.4 }));
      heart.scale.set(0.95, 1.2, 0.9);
      heart.position.set(0.08, 1.92, 0.18);
      reg(heart, 'heart', 'Four-Chambered Heart', 'Double pump driving systemic oxygenated and pulmonary circulation.', '72 bpm');
      bodyGroup.add(heart);

      // Digestive stomach coil
      const digCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.45, 0.12),
        new THREE.Vector3(-0.24, 1.15, 0.18),
        new THREE.Vector3(0.22, 0.9, 0.12),
        new THREE.Vector3(-0.18, 0.68, 0.16),
      ]);
      const digestive = new THREE.Mesh(new THREE.TubeGeometry(digCurve, 24, 0.13, 10, false), matStd(0xf59e0b, 0.6, 0.05));
      reg(digestive, 'digestive', 'Digestive Tract & Stomach', 'Enzymatic breakdown & villi absorption powering cellular metabolism.', 'Stomach pH ~1.8');
      bodyGroup.add(digestive);

      updater = (_dt, elapsed, params) => {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(elapsed * (3.2 + params.intensity * 3))), 4) * 0.16;
        heart.scale.set(0.95 * beat, 1.2 * beat, 0.9 * beat);
        const breath = 1 + Math.sin(elapsed * 1.8) * 0.08;
        lungs.scale.set(breath, 1 + (breath - 1) * 0.5, breath);
        skeletonGroup.position.z = -params.explode * 0.7;
        lungs.position.x = params.explode * 0.45;
      };
    } else {
      // Dedicated detailed 3D Heart + circulating blood particles
      const heartCluster = new THREE.Group();
      heartCluster.position.y = 1.9;
      bodyGroup.add(heartCluster);

      const leftV = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 20), matStd(0xdc2626, 0.32, 0.12, { emissive: 0x7f1d1d, emissiveIntensity: 0.35 }));
      leftV.scale.set(0.88, 1.25, 0.85);
      reg(leftV, 'left-ventricle', 'Left Ventricle & Myocardium', 'Muscular chamber pumping oxygenated blood through the systemic aorta.', '120 mmHg Systolic');
      heartCluster.add(leftV);

      const aorta = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.18, 14, 28, Math.PI * 1.2),
        matStd(0xef4444, 0.35, 0.1)
      );
      aorta.position.set(0.15, 0.85, 0);
      reg(aorta, 'aorta-arch', 'Aortic Arch', 'Major systemic arterial trunk delivering oxygenated blood throughout the body.', '2.5 cm Diameter');
      heartCluster.add(aorta);

      const pulm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.19, 1.15, 16),
        matStd(0x3b82f6, 0.4, 0.1)
      );
      pulm.position.set(-0.35, 0.75, 0.2);
      pulm.rotation.z = 0.45;
      reg(pulm, 'pulmonary-trunk', 'Pulmonary Artery', 'Routes deoxygenated venous blood to lungs for CO₂/O₂ gas exchange.', '25/10 mmHg');
      heartCluster.add(pulm);

      const bloodLoop = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.08, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfca5a5 }),
        24
      );
      bloodLoop.frustumCulled = false;
      heartCluster.add(bloodLoop);

      updater = (_dt, elapsed, params) => {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(elapsed * (3.4 + params.intensity * 3))), 4) * 0.15;
        leftV.scale.set(0.88 * beat, 1.25 * beat, 0.85 * beat);
        aorta.position.y = 0.85 + params.explode * 0.4;
        pulm.position.x = -0.35 - params.explode * 0.45;
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2 + elapsed * (1.4 + params.intensity * 1.5);
          _pos.set(Math.cos(ang) * 1.55, Math.sin(ang * 2) * 0.55, Math.sin(ang) * 1.35);
          _scale.setScalar(1);
          _quat.identity();
          _mat4.compose(_pos, _quat, _scale);
          bloodLoop.setMatrixAt(i, _mat4);
        }
        bloodLoop.instanceMatrix.needsUpdate = true;
      };
    }
  } else if (modelId === 'human-brain') {
    cameraPos = [4.4, 2.8, 4.8];
    targetPos = [0, 1.6, 0];

    const br = new THREE.Group();
    br.position.y = 1.65;
    root.add(br);

    const cortex = new THREE.Group();
    const lobeMat = matStd(0xf472b6, 0.58, 0.05);
    const leftH = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 18), lobeMat);
    leftH.scale.set(0.75, 0.88, 1.25);
    leftH.position.x = -0.42;
    const rightH = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 18), lobeMat);
    rightH.scale.set(0.75, 0.88, 1.25);
    rightH.position.x = 0.42;
    cortex.add(leftH, rightH);
    reg(cortex, 'cerebral-cortex', 'Cerebral Hemispheres', 'Convoluted neocortex processing speech, memory, math, and sensory perception.', '86B Neurons');
    br.add(cortex);

    const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16), matStd(0xc084fc, 0.65, 0.05));
    cerebellum.scale.set(1.2, 0.72, 0.85);
    cerebellum.position.set(0, -0.52, -0.58);
    reg(cerebellum, 'cerebellum', 'Cerebellum', 'Maintains posture, balance, and precision muscular coordination.', '~50% of Neurons');
    br.add(cerebellum);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.95, 16), matStd(0x94a3b8, 0.5, 0.1));
    stem.position.set(0, -0.82, -0.1);
    reg(stem, 'brainstem', 'Medulla & Brainstem', 'Autonomic highway controlling breathing, heart rate, and cranial reflexes.', '12 Cranial Nerves');
    br.add(stem);

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    br.add(spark);

    updater = (_dt, elapsed, params) => {
      leftH.position.x = -0.42 - params.explode * 0.35;
      rightH.position.x = 0.42 + params.explode * 0.35;
      spark.position.set(Math.sin(elapsed * 4) * 0.6, Math.cos(elapsed * 3) * 0.4, Math.sin(elapsed * 2.5) * 0.6);
      br.rotation.y = elapsed * (0.25 + params.intensity * 0.4);
    };
  } else if (modelId === 'atom-bohr') {
    cameraPos = [4.6, 3.0, 5.2];
    targetPos = [0, 1.8, 0];

    const atom = new THREE.Group();
    atom.position.y = 1.85;
    root.add(atom);

    const nucleusGroup = new THREE.Group();
    const pMat = matStd(0xef4444, 0.3, 0.2, { emissive: 0x991b1b, emissiveIntensity: 0.45 });
    const nMat = matStd(0x3b82f6, 0.35, 0.25);
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), i % 2 === 0 ? pMat : nMat);
      const a = i * 2.3999;
      const y = (i / 11 - 0.5) * 0.42;
      sp.position.set(Math.cos(a) * 0.22, y, Math.sin(a) * 0.22);
      nucleusGroup.add(sp);
    }
    reg(nucleusGroup, 'nucleus', 'Atomic Nucleus (Protons + Neutrons)', 'Tightly bound core holding positive protons and neutral neutrons.', 'Diameter ~10⁻¹⁵ m');
    atom.add(nucleusGroup);

    const shells: Array<{ ring: THREE.Mesh; electrons: THREE.Mesh[]; speed: number; r: number }> = [];
    const eMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, roughness: 0.15 });
    const shellConfigs = [
      { r: 1.2, count: 2, tilt: new THREE.Euler(0.35, 0.2, 0), speed: 2.2, id: 'inner-shell', name: 'Inner K/L Electron Shells' },
      { r: 1.85, count: 4, tilt: new THREE.Euler(-0.7, 0.4, 0.4), speed: 1.45, id: 'valence-shell', name: 'Outer Valence Orbitals' },
      { r: 2.3, count: 2, tilt: new THREE.Euler(1.15, -0.5, 0.1), speed: 1.05, id: 'valence-shell', name: 'Outer Valence Orbitals' },
    ];
    shellConfigs.forEach((sc) => {
      const ringHolder = new THREE.Group();
      ringHolder.rotation.copy(sc.tilt);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(sc.r, 0.025, 10, 64),
        matStd(0x64748b, 0.4, 0.7)
      );
      ringHolder.add(ring);
      reg(ring, sc.id, sc.name, 'Quantized energy level occupied by orbiting electrons.', '2n² Capacity');
      const es: THREE.Mesh[] = [];
      for (let j = 0; j < sc.count; j++) {
        const em = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), eMat);
        ringHolder.add(em);
        es.push(em);
      }
      atom.add(ringHolder);
      shells.push({ ring, electrons: es, speed: sc.speed, r: sc.r });
    });

    updater = (_dt, elapsed, params) => {
      const spd = 0.6 + params.intensity * 1.8;
      nucleusGroup.rotation.y = elapsed * 0.9;
      shells.forEach((s, idx) => {
        const radius = s.r * (1 + params.explode * 0.22);
        s.ring.scale.setScalar(1 + params.explode * 0.22);
        s.electrons.forEach((em, eIdx) => {
          const a = elapsed * s.speed * spd + (eIdx / s.electrons.length) * Math.PI * 2 + idx;
          em.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        });
      });
    };
  } else if (modelId === 'molecule-h2o') {
    cameraPos = [4.2, 2.6, 4.6];
    targetPos = [0, 1.5, 0];

    const mol = new THREE.Group();
    mol.position.y = 1.65;
    root.add(mol);

    const oAtom = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 22), matStd(0xef4444, 0.25, 0.15));
    reg(oAtom, 'oxygen-atom', 'Oxygen Atom (δ⁻ Pole)', 'Electronegative core attracting shared bonding electron density.', 'EN = 3.44');
    mol.add(oAtom);

    const halfAngle = (104.5 * Math.PI) / 360;
    const bondLen = 1.45;
    [-1, 1].forEach((dir) => {
      const hx = Math.sin(halfAngle) * bondLen * dir;
      const hy = -Math.cos(halfAngle) * bondLen;
      const hAtom = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), matStd(0xf8fafc, 0.3, 0.1));
      hAtom.position.set(hx, hy, 0);
      reg(hAtom, 'hydrogen-atoms', 'Hydrogen Proton (δ⁺ Pole)', 'Forms polar hydrogen bonds with neighboring water molecules.', '∠HOH = 104.5°');
      mol.add(hAtom);

      const bondCurve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(hx, hy, 0));
      const bond = new THREE.Mesh(new THREE.TubeGeometry(bondCurve, 8, 0.11, 12, false), matStd(0x38bdf8, 0.3, 0.6));
      reg(bond, 'covalent-bond', 'Polar Covalent σ-Bond', 'Shared sp³–1s electron pair orbital overlap.', '464 kJ/mol');
      mol.add(bond);
    });

    updater = (_dt, elapsed, params) => {
      mol.rotation.y = elapsed * (0.5 + params.intensity * 0.9);
      mol.position.y = 1.65 + Math.sin(elapsed * 2) * 0.12;
    };
  } else if (modelId === 'crystal-lattice') {
    cameraPos = [4.6, 3.4, 5.2];
    targetPos = [0, 1.6, 0];

    const lat = new THREE.Group();
    lat.position.y = 1.75;
    root.add(lat);

    const naMat = matStd(0xa855f7, 0.28, 0.35);
    const clMat = matStd(0x22c55e, 0.25, 0.2);
    const strutMat = matStd(0x94a3b8, 0.4, 0.6);

    const nodes: Array<{ mesh: THREE.Mesh; base: THREE.Vector3 }> = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const isNa = (Math.abs(x + y + z) % 2) === 0;
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(isNa ? 0.19 : 0.27, 16, 14),
            isNa ? naMat : clMat
          );
          const base = new THREE.Vector3(x * 0.9, y * 0.9, z * 0.9);
          m.position.copy(base);
          reg(
            m,
            isNa ? 'cation' : 'anion',
            isNa ? 'Sodium Cation (Na⁺)' : 'Chloride Anion (Cl⁻)',
            'Alternating FCC ionic grid maximizing electrostatic attraction.',
            'Coord. No = 6'
          );
          lat.add(m);
          nodes.push({ mesh: m, base });
        }
      }
    }
    const wireBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.8, 1.8),
      new THREE.MeshBasicMaterial({ color: 0x475569, wireframe: true })
    );
    lat.add(wireBox);

    updater = (_dt, elapsed, params) => {
      lat.rotation.y = elapsed * (0.35 + params.intensity * 0.7);
      const expand = 1 + params.explode * 0.45;
      nodes.forEach((n) => n.mesh.position.copy(n.base).multiplyScalar(expand));
      wireBox.scale.setScalar(expand);
    };
  } else if (modelId === 'reaction-beaker') {
    cameraPos = [4.2, 2.8, 4.8];
    targetPos = [0, 1.4, 0];

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.22, 24), matStd(0x334155, 0.5, 0.6));
    stand.position.y = 0.11;
    root.add(stand);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      depthWrite: false,
    });
    const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.4, 28, 1, true), glassMat);
    flask.position.y = 1.42;
    reg(flask, 'reaction-flask', 'Borosilicate Reaction Vessel', 'Aqueous neutralization chamber holding acid-carbonate reactants.', 'ΔH < 0');
    root.add(flask);

    const liquidMat = matStd(0x06b6d4, 0.2, 0.1, { emissive: 0x0891b2, emissiveIntensity: 0.35, transparent: true, opacity: 0.8 });
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 1.35, 24), liquidMat);
    liquid.position.y = 0.9;
    root.add(liquid);

    const bCount = 36;
    const bubbles = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      bCount
    );
    bubbles.frustumCulled = false;
    reg(bubbles, 'gas-bubbles', 'Effervescent CO₂ Bubbles', 'Carbon dioxide gas nucleating rapidly as carbonic acid decomposes.', '22.4 L/mol STP');
    root.add(bubbles);

    updater = (_dt, elapsed, params) => {
      const rate = 0.6 + params.intensity * 1.8;
      liquidMat.color.setHSL(0.5 - params.intensity * 0.22, 0.8, 0.52);
      for (let i = 0; i < bCount; i++) {
        const cycle = ((elapsed * rate + i * 0.23) % 1.4) / 1.4;
        const r = (i % 5) * 0.14;
        const a = i * 1.9;
        _pos.set(Math.cos(a) * r, 0.35 + cycle * 2.1, Math.sin(a) * r);
        _scale.setScalar(0.6 + cycle * 0.8);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        bubbles.setMatrixAt(i, _mat4);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    };
  } else if (modelId === 'physics-pendulum') {
    cameraPos = [4.6, 3.0, 5.4];
    targetPos = [0, 1.8, 0];

    const frameMat = matStd(0x475569, 0.35, 0.8);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.4), frameMat);
    base.position.y = 0.11;
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 14), frameMat);
    leftPost.position.set(-1.1, 1.9, 0);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 14), frameMat);
    rightPost.position.set(1.1, 1.9, 0);
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 14), frameMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 3.65, 0);
    root.add(base, leftPost, rightPost, topBar);

    const pivot = new THREE.Group();
    pivot.position.set(0, 3.65, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 12), matStd(0xe2e8f0, 0.2, 0.9));
    rod.position.y = -1.2;
    reg(rod, 'pivot-arm', 'Low-Friction Pivot & Rod', 'Suspends mass bob to swing cleanly under gravity restoring torque.', 'ω = √(g/L)');
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20), matStd(0xf59e0b, 0.18, 0.88));
    bob.position.y = -2.4;
    reg(bob, 'brass-bob', 'High-Density Brass Bob', 'Continuously converts mgh potential energy into ½mv² kinetic energy.', 'T = 2π√(L/g)');
    pivot.add(rod, bob);
    root.add(pivot);

    updater = (_dt, elapsed, params) => {
      const amp = 0.35 + params.intensity * 0.55;
      pivot.rotation.z = amp * Math.sin(elapsed * 2.4);
    };
  } else if (modelId === 'physics-newton-cradle') {
    cameraPos = [4.6, 2.8, 5.2];
    targetPos = [0, 1.6, 0];

    const frameMat = matStd(0x334155, 0.35, 0.75);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.6), frameMat);
    base.position.y = 0.11;
    const topLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 12), frameMat);
    topLeft.rotation.z = Math.PI / 2;
    topLeft.position.set(0, 3.1, -0.6);
    const topRight = topLeft.clone();
    topRight.position.z = 0.6;
    const rails: THREE.Mesh[] = [];
    [[-1.6, -0.6], [1.6, -0.6], [-1.6, 0.6], [1.6, 0.6]].forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 12), frameMat);
      p.position.set(x, 1.6, z);
      rails.push(p);
    });
    const frameGrp = new THREE.Group();
    frameGrp.add(base, topLeft, topRight, ...rails);
    reg(frameGrp, 'support-frame', 'Bifilar Suspension Frame', 'Twin suspension wires restrict impacts to a single vertical plane.', 'ΔKE ≈ 0');
    root.add(frameGrp);

    const ballMat = matStd(0xe2e8f0, 0.12, 0.95);
    const pivots: THREE.Group[] = [];
    for (let i = 0; i < 5; i++) {
      const piv = new THREE.Group();
      piv.position.set((i - 2) * 0.52, 3.1, 0);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 8), matStd(0x94a3b8, 0.4, 0.8));
      wire.position.y = -0.95;
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), ballMat);
      sp.position.y = -1.9;
      reg(sp, 'chrome-spheres', 'Elastic Steel Spheres', 'Transmits linear momentum & kinetic energy instantaneously (e ≈ 0.99).', 'p = m·v');
      piv.add(wire, sp);
      root.add(piv);
      pivots.push(piv);
    }

    updater = (_dt, elapsed, params) => {
      const theta = Math.sin(elapsed * 3.1) * (0.45 + params.intensity * 0.45);
      pivots[0].rotation.z = Math.min(0, theta);
      pivots[4].rotation.z = Math.max(0, theta);
    };
  } else if (modelId === 'physics-prism') {
    cameraPos = [4.6, 3.0, 5.2];
    targetPos = [0, 1.4, 0];

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 24), matStd(0x334155, 0.5, 0.6));
    ped.position.y = 0.3;
    root.add(ped);

    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 1.8, 3),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, roughness: 0.05, metalness: 0.05 })
    );
    prism.position.y = 1.5;
    reg(prism, 'glass-prism', 'Crown-Glass Prism (A=60°)', 'Refracts light inversely by wavelength, separating white light into VIBGYOR.', 'n ≈ 1.52');
    root.add(prism);

    const inRay = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    inRay.rotation.z = Math.PI / 2 - 0.15;
    inRay.position.set(-1.6, 1.35, 0);
    root.add(inRay);

    const spectrumGrp = new THREE.Group();
    const cols = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0x6366f1, 0xa855f7];
    cols.forEach((c, idx) => {
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 10), new THREE.MeshBasicMaterial({ color: c }));
      ray.rotation.z = Math.PI / 2 + 0.12 + idx * 0.045;
      ray.position.set(1.7, 1.52 - idx * 0.09, 0);
      spectrumGrp.add(ray);
    });
    reg(spectrumGrp, 'spectrum-rays', 'VIBGYOR Dispersed Rays', 'Violet deviates most strongly while Red experiences minimum angular bending.', '400–700 nm');
    root.add(spectrumGrp);

    updater = (_dt, elapsed, params) => {
      prism.rotation.y = Math.sin(elapsed * 0.7) * (0.2 + params.intensity * 0.35);
    };
  } else if (modelId === 'physics-motor') {
    cameraPos = [4.6, 3.0, 5.2];
    targetPos = [0, 1.5, 0];

    const stators = new THREE.Group();
    const north = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 1.8), matStd(0xef4444, 0.45, 0.35));
    north.position.set(-1.65, 1.5, 0);
    const south = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 1.8), matStd(0x3b82f6, 0.45, 0.35));
    south.position.set(1.65, 1.5, 0);
    stators.add(north, south);
    reg(stators, 'stator-magnets', 'North & South Stator Poles', 'Produces uniform radial magnetic field B across the rotor coil.', 'Φ = B·A');
    root.add(stators);

    const armature = new THREE.Group();
    armature.position.set(0, 1.5, 0);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 12, 24), matStd(0xf59e0b, 0.22, 0.88));
    coil.scale.set(0.75, 1.15, 1);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 16), matStd(0xcbd5e1, 0.25, 0.9));
    shaft.rotation.x = Math.PI / 2;
    armature.add(coil, shaft);
    reg(armature, 'armature-coil', 'Rotating Copper Armature', 'Current-carrying loop driven continuously by Lorentz forces F = B·I·L.', 'τ = N·B·I·A');
    root.add(armature);

    updater = (_dt, elapsed, params) => {
      armature.rotation.z = elapsed * (2.2 + params.intensity * 5.0);
      north.position.x = -1.65 - params.explode * 0.55;
      south.position.x = 1.65 + params.explode * 0.55;
    };
  } else if (modelId === 'physics-wave') {
    cameraPos = [5.4, 3.8, 5.6];
    targetPos = [0, 1.2, 0];

    const geo = new THREE.PlaneGeometry(5.8, 5.8, 36, 36);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.4,
      wireframe: false,
      side: THREE.DoubleSide,
    });
    const waveMesh = new THREE.Mesh(geo, mat);
    waveMesh.position.y = 1.3;
    reg(waveMesh, 'wave-mesh', '3D Harmonic Wave Field', 'Real-time superposition of two harmonic waves showing constructive crests and nodal troughs.', 'v = f · λ');
    root.add(waveMesh);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    updater = (_dt, elapsed, params) => {
      const amp = 0.28 + params.intensity * 0.55;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const y = amp * Math.sin(x * 1.8 - elapsed * 3.5) * Math.cos(z * 1.4 + elapsed * 2.1);
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    };
  } else if (modelId === 'plant-cell' || modelId === 'animal-cell') {
    cameraPos = [4.8, 3.8, 5.2];
    targetPos = [0, 1.3, 0];
    const isPlant = modelId === 'plant-cell';

    const outer = new THREE.Mesh(
      isPlant ? new THREE.BoxGeometry(3.6, 1.35, 2.8) : new THREE.SphereGeometry(1.9, 28, 22, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65),
      matStd(isPlant ? 0x15803d : 0xec4899, 0.55, 0.05, { transparent: true, opacity: 0.65 })
    );
    outer.position.y = isPlant ? 0.72 : 1.1;
    reg(
      outer,
      isPlant ? 'cell-wall' : 'plasma-membrane',
      isPlant ? 'Cellulose Cell Wall' : 'Fluid Mosaic Plasma Membrane',
      isPlant ? 'Rigid structural polysaccharide wall protecting plant turgor.' : 'Selective semi-permeable phospholipid bilayer.',
      isPlant ? 'Cellulose Polymer' : '~7.5 nm Thick'
    );
    root.add(outer);

    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.55, 22, 18), matStd(0x8b5cf6, 0.35, 0.1));
    nucleus.position.set(-0.2, 1.1, 0);
    reg(nucleus, 'nucleus', 'Nucleus & Chromatin', 'Contains genomic DNA coordinating cellular metabolism and mitosis.', '6–10 μm');
    root.add(nucleus);

    const mitos = new THREE.Group();
    [-0.95, 0.9].forEach((x, idx) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 8, 14), matStd(0xf97316, 0.4, 0.1));
      m.position.set(x, 1.05, idx === 0 ? 0.55 : -0.45);
      m.rotation.z = 0.9;
      mitos.add(m);
    });
    reg(mitos, 'mitochondria', 'Mitochondria Powerhouse', 'Produces ATP energy via oxidative phosphorylation in inner cristae.', '36–38 ATP');
    root.add(mitos);

    if (isPlant) {
      const chloros = new THREE.Group();
      [[0.75, 0.55], [-0.85, -0.55]].forEach(([x, z]) => {
        const ch = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), matStd(0x22c55e, 0.35, 0.1));
        ch.scale.set(1.3, 0.65, 0.9);
        ch.position.set(x, 1.12, z);
        chloros.add(ch);
      });
      reg(chloros, 'chloroplast', 'Chloroplasts', 'Captures solar photons in chlorophyll to synthesize glucose.', 'Photosynthesis');
      root.add(chloros);

      const vac = new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 16), matStd(0x38bdf8, 0.18, 0.05, { transparent: true, opacity: 0.7 }));
      vac.scale.set(1.2, 0.7, 0.9);
      vac.position.set(0.55, 0.95, -0.1);
      reg(vac, 'vacuole', 'Central Tonoplast Vacuole', 'Stores water and solutes while maintaining cell turgor.', 'Up to 80% vol');
      root.add(vac);
    }

    updater = (_dt, elapsed, params) => {
      nucleus.position.y = 1.1 + params.explode * 0.65;
      mitos.rotation.y = elapsed * (0.4 + params.intensity * 0.6);
    };
  } else if (modelId === 'dna-helix') {
    cameraPos = [4.4, 2.8, 4.8];
    targetPos = [0, 2.0, 0];

    const dna = new THREE.Group();
    root.add(dna);

    const b1Mat = matStd(0x38bdf8, 0.3, 0.2);
    const b2Mat = matStd(0xa855f7, 0.3, 0.2);
    const rungColors = [0xef4444, 0x22c55e, 0xf59e0b, 0xec4899];

    for (let i = 0; i < 16; i++) {
      const y = 0.4 + i * 0.22;
      const a = i * 0.48;
      const r = 0.72;
      const p1 = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const p2 = new THREE.Vector3(-Math.cos(a) * r, y, -Math.sin(a) * r);

      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), b1Mat);
      s1.position.copy(p1);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), b2Mat);
      s2.position.copy(p2);
      reg(s1, 'backbone', 'Sugar-Phosphate Backbone', 'Antiparallel 5′→3′ & 3′→5′ deoxyribose strands.', '10 bp / Turn');
      reg(s2, 'backbone', 'Sugar-Phosphate Backbone', 'Antiparallel nucleotide rails stabilizing genetic code.', 'Pitch: 3.4 nm');

      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, r * 2, 10),
        matStd(rungColors[i % rungColors.length], 0.35, 0.1)
      );
      rung.position.set(0, y, 0);
      rung.rotation.order = 'YXZ';
      rung.rotation.y = -a;
      rung.rotation.z = Math.PI / 2;
      reg(rung, 'at-pair', 'Hydrogen-Bonded Base Pair (A=T / G≡C)', 'Chargaff complementary bases encoding amino acid codons.', 'Width: 2.0 nm');
      dna.add(s1, s2, rung);
    }

    updater = (_dt, elapsed, params) => {
      dna.rotation.y = elapsed * (0.65 + params.intensity * 1.1);
    };
  } else if (modelId === 'bacteriophage') {
    cameraPos = [4.4, 2.8, 5.0];
    targetPos = [0, 1.8, 0];

    const phage = new THREE.Group();
    root.add(phage);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), matStd(0x06b6d4, 0.28, 0.3));
    head.position.y = 2.85;
    reg(head, 'capsid-head', 'Icosahedral Protein Capsid', 'Geometric capsid housing tightly coiled viral DNA genome.', 'Size ~90 nm');
    phage.add(head);

    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.4, 16), matStd(0x8b5cf6, 0.4, 0.35));
    sheath.position.y = 1.65;
    reg(sheath, 'tail-sheath', 'Contractile Helical Sheath', 'Contracts like a spring syringe to inject DNA into host bacteria.', '144 Subunits');
    phage.add(sheath);

    const legs = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.24, 0.95, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.85, 0.72, Math.sin(a) * 0.85),
        new THREE.Vector3(Math.cos(a) * 1.15, 0.08, Math.sin(a) * 1.15),
      ]);
      const leg = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.04, 8, false), matStd(0xf59e0b, 0.35, 0.5));
      legs.add(leg);
    }
    reg(legs, 'tail-fibers', 'Receptor Tail Fibers', 'Recognizes specific bacterial cell-wall proteins for attachment.', '6 Articulated Legs');
    phage.add(legs);

    updater = (_dt, elapsed, params) => {
      phage.rotation.y = elapsed * (0.4 + params.intensity * 0.7);
      head.position.y = 2.85 + params.explode * 0.5;
    };
  } else if (modelId === 'earth-layers' || modelId === 'earthquake-fault') {
    cameraPos = [4.6, 3.0, 5.2];
    targetPos = [0, 1.7, 0];

    if (modelId === 'earth-layers') {
      const earthGrp = new THREE.Group();
      earthGrp.position.y = 1.8;
      root.add(earthGrp);

      const earthTex = createEarthAlbedoTexture(renderer);
      const crust = new THREE.Mesh(
        new THREE.SphereGeometry(1.75, 36, 28, 0, Math.PI * 1.55),
        matStd(0xffffff, 0.65, 0.05, { map: earthTex, side: THREE.DoubleSide })
      );
      reg(crust, 'crust', 'Oceanic & Continental Crust', 'Rocky outer lithospheric plates carrying continents, volcanoes, and oceans.', '5–70 km Thick');
      earthGrp.add(crust);

      const mantle = new THREE.Mesh(
        new THREE.SphereGeometry(1.42, 28, 22, 0, Math.PI * 1.65),
        matStd(0xea580c, 0.55, 0.1, { side: THREE.DoubleSide })
      );
      reg(mantle, 'mantle', 'Silicate Mantle', 'Ductile convecting magma layer driving continental drift & earthquakes.', '~2,900 km Deep');
      earthGrp.add(mantle);

      const outerCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 24, 18, 0, Math.PI * 1.8),
        matStd(0xf59e0b, 0.3, 0.4, { emissive: 0xd97706, emissiveIntensity: 0.45 })
      );
      reg(outerCore, 'outer-core', 'Liquid Outer Core', 'Molten iron-nickel convection currents generating Earth magnetic shield.', '2,260 km Thick');
      earthGrp.add(outerCore);

      const innerCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 20, 16),
        matStd(0xfef08a, 0.2, 0.5, { emissive: 0xfacc15, emissiveIntensity: 0.9 })
      );
      reg(innerCore, 'inner-core', 'Solid Iron Inner Core', 'Super-pressurized crystalline iron ball hotter than the Sun surface.', '5,400 °C');
      earthGrp.add(innerCore);

      updater = (_dt, elapsed, params) => {
        earthGrp.rotation.y = elapsed * (0.3 + params.intensity * 0.6);
        crust.scale.setScalar(1 + params.explode * 0.18);
      };
    } else {
      const slabA = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 3.2), matStd(0x64748b, 0.85, 0.05));
      slabA.position.set(-1.32, 0.45, 0);
      const slabB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 3.2), matStd(0x78716c, 0.85, 0.05));
      slabB.position.set(1.32, 0.45, 0);
      root.add(slabA, slabB);

      const hypo = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      hypo.position.set(0, 0.5, 0);
      reg(hypo, 'hypocenter', 'Seismic Hypocenter Focus', 'Locked tectonic fault rupture releasing sudden elastic strain energy.', 'P-wave 6–8 km/s');
      root.add(hypo);

      const waves: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.58, 40),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.92;
        reg(ring, 'seismic-ripples', 'Surface Seismic Waves', 'Expanding surface ripples recorded on seismographs to triangulate epicenters.', 'Moment Magnitude');
        root.add(ring);
        waves.push(ring);
      }

      updater = (_dt, elapsed, params) => {
        const quake = Math.sin(elapsed * (3.5 + params.intensity * 6)) * 0.14 * params.intensity;
        slabA.position.z = quake;
        slabB.position.z = -quake;
        waves.forEach((w, idx) => {
          const cycle = ((elapsed * (0.7 + params.intensity * 0.8) + idx * 0.33) % 1);
          w.scale.setScalar(0.6 + cycle * 4.5);
          (w.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - cycle);
        });
      };
    }
  } else if (modelId === 'egypt-pyramid') {
    cameraPos = [5.4, 3.8, 5.8];
    targetPos = [0, 1.3, 0];

    const sand = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.9, 0.25, 32), matStd(0xd97706, 0.95, 0));
    sand.position.y = 0.125;
    root.add(sand);

    const pyr = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 2.9, 4),
      matStd(0xf59e0b, 0.82, 0.05, { transparent: true, opacity: 0.88 })
    );
    pyr.position.y = 1.65;
    pyr.rotation.y = Math.PI / 4;
    reg(pyr, 'limestone-casing', 'Stepped Limestone Pyramid', '2.3 million precision-cut limestone blocks aligned to true North (2560 BCE).', 'Height: 146.6 m');
    root.add(pyr);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.42, 4), matStd(0xfde047, 0.18, 0.88));
    cap.position.y = 3.05;
    cap.rotation.y = Math.PI / 4;
    root.add(cap);

    const chamber = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.55, 0.85),
      matStd(0xef4444, 0.4, 0.2, { emissive: 0xb91c1c, emissiveIntensity: 0.6 })
    );
    chamber.position.set(0, 1.15, 0);
    reg(chamber, 'inner-chamber', 'Granite King Chamber', 'Internal granite sanctuary relieved by corbelled limestone beams.', '2560 BCE Old Kingdom');
    root.add(chamber);

    updater = (_dt, elapsed, params) => {
      (pyr.material as THREE.MeshStandardMaterial).opacity = params.explode > 0.2 ? 0.38 : 0.92;
      cap.position.y = 3.05 + params.explode * 0.7;
      root.rotation.y = elapsed * (0.15 + params.intensity * 0.25);
    };
  } else if (modelId === 'indian-temple') {
    cameraPos = [5.2, 3.6, 5.8];
    targetPos = [0, 1.7, 0];

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 3.6), matStd(0x94a3b8, 0.85, 0.05));
    plinth.position.y = 0.2;
    root.add(plinth);

    const shikhara = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const s = 1.9 - i * 0.26;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(s, 0.42, s), matStd(0xd97706, 0.72, 0.08));
      tier.position.set(0, 0.6 + i * 0.42, -0.5);
      shikhara.add(tier);
    }
    const kalasha = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), matStd(0xfacc15, 0.2, 0.88));
    kalasha.position.set(0, 3.25, -0.5);
    shikhara.add(kalasha);
    reg(shikhara, 'shikhara-tower', 'Stepped Vimana / Shikhara Spire', 'Self-similar fractal stone tower rising above the sanctum.', 'Vastu Harmonic Ratio');
    root.add(shikhara);

    const hall = new THREE.Group();
    const pMat = matStd(0xcbd5e1, 0.7, 0.08);
    [-0.75, 0.75].forEach((x) => {
      [0.65, 1.35].forEach((z) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.2, 12), pMat);
        col.position.set(x, 1.0, z);
        hall.add(col);
      });
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 1.35), matStd(0xb45309, 0.75, 0.05));
    roof.position.set(0, 1.7, 1.0);
    hall.add(roof);
    reg(hall, 'mandapa-pillars', 'Pillared Mandapa Hall', 'Resonant sculpted granite colonnade welcoming scholars and visitors.', 'Dry-Stone Interlock');
    root.add(hall);

    updater = (_dt, elapsed, params) => {
      shikhara.position.y = params.explode * 0.4;
      root.rotation.y = elapsed * (0.18 + params.intensity * 0.3);
    };
  } else if (modelId === 'dinosaur-trex') {
    cameraPos = [5.2, 3.2, 5.6];
    targetPos = [0, 1.4, 0];

    const bed = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.3, 28), matStd(0x78350f, 0.92, 0));
    bed.position.y = 0.15;
    reg(bed, 'fossil-bed', 'Cretaceous Fossil Strata', 'Sedimentary sandstone preserving theropod fossils & K-Pg boundary.', '68–66 Ma');
    root.add(bed);

    const dino = new THREE.Group();
    dino.position.y = 0.3;
    const hideMat = matStd(0x3f6212, 0.65, 0.08);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.35, 10, 16), hideMat);
    body.rotation.z = Math.PI / 2.4;
    body.position.set(0, 1.5, 0);
    dino.add(body);

    const skullGrp = new THREE.Group();
    skullGrp.position.set(1.05, 2.2, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.55), hideMat);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, 0.45), matStd(0x65a30d, 0.6, 0.05));
    jaw.position.set(0.05, -0.32, 0);
    skullGrp.add(skull, jaw);
    reg(skullGrp, 'trex-skull', 'Theropod T-Rex Skull & Jaw', 'Bone-crushing Cretaceous apex predator skull with binocular vision.', '~50,000 N Bite');
    dino.add(skullGrp);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 12), hideMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-1.45, 1.4, 0);
    dino.add(tail);

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.25, 12), hideMat);
    legL.position.set(0, 0.65, 0.35);
    const legR = legL.clone();
    legR.position.z = -0.35;
    dino.add(legL, legR);
    root.add(dino);

    updater = (_dt, elapsed, params) => {
      const stride = Math.sin(elapsed * (2.6 + params.intensity * 2.5));
      legL.rotation.z = stride * 0.35;
      legR.rotation.z = -stride * 0.35;
      jaw.rotation.z = -Math.abs(Math.sin(elapsed * 2)) * 0.28;
      tail.rotation.y = Math.sin(elapsed * 2) * 0.18;
    };
  } else if (modelId === 'math-solids' || modelId === 'math-coords') {
    cameraPos = [5.2, 3.6, 5.6];
    targetPos = [0, 1.4, 0];

    if (modelId === 'math-solids') {
      const solidsGrp = new THREE.Group();
      root.add(solidsGrp);

      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 20), matStd(0x38bdf8, 0.25, 0.35));
      sp.position.set(-1.5, 1.1, 0.6);
      reg(sp, 'sphere-solid', 'Sphere (V = 4/3 πr³)', 'Encloses maximum possible volume for a given surface area 4πr².', 'SA = 4πr²');
      solidsGrp.add(sp);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.45, 24), matStd(0xf97316, 0.35, 0.25));
      cone.position.set(0, 1.1, -0.7);
      reg(cone, 'cone-pyramid', 'Right Circular Cone (V = ⅓ πr²h)', 'Exact one-third volume ratio relative to its circumscribing cylinder.', 'l = √(r² + h²)');
      solidsGrp.add(cone);

      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.16, 72, 16), matStd(0xa855f7, 0.22, 0.55));
      knot.position.set(1.5, 1.2, 0.6);
      reg(knot, 'torus-knot', 'Toroidal Knot Manifold', 'Parametric closed 3D curve demonstrating topology and surface curvature.', 'Euler χ = 0');
      solidsGrp.add(knot);

      updater = (_dt, elapsed, params) => {
        const s = 0.6 + params.intensity * 1.2;
        sp.rotation.y = elapsed * s;
        cone.rotation.y = elapsed * s;
        knot.rotation.y = elapsed * s;
        knot.rotation.x = elapsed * s * 0.5;
      };
    } else {
      const axes = new THREE.AxesHelper(2.5);
      axes.position.y = 1.4;
      reg(axes, 'xyz-axes', 'Orthogonal X-Y-Z Axes', 'Perpendicular Cartesian basis vectors (Red=X, Green=Y, Blue=Z).', '|r| = √(x²+y²+z²)');
      root.add(axes);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * Math.PI * 4;
        pts.push(new THREE.Vector3(Math.cos(t) * 1.35, 1.4 + Math.sin(t * 2) * 0.65, Math.sin(t) * 1.35));
      }
      const curveMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.06, 10, false),
        matStd(0x38bdf8, 0.2, 0.5, { emissive: 0x0284c7, emissiveIntensity: 0.6 })
      );
      reg(curveMesh, 'trig-curve', '3D Parametric Trigonometric Curve', 'Helical harmonic path r(t) = (R cos t, A sin 2t, R sin t).', 'Period = 2π');
      root.add(curveMesh);

      updater = (_dt, elapsed, params) => {
        curveMesh.rotation.y = elapsed * (0.4 + params.intensity * 0.8);
      };
    }
  } else if (modelId === 'v4-engine') {
    cameraPos = [5.0, 3.2, 5.4];
    targetPos = [0, 1.4, 0];

    const block = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.3, 1.35),
      matStd(0x334155, 0.45, 0.7, { transparent: true, opacity: 0.45 })
    );
    block.position.y = 1.1;
    root.add(block);

    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 16), matStd(0xe2e8f0, 0.2, 0.92));
    crank.rotation.z = Math.PI / 2;
    crank.position.y = 0.6;
    reg(crank, 'crankshaft', 'Balanced Forged Crankshaft', 'Converts reciprocating linear piston force into rotary shaft torque.', '4-Stroke 1-3-4-2');
    root.add(crank);

    const pistons: THREE.Mesh[] = [];
    const offsets = [0, Math.PI, Math.PI, 0];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 18), matStd(0xf59e0b, 0.25, 0.85));
      p.position.set(-1.05 + i * 0.7, 1.35, 0);
      reg(p, 'pistons', 'Reciprocating Aluminum Pistons', 'Compresses air-fuel charge and harnesses adiabatic combustion expansion.', 'Otto Cycle');
      root.add(p);
      pistons.push(p);
    }

    updater = (_dt, elapsed, params) => {
      const rpm = 3.5 + params.intensity * 9;
      crank.rotation.x = elapsed * rpm;
      pistons.forEach((p, idx) => {
        p.position.y = 1.35 + Math.sin(elapsed * rpm + offsets[idx]) * 0.34;
      });
      block.position.y = 1.1 + params.explode * 0.9;
    };
  } else if (modelId === 'wind-turbine') {
    cameraPos = [5.4, 3.6, 5.8];
    targetPos = [0, 2.0, 0];

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 3.2, 18), matStd(0xf1f5f9, 0.35, 0.3));
    tower.position.set(-0.7, 1.6, 0);
    root.add(tower);

    const rotor = new THREE.Group();
    rotor.position.set(-0.7, 3.2, 0.26);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), matStd(0x38bdf8, 0.25, 0.5));
    rotor.add(hub);
    for (let i = 0; i < 3; i++) {
      const bladeGrp = new THREE.Group();
      bladeGrp.rotation.z = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 0.04), matStd(0xf8fafc, 0.3, 0.2));
      blade.position.y = 0.82;
      bladeGrp.add(blade);
      rotor.add(bladeGrp);
    }
    reg(rotor, 'rotor-blades', 'Aerodynamic Rotor & Generator', 'Converts wind kinetic energy P = ½ρAv³ into alternating electrical power.', 'Betz ≤ 59.3%');
    root.add(rotor);

    const solarGrp = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.2), matStd(0x1d4ed8, 0.2, 0.75, { emissive: 0x1e3a8a, emissiveIntensity: 0.3 }));
    panel.position.set(1.3, 0.7, 0.2);
    panel.rotation.x = 0.45;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.7, 12), matStd(0x64748b, 0.4, 0.7));
    pole.position.set(1.3, 0.35, 0.2);
    solarGrp.add(panel, pole);
    reg(solarGrp, 'solar-array', 'Photovoltaic Solar Array', 'Monocrystalline p-n junction cells converting solar photons directly into DC voltage.', 'η ≈ 22%');
    root.add(solarGrp);

    updater = (_dt, elapsed, params) => {
      rotor.rotation.z = -elapsed * (1.8 + params.intensity * 4.5);
    };
  } else if (modelId === 'jet-aircraft') {
    cameraPos = [5.2, 3.0, 5.4];
    targetPos = [0, 1.6, 0];

    const jet = new THREE.Group();
    jet.position.y = 1.65;
    root.add(jet);

    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.6, 20), matStd(0xe2e8f0, 0.22, 0.75));
    fuselage.rotation.x = Math.PI / 2;
    jet.add(fuselage);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), matStd(0x38bdf8, 0.1, 0.4, { emissive: 0x0284c7, emissiveIntensity: 0.4 }));
    canopy.scale.set(0.8, 0.65, 1.8);
    canopy.position.set(0, 0.26, 0.55);
    jet.add(canopy);

    const wings = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.25), matStd(0x94a3b8, 0.25, 0.8));
    wings.position.set(0, 0, -0.35);
    reg(wings, 'swept-wings', 'Swept Airfoil Wings', 'Generates Bernoulli aerodynamic lift via upper/lower pressure differential.', 'P + ½ρv² = const');
    jet.add(wings);

    const burner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 0.45, 16),
      matStd(0xf97316, 0.2, 0.5, { emissive: 0xf97316, emissiveIntensity: 1.8 })
    );
    burner.rotation.x = Math.PI / 2;
    burner.position.set(0, 0, -1.9);
    reg(burner, 'turbofans', 'Afterburner Propulsion Nozzle', 'Accelerates exhaust gas rearward for Newton Third Law thrust.', 'F = ṁ(v_e − v₀)');
    jet.add(burner);

    updater = (_dt, elapsed, params) => {
      jet.rotation.z = Math.sin(elapsed * 1.4) * 0.22;
      jet.position.y = 1.65 + Math.sin(elapsed * 2.1) * 0.15;
      jet.rotation.y = elapsed * 0.25;
      burner.scale.z = 1 + params.intensity * 0.9 + Math.sin(elapsed * 18) * 0.1;
    };
  } else if (modelId === 'robot-rover') {
    cameraPos = [4.6, 3.0, 5.2];
    targetPos = [0, 1.2, 0];

    const rover = new THREE.Group();
    root.add(rover);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 2.3), matStd(0xf59e0b, 0.35, 0.65));
    deck.position.y = 0.95;
    rover.add(deck);

    const mast = new THREE.Group();
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.05, 12), matStd(0xe2e8f0, 0.3, 0.7));
    neck.position.set(0, 1.65, 0.75);
    const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.32), matStd(0xf8fafc, 0.25, 0.5));
    camHead.position.set(0, 2.2, 0.78);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    eye.position.set(0, 2.2, 0.96);
    mast.add(neck, camHead, eye);
    reg(mast, 'mast-cam', 'Stereo Mast & Laser Spectrometer', 'Captures terrain depth maps and reads rock elemental composition.', 'LIBS Laser');
    rover.add(mast);

    const wheelsGrp = new THREE.Group();
    const wMat = matStd(0x1e293b, 0.75, 0.35);
    [-1.08, 1.08].forEach((x) => {
      [-0.85, 0, 0.85].forEach((z) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16), wMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(x, 0.34, z);
        wheelsGrp.add(w);
      });
    });
    reg(wheelsGrp, 'rocker-wheels', '6-Wheel Rocker-Bogie Chassis', 'Maintains ground traction over jagged planetary craters.', '30° Slope Climb');
    rover.add(wheelsGrp);

    updater = (_dt, elapsed, params) => {
      camHead.rotation.y = Math.sin(elapsed * 1.2) * 0.5;
      rover.rotation.y = elapsed * (0.2 + params.intensity * 0.4);
    };
  } else {
    // 'microscope'
    cameraPos = [4.2, 3.0, 4.8];
    targetPos = [0, 1.6, 0];

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 2.1), matStd(0x1e293b, 0.45, 0.6));
    base.position.y = 0.12;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.4, 16), matStd(0xe2e8f0, 0.3, 0.75));
    arm.position.set(0, 1.3, -0.7);
    const stage = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), matStd(0x334155, 0.4, 0.7));
    stage.position.set(0, 1.25, 0.1);
    root.add(base, arm, stage);

    const objTurret = new THREE.Group();
    objTurret.position.set(0, 1.9, 0.22);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 18), matStd(0xf8fafc, 0.25, 0.8));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.45, 14), matStd(0x38bdf8, 0.15, 0.85));
    lens.position.y = -0.52;
    objTurret.add(barrel, lens);
    reg(objTurret, 'objectives', 'Revolving Objective Lens Turret', 'High-NA convex glass lenses magnifying specimen onto ocular plane.', '10× / 40× / 100×');
    root.add(objTurret);

    const eyepiece = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.65, 16), matStd(0x0f172a, 0.3, 0.8));
    eyepiece.position.set(0, 2.75, 0.05);
    eyepiece.rotation.x = -0.35;
    reg(eyepiece, 'eyepiece', 'Ocular Eyepiece Lens', 'Multiplies objective image by 10× for crisp cellular inspection.', 'Up to 1000× Total');
    root.add(eyepiece);

    updater = (_dt, elapsed, params) => {
      objTurret.position.y = 1.9 + Math.sin(elapsed * 1.5) * 0.08 + params.explode * 0.35;
      root.rotation.y = elapsed * (0.2 + params.intensity * 0.3);
    };
  }

  return {
    group: root,
    clickables,
    cameraPos,
    targetPos,
    update: updater,
  };
}
