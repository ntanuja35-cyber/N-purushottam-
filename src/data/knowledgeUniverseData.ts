export type ThreeModelId =
  | 'volcano'
  | 'solar-system'
  | 'black-hole'
  | 'space-station'
  | 'human-body'
  | 'human-heart'
  | 'human-brain'
  | 'atom-bohr'
  | 'molecule-h2o'
  | 'crystal-lattice'
  | 'reaction-beaker'
  | 'physics-pendulum'
  | 'physics-newton-cradle'
  | 'physics-prism'
  | 'physics-motor'
  | 'physics-wave'
  | 'plant-cell'
  | 'animal-cell'
  | 'dna-helix'
  | 'bacteriophage'
  | 'earth-layers'
  | 'earthquake-fault'
  | 'egypt-pyramid'
  | 'indian-temple'
  | 'dinosaur-trex'
  | 'math-solids'
  | 'math-coords'
  | 'v4-engine'
  | 'wind-turbine'
  | 'jet-aircraft'
  | 'robot-rover'
  | 'microscope';

export type ExhibitCategory =
  | 'all'
  | 'volcano-earth'
  | 'space'
  | 'human-body'
  | 'chemistry'
  | 'physics'
  | 'biology'
  | 'history-dino'
  | 'math'
  | 'engineering';

export interface ThreeModelPartSpec {
  id: string;
  name: string;
  role: string;
  formulaOrMetric: string;
}

export interface ThreeExhibitSpec {
  id: ThreeModelId;
  title: string;
  category: Exclude<ExhibitCategory, 'all'>;
  categoryLabel: string;
  summary: string;
  curriculumTag: string;
  keyFormula: string;
  defaultParams?: {
    intensity?: number;
    cutaway?: boolean;
    speed?: number;
  };
  parts: ThreeModelPartSpec[];
}

export const THREE_EXHIBITS: ThreeExhibitSpec[] = [
  {
    id: 'volcano',
    title: '3D Stratovolcano & Magma Cross-Section Lab',
    category: 'volcano-earth',
    categoryLabel: 'Volcano & Earth Lab',
    summary: 'Inspect a layered cutaway composite volcano with glowing magma chamber, conduit vent, animated lava rivers, and pyroclastic ash plumes.',
    curriculumTag: 'Class 7–10 Geography · Plate Tectonics',
    keyFormula: 'P = ρ · g · h  (Magmatic Overpressure & Buoyancy)',
    defaultParams: { intensity: 0.75, cutaway: true, speed: 1 },
    parts: [
      { id: 'magma-chamber', name: 'Magma Chamber', role: 'Subterranean molten silicate reservoir (700–1300 °C) storing pressurized magma and dissolved volcanic gases.', formulaOrMetric: 'Temp: 800–1200 °C' },
      { id: 'main-vent', name: 'Main Conduit Vent', role: 'Vertical cylindrical fracture funneling rising molten rock upward toward the summit crater.', formulaOrMetric: 'Ascent Rate: 0.5–15 m/s' },
      { id: 'crater-lava', name: 'Summit Crater & Lava Flow', role: 'Basaltic/andesitic magma emerging as glowing lava rivers once gases escape.', formulaOrMetric: 'Viscosity: 10²–10⁶ Pa·s' },
      { id: 'ash-plume', name: 'Pyroclastic Ash & Smoke Plume', role: 'Buoyant column of pulverized rock, tephra, steam, and SO₂ gases rising into the troposphere.', formulaOrMetric: 'Plume Height: up to 35 km' },
      { id: 'crust-strata', name: 'Lithospheric Strata & Cone', role: 'Alternating hardened tephra and cooled basaltic lava layers forming the composite cone.', formulaOrMetric: 'Density: ~2.7–3.0 g/cm³' },
    ],
  },
  {
    id: 'solar-system',
    title: 'Interactive 3D Solar System & Asteroid Belt',
    category: 'space',
    categoryLabel: 'Space Exploration',
    summary: 'Real-time orbiting 3D Sun, 8 planets, Earth Moon, tilted Saturn icy rings, and an instanced main Asteroid Belt.',
    curriculumTag: 'Class 6–12 Physics & Astronomy · Kepler Laws',
    keyFormula: 'T² = (4π² / GM) · a³  (Kepler Third Law)',
    parts: [
      { id: 'sun', name: 'Sun (G-Type Star)', role: 'Fuses 600M tons of hydrogen into helium every second, holding 99.86% of Solar System mass.', formulaOrMetric: 'Core Temp: 1.5 × 10⁷ K' },
      { id: 'earth', name: 'Earth & Moon', role: 'Habitable terrestrial world protected by magnetosphere with tidally locked Moon stabilizing axial tilt.', formulaOrMetric: '1 AU = 1.496 × 10¹¹ m' },
      { id: 'jupiter', name: 'Jupiter', role: 'Massive gas giant whose gravity shields inner planets and drives orbital resonances.', formulaOrMetric: 'Mass: 317.8 M⊕' },
      { id: 'saturn', name: 'Saturn & Ice Rings', role: 'Ringed gas giant encircled by billions of water-ice particles inside its Roche limit.', formulaOrMetric: 'Ring Span: 282,000 km' },
      { id: 'asteroid-belt', name: 'Main Asteroid Belt', role: 'Instanced rocky remnants between Mars and Jupiter prevented from accreting by Jovian tides.', formulaOrMetric: '2.2 – 3.2 AU' },
    ],
  },
  {
    id: 'black-hole',
    title: 'Relativistic Black Hole & Accretion Disk',
    category: 'space',
    categoryLabel: 'Space Exploration',
    summary: 'Explore an event horizon surrounded by superheated spiraling plasma, photon ring glow, and polar relativistic jets.',
    curriculumTag: 'Astrophysics · General Relativity',
    keyFormula: 'Rₛ = 2GM / c²  (Schwarzschild Radius)',
    parts: [
      { id: 'event-horizon', name: 'Event Horizon', role: 'Boundary where escape velocity exceeds the speed of light c = 3 × 10⁸ m/s.', formulaOrMetric: 'v_esc = c' },
      { id: 'accretion-disk', name: 'Superheated Accretion Disk', role: 'Infalling gas compressed by tidal shear into X-ray emitting plasma spiraling inward.', formulaOrMetric: 'Temp: 10⁶ – 10⁹ K' },
      { id: 'relativistic-jets', name: 'Polar Relativistic Jets', role: 'Twisted magnetic fields launch collimated particle beams near light speed from the poles.', formulaOrMetric: 'v ≈ 0.99c' },
    ],
  },
  {
    id: 'space-station',
    title: 'Orbital Research Space Station & Solar Arrays',
    category: 'space',
    categoryLabel: 'Space Exploration',
    summary: 'Inspect pressurized habitable modules, docking ports, cupola observatory, and sun-tracking photovoltaic wings.',
    curriculumTag: 'ISRO Bharatiya Antariksh & ISS Engineering',
    keyFormula: 'v_orb = √(GM / r) ≈ 7.66 km/s  (LEO Velocity)',
    parts: [
      { id: 'core-module', name: 'Pressurized Habitat Truss', role: 'Microgravity living and science laboratory module maintained at 101.3 kPa cabin pressure.', formulaOrMetric: 'Altitude: ~408 km' },
      { id: 'solar-wings', name: 'Dual Photovoltaic Wings', role: 'Generates 120 kW electrical power by converting sunlight in orbit without atmospheric loss.', formulaOrMetric: 'Output: 120 kW' },
      { id: 'docking-node', name: 'Crew Docking Adapter', role: 'Hermetic rendezvous port for crew capsules like Gaganyaan and supply craft.', formulaOrMetric: '15.5 Orbits / Day' },
    ],
  },
  {
    id: 'human-body',
    title: '3D Human Anatomy & Organ Systems',
    category: 'human-body',
    categoryLabel: 'Human Anatomy',
    summary: 'Interactive full-torso 3D anatomy showing Brain, expanding Lungs, beating Heart, Ribcage, Stomach/Liver, and animated blood flow.',
    curriculumTag: 'NCERT Class 7–11 Biology · NEET',
    keyFormula: 'CO = HR × SV  (Cardiac Output ≈ 5 L/min)',
    parts: [
      { id: 'brain', name: 'Cerebrum & Neural Core', role: 'Controls cognition, sensory perception, memory, and motor coordination via 86B neurons.', formulaOrMetric: 'Power: ~20 W' },
      { id: 'heart', name: 'Four-Chambered Heart', role: 'Muscular double pump driving oxygenated blood systemically and deoxygenated blood to lungs.', formulaOrMetric: '72 bpm · 120/80 mmHg' },
      { id: 'lungs', name: 'Pulmonary Lungs', role: 'Alveolar gas-exchange sacs absorbing O₂ and expelling CO₂ across thin capillary membranes.', formulaOrMetric: 'Surface Area: ~70 m²' },
      { id: 'skeleton', name: 'Thoracic Ribcage & Spine', role: 'Calcium-phosphate skeletal framework protecting vital thoracic organs and enabling posture.', formulaOrMetric: '206 Adult Bones' },
      { id: 'digestive', name: 'Digestive Tract & Liver', role: 'Enzymatic breakdown and nutrient absorption powering cellular metabolism.', formulaOrMetric: 'pH 1.5–2.0 (Stomach)' },
    ],
  },
  {
    id: 'human-heart',
    title: 'Beating 3D Human Heart & Circulation Flow',
    category: 'human-body',
    categoryLabel: 'Human Anatomy',
    summary: 'Zoom into the chambers, aorta arch, pulmonary trunk, and watch animated red and blue blood corpuscles circulate continuously.',
    curriculumTag: 'Class 10–12 Biology · Double Circulation',
    keyFormula: 'ΔP = Q × R  (Poiseuille Hemodynamics)',
    parts: [
      { id: 'left-ventricle', name: 'Left Ventricle & Myocardium', role: 'Thick-walled muscular chamber pumping oxygenated blood into the aorta under high pressure.', formulaOrMetric: 'Systolic: ~120 mmHg' },
      { id: 'aorta-arch', name: 'Aortic Arch', role: 'Largest elastic artery distributing oxygenated blood to cranial and systemic branches.', formulaOrMetric: 'Diameter: ~2.5 cm' },
      { id: 'pulmonary-trunk', name: 'Pulmonary Artery', role: 'Carries deoxygenated venous blood from right ventricle to alveolar capillaries.', formulaOrMetric: 'Pressure: ~25/10 mmHg' },
    ],
  },
  {
    id: 'human-brain',
    title: '3D Human Brain Hemispheres & Cerebellum',
    category: 'human-body',
    categoryLabel: 'Human Anatomy',
    summary: 'Inspect folded cortical hemispheres, brainstem relay, cerebellum balance center, and firing neural synapse pulses.',
    curriculumTag: 'Class 10–12 Neural Control & Coordination',
    keyFormula: 'V_m = (RT/F) ln([K⁺]_out / [K⁺]_in)  (Nernst)',
    parts: [
      { id: 'cerebral-cortex', name: 'Left & Right Cerebral Hemispheres', role: 'Convoluted gyri housing language, analytical math, spatial reasoning, and executive thought.', formulaOrMetric: '86 Billion Neurons' },
      { id: 'cerebellum', name: 'Cerebellum', role: 'Coordinates posture, fine motor precision, and muscular equilibrium.', formulaOrMetric: '~50% of Brain Neurons' },
      { id: 'brainstem', name: 'Medulla & Brainstem', role: 'Autonomic control center regulating heart rate, respiration, and reflexes.', formulaOrMetric: '12 Cranial Nerves' },
    ],
  },
  {
    id: 'atom-bohr',
    title: '3D Quantum Bohr Atom & Electron Shells',
    category: 'chemistry',
    categoryLabel: 'Chemistry Lab',
    summary: 'Explore protons, neutrons, and animated 3D K-L-M valence electrons orbiting in quantized energy shells.',
    curriculumTag: 'Class 9–12 Chemistry · Atomic Structure',
    keyFormula: 'E_n = −13.6 · Z² / n² eV  (Bohr Energy)',
    parts: [
      { id: 'nucleus', name: 'Atomic Nucleus (p⁺ + n⁰)', role: 'Dense central core bound by the strong nuclear force containing positive protons and neutral neutrons.', formulaOrMetric: 'Radius: ~10⁻¹⁵ m' },
      { id: 'inner-shell', name: 'Core K/L Electron Shells', role: 'Lower-energy orbitals stabilized near the nucleus obeying 2n² maximum occupancy.', formulaOrMetric: 'Max: 2n² e⁻' },
      { id: 'valence-shell', name: 'Outer Valence Orbitals', role: 'Outermost electrons governing chemical bonding, electronegativity, and periodic group behavior.', formulaOrMetric: 'Octet Stability' },
    ],
  },
  {
    id: 'molecule-h2o',
    title: '3D Covalent Molecules (H₂O Polarity & CH₄)',
    category: 'chemistry',
    categoryLabel: 'Chemistry Lab',
    summary: 'Inspect 3D tetrahedral VSEPR geometry, covalent bond orbitals, and hydrogen-bonded dipolar charge distribution.',
    curriculumTag: 'Class 10–12 Chemical Bonding · VSEPR',
    keyFormula: '∠H-O-H = 104.5°  (sp³ Hybridization)',
    parts: [
      { id: 'oxygen-atom', name: 'Central Oxygen (δ⁻)', role: 'High electronegativity (3.44) pulls shared electron pairs closer, creating a partial negative pole.', formulaOrMetric: 'EN = 3.44' },
      { id: 'covalent-bond', name: 'Sigma (σ) Covalent Bonds', role: 'Shared electron pairs overlapping sp³ hybrid orbitals with hydrogen 1s orbitals.', formulaOrMetric: '464 kJ/mol' },
      { id: 'hydrogen-atoms', name: 'Hydrogen Nuclei (δ⁺)', role: 'Two protons angled at 104.5° producing water’s dipole moment and high boiling point.', formulaOrMetric: 'μ = 1.85 Debye' },
    ],
  },
  {
    id: 'crystal-lattice',
    title: '3D Ionic Crystal Lattice (NaCl FCC Matrix)',
    category: 'chemistry',
    categoryLabel: 'Chemistry Lab',
    summary: 'Explore alternating Na⁺ cations and Cl⁻ anions locked into a rigid face-centered cubic ionic crystal structure.',
    curriculumTag: 'Class 12 Solid State Chemistry',
    keyFormula: 'U ∝ −(z⁺z⁻) / r₀  (Born–Landé Lattice Energy)',
    parts: [
      { id: 'cation', name: 'Sodium Cation (Na⁺)', role: 'Smaller positively charged ion surrounded octahedrally by six chloride anions.', formulaOrMetric: 'Coord. No = 6' },
      { id: 'anion', name: 'Chloride Anion (Cl⁻)', role: 'Larger halide ion forming face-centered cubic lattice nodes stabilized by electrostatic attraction.', formulaOrMetric: 'Melting Pt: 801 °C' },
    ],
  },
  {
    id: 'reaction-beaker',
    title: 'Virtual Chemistry Reaction & Effervescence Bench',
    category: 'chemistry',
    categoryLabel: 'Chemistry Lab',
    summary: 'Observe exothermic acid-base neutralization and CO₂ gas bubble evolution inside calibrated laboratory glassware.',
    curriculumTag: 'Class 8–12 Chemical Reactions & pH',
    keyFormula: 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑',
    parts: [
      { id: 'reaction-flask', name: 'Borosilicate Reaction Vessel', role: 'Heat-resistant glassware holding aqueous reactants during exothermic neutralization.', formulaOrMetric: 'ΔH < 0 (Exothermic)' },
      { id: 'gas-bubbles', name: 'Effervescent Gas Evolution', role: 'CO₂ bubbles nucleate and rise through the fluid meniscus as acid reacts with carbonate.', formulaOrMetric: 'STP: 22.4 L/mol' },
    ],
  },
  {
    id: 'physics-pendulum',
    title: '3D Simple & Compound Pendulum Rig',
    category: 'physics',
    categoryLabel: 'Physics Lab',
    summary: 'Test simple harmonic oscillation in 3D, adjusting gravity/length and visualizing restoring force & potential-kinetic energy exchange.',
    curriculumTag: 'Class 11–12 Physics · SHM & Gravitation',
    keyFormula: 'T = 2π √(L / g)',
    parts: [
      { id: 'pivot-arm', name: 'Low-Friction Pivot & Rod', role: 'Suspends the bob from a rigid metallic A-frame so angular displacement stays nearly undamped.', formulaOrMetric: 'ω = √(g/L)' },
      { id: 'brass-bob', name: 'High-Density Brass Bob', role: 'Continuously converts gravitational potential energy mgh into kinetic energy ½mv² at the bottom.', formulaOrMetric: 'E_tot = mgh_max' },
    ],
  },
  {
    id: 'physics-newton-cradle',
    title: '3D Newton’s Cradle (Conservation of Momentum)',
    category: 'physics',
    categoryLabel: 'Physics Lab',
    summary: 'Real-time animated elastic collisions demonstrating conservation of linear momentum and kinetic energy across five steel spheres.',
    curriculumTag: 'Class 9–11 Laws of Motion & Collisions',
    keyFormula: 'p_initial = p_final  (m₁v₁ + m₂v₂ = const)',
    parts: [
      { id: 'chrome-spheres', name: 'Hardened Steel Spheres', role: 'Nearly perfectly elastic spheres (e ≈ 0.99) transmitting compression shockwaves instantaneously.', formulaOrMetric: 'e ≈ 0.99' },
      { id: 'support-frame', name: 'Bifilar Steel Frame', role: 'Twin suspension wires restrict motion strictly to a single vertical plane.', formulaOrMetric: 'ΔKE ≈ 0' },
    ],
  },
  {
    id: 'physics-prism',
    title: '3D Optical Glass Prism & Rainbow Dispersion',
    category: 'physics',
    categoryLabel: 'Physics Optics',
    summary: 'Inspect white light refracting through an optical crown-glass prism into the visible VIBGYOR spectrum.',
    curriculumTag: 'Class 10–12 Ray Optics · Snell Law',
    keyFormula: 'n₁ sin θ₁ = n₂ sin θ₂  (Cauchy Dispersion)',
    parts: [
      { id: 'glass-prism', name: 'Optical Crown-Glass Prism', role: 'Triangular dispersive medium where refractive index n(λ) varies inversely with wavelength.', formulaOrMetric: 'n ≈ 1.51–1.54' },
      { id: 'spectrum-rays', name: 'Dispersed VIBGYOR Spectrum', role: 'Violet (400 nm) bends most strongly while Red (700 nm) experiences minimum deviation.', formulaOrMetric: 'δ_min = 2i − A' },
    ],
  },
  {
    id: 'physics-motor',
    title: '3D Electromagnetic DC Motor & Magnetic Flux',
    category: 'physics',
    categoryLabel: 'Electricity & Magnetism',
    summary: 'Watch a spinning copper armature coil inside North-South magnetic poles with commutator and visible flux rings.',
    curriculumTag: 'Class 10–12 Electromagnetism · Fleming Left Hand Rule',
    keyFormula: 'τ = N · B · I · A · sin θ  (Motor Torque)',
    parts: [
      { id: 'armature-coil', name: 'Rotating Copper Armature', role: 'Current-carrying loop experiencing opposite Lorentz forces on each side, creating continuous torque.', formulaOrMetric: 'F = B · I · L' },
      { id: 'stator-magnets', name: 'North & South Stator Poles', role: 'Permanent magnets generating uniform radial magnetic flux B across the air gap.', formulaOrMetric: 'Φ = B · A' },
    ],
  },
  {
    id: 'physics-wave',
    title: '3D Standing & Transverse Wave Surface',
    category: 'physics',
    categoryLabel: 'Waves & Sound',
    summary: 'Interactive 3D rippling harmonic wave grid showing crests, troughs, nodes, antinodes, and phase velocity.',
    curriculumTag: 'Class 11–12 Waves & Acoustics',
    keyFormula: 'v = f · λ  &  y(x,t) = A sin(kx − ωt)',
    parts: [
      { id: 'wave-mesh', name: 'Harmonic Wave Field', role: 'Dynamic displacement lattice illustrating superposition and constructive interference.', formulaOrMetric: 'k = 2π / λ' },
    ],
  },
  {
    id: 'plant-cell',
    title: '3D Eukaryotic Plant Cell Organelles',
    category: 'biology',
    categoryLabel: 'Biology World',
    summary: 'Click and inspect Cellulose Cell Wall, Nucleus, Mitochondria, Chloroplasts, Large Central Vacuole, and Golgi stacks.',
    curriculumTag: 'Class 8–11 Biology · Cell Structure',
    keyFormula: '6CO₂ + 6H₂O + hν → C₆H₁₂O₆ + 6O₂',
    parts: [
      { id: 'cell-wall', name: 'Cellulose Cell Wall', role: 'Rigid outer polysaccharide barrier preventing osmotic bursting under turgor pressure.', formulaOrMetric: 'Thickness: 0.1–10 μm' },
      { id: 'nucleus', name: 'Nucleus & Nucleolus', role: 'Double-membraned command center storing chromatin DNA and assembling ribosomal subunits.', formulaOrMetric: 'Diameter: ~6–10 μm' },
      { id: 'chloroplast', name: 'Chloroplasts (Thylakoids)', role: 'Photosynthetic plastids using chlorophyll a/b to fix CO₂ into glucose.', formulaOrMetric: 'Calvin Cycle' },
      { id: 'mitochondria', name: 'Mitochondria', role: 'Cristae-folded powerhouse synthesizing 36–38 ATP molecules per glucose.', formulaOrMetric: 'ATP Synthase' },
      { id: 'vacuole', name: 'Central Tonoplast Vacuole', role: 'Stores water, ions, and anthocyanin pigments while maintaining leaf rigidity.', formulaOrMetric: 'Up to 80% Volume' },
    ],
  },
  {
    id: 'animal-cell',
    title: '3D Eukaryotic Animal Cell Explorer',
    category: 'biology',
    categoryLabel: 'Biology World',
    summary: 'Examine flexible phospholipid bilayer, Nucleus, Endoplasmic Reticulum, Lysosomes, Centrosome, and Mitochondria.',
    curriculumTag: 'Class 8–11 Biology · NEET',
    keyFormula: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ~38 ATP',
    parts: [
      { id: 'plasma-membrane', name: 'Fluid Mosaic Plasma Membrane', role: 'Semi-permeable phospholipid bilayer controlling selective ion transport and endocytosis.', formulaOrMetric: 'Thickness: ~7.5 nm' },
      { id: 'nucleus', name: 'Nucleus', role: 'Houses linear chromosomes and regulates mRNA transcription.', formulaOrMetric: '46 Human Chromosomes' },
      { id: 'mitochondria', name: 'Mitochondria Matrix', role: 'Oxidative phosphorylation organelle converting pyruvate into cellular ATP.', formulaOrMetric: 'Double Membrane' },
    ],
  },
  {
    id: 'dna-helix',
    title: '3D DNA Double Helix & Base Pairing',
    category: 'biology',
    categoryLabel: 'Genetics & Molecular Bio',
    summary: 'Inspect the anti-parallel sugar-phosphate backbones and color-coded Adenine–Thymine & Guanine–Cytosine hydrogen rungs.',
    curriculumTag: 'Class 12 Molecular Basis of Inheritance',
    keyFormula: 'Chargaff Rule: [A] = [T], [G] = [C] · Pitch = 3.4 nm',
    parts: [
      { id: 'backbone', name: 'Sugar-Phosphate Backbones', role: 'Deoxyribose + phosphodiester strands running antiparallel (5′→3′ and 3′→5′).', formulaOrMetric: '10 bp / Turn' },
      { id: 'at-pair', name: 'A=T & G≡C Hydrogen Base Pairs', role: 'Complementary nitrogenous bases linked by 2 or 3 hydrogen bonds encoding genetic codons.', formulaOrMetric: 'Diameter: 2.0 nm' },
    ],
  },
  {
    id: 'bacteriophage',
    title: '3D T4 Bacteriophage & Microbiology Explorer',
    category: 'biology',
    categoryLabel: 'Microbiology',
    summary: 'Zoom around an icosahedral viral capsid, contractile helical sheath, baseplate, and landing tail fibers.',
    curriculumTag: 'Class 11–12 Microbiology & Biotechnology',
    keyFormula: 'Capsid Symmetry: Icosahedral + Helical Tail (~200 nm)',
    parts: [
      { id: 'capsid-head', name: 'Icosahedral Protein Capsid', role: 'Geometric protein shell encapsulating tightly coiled double-stranded viral DNA.', formulaOrMetric: 'Size: ~90 nm' },
      { id: 'tail-sheath', name: 'Contractile Helical Sheath', role: 'Acts like a molecular syringe injecting genome across bacterial peptidoglycan.', formulaOrMetric: '144 Protein Subunits' },
      { id: 'tail-fibers', name: 'Receptor Tail Fibers', role: 'Chemically sense specific host bacterial outer-membrane receptors before attachment.', formulaOrMetric: '6 Articulated Legs' },
    ],
  },
  {
    id: 'earth-layers',
    title: '3D Earth Globe & Internal Cutaway Layers',
    category: 'volcano-earth',
    categoryLabel: 'Geography & Earth',
    summary: 'Explore procedurally textured continents & oceans alongside a wedge cutaway exposing Inner Core, Outer Core, Mantle, and Crust.',
    curriculumTag: 'Class 7–11 Geography · Geomagnetism',
    keyFormula: 'R⊕ = 6,371 km  ·  g = GM / R⊕² = 9.81 m/s²',
    parts: [
      { id: 'inner-core', name: 'Solid Iron-Nickel Inner Core', role: 'Ultra-dense crystalline iron alloy (~5,400 °C) kept solid by 360 GPa pressure.', formulaOrMetric: 'Radius: 1,220 km' },
      { id: 'outer-core', name: 'Liquid Metallic Outer Core', role: 'Convecting molten iron currents driving Earth’s protective geodynamo magnetic field.', formulaOrMetric: 'Thickness: 2,260 km' },
      { id: 'mantle', name: 'Silicate Convection Mantle', role: 'Ductile magnesium-iron silicates driving slow plate tectonics & mid-ocean spreading.', formulaOrMetric: 'Depth: ~2,900 km' },
      { id: 'crust', name: 'Continental & Oceanic Crust', role: 'Thin rocky outer shell supporting biospheres, mountain ranges, and ocean basins.', formulaOrMetric: '5 – 70 km Thick' },
    ],
  },
  {
    id: 'earthquake-fault',
    title: '3D Seismic Fault & Earthquake Wave Ripples',
    category: 'volcano-earth',
    categoryLabel: 'Geography & Earth',
    summary: 'Simulate tectonic strike-slip stress release with animated P-wave & S-wave concentric seismic ripples from the hypocenter.',
    curriculumTag: 'Geography & Disaster Preparedness',
    keyFormula: 'M_w = (2/3) log₁₀(M₀) − 10.7  (Moment Magnitude)',
    parts: [
      { id: 'hypocenter', name: 'Subsurface Hypocenter Focus', role: 'Locked fault rupture point where elastic strain energy releases suddenly as seismic waves.', formulaOrMetric: 'v_p ≈ 6–8 km/s' },
      { id: 'seismic-ripples', name: 'Surface Rayleigh/Love Waves', role: 'Radiating surface rings tracked by seismographs to triangulate the epicenter.', formulaOrMetric: 'Logarithmic Energy ×31.6' },
    ],
  },
  {
    id: 'egypt-pyramid',
    title: '3D Great Pyramid of Giza & Chamber Cutaway',
    category: 'history-dino',
    categoryLabel: 'History Museum',
    summary: 'Inspect stepped limestone courses, golden capstone, Sphinx guardian monolith, and internal King/Queen chambers.',
    curriculumTag: 'World History · Ancient River Civilizations',
    keyFormula: 'V = (1/3) · b² · h ≈ 2.58 Million m³ (2560 BCE)',
    parts: [
      { id: 'limestone-casing', name: 'Stepped Limestone Masonry', role: '2.3 million precision-quarried blocks aligned within 0.05° of true cardinal North.', formulaOrMetric: 'Height: 146.6 m orig.' },
      { id: 'inner-chamber', name: 'Granite King Chamber & Gallery', role: 'Internal vaulted burial chamber protected by stress-relieving granite beams.', formulaOrMetric: '4,500+ Years Old' },
    ],
  },
  {
    id: 'indian-temple',
    title: '3D Ancient Indian Temple Architecture & Vimana',
    category: 'history-dino',
    categoryLabel: 'History Museum',
    summary: 'Explore stepped Nagara/Dravida shikhara tower, carved mandapa colonnade, kalasha finial, and astronomical alignment.',
    curriculumTag: 'Indian Heritage & Architecture',
    keyFormula: 'Vastu Mandala Ratio 1 : √2 Harmonic Proportions',
    parts: [
      { id: 'shikhara-tower', name: 'Stepped Vimana / Shikhara', role: 'Corbelled stone spire symbolizing Mount Meru ascending from the sanctum sanctorum.', formulaOrMetric: 'Fractal Self-Similarity' },
      { id: 'mandapa-pillars', name: 'Pillared Mandapa Hall', role: 'Load-bearing granite pillars sculpted for acoustic resonance and community gathering.', formulaOrMetric: 'Dry-Stone Interlock' },
    ],
  },
  {
    id: 'dinosaur-trex',
    title: '3D Prehistoric T-Rex & Fossil Excavation Site',
    category: 'history-dino',
    categoryLabel: 'Dinosaur World',
    summary: 'Interactive articulated Cretaceous Tyrannosaurus rex alongside buried ammonite & rib fossils in stratified bedrock.',
    curriculumTag: 'Evolution, Paleontology & Mesozoic Era',
    keyFormula: 'Bite Force: ~35,000 – 57,000 N (Late Cretaceous)',
    parts: [
      { id: 'trex-skull', name: 'Fenestrated Theropod Skull', role: 'Massive weight-reduced skull with serrated banana-sized teeth and binocular depth vision.', formulaOrMetric: '68–66 Million Years Ago' },
      { id: 'fossil-bed', name: 'Stratified Fossil Excavation', role: 'Sedimentary layers preserving mineralized bones and K-Pg asteroid iridium boundary.', formulaOrMetric: 'Radiometric U-Pb Dating' },
    ],
  },
  {
    id: 'math-solids',
    title: '3D Interactive Geometric Solids Gallery',
    category: 'math',
    categoryLabel: 'Mathematics Lab',
    summary: 'Inspect Cube, Sphere, Cone, Cylinder, Square Pyramid, and Torus spinning in unison with clickable mensuration formulas.',
    curriculumTag: 'Class 6–10 Mensuration & Geometry',
    keyFormula: 'V_sphere = (4/3)πr³  ·  V_cone = (1/3)πr²h',
    parts: [
      { id: 'sphere-solid', name: 'Sphere (Minimal Surface)', role: 'Encloses maximum volume for a given surface area 4πr².', formulaOrMetric: 'SA = 4πr²' },
      { id: 'cone-pyramid', name: 'Cone & Square Pyramid', role: 'Tapered solids whose volume equals exactly one-third of the enclosing cylinder or prism.', formulaOrMetric: 'V = ⅓ B·h' },
      { id: 'torus-knot', name: 'Toroidal Manifold', role: 'Surface of revolution generated by revolving a circle in 3D space (V = 2π²Rr²).', formulaOrMetric: 'Euler χ = 0' },
    ],
  },
  {
    id: 'math-coords',
    title: '3D XYZ Coordinate Space & Trigonometric Wave',
    category: 'math',
    categoryLabel: 'Mathematics Lab',
    summary: 'Explore a color-coded Cartesian XYZ coordinate grid with a live 3D helical sine-cosine parametric curve.',
    curriculumTag: 'Class 11–12 3D Vector Geometry & Calculus',
    keyFormula: 'r(t) = (R cos t, A sin 2t, R sin t)  ·  sin²θ + cos²θ = 1',
    parts: [
      { id: 'xyz-axes', name: 'Orthogonal X-Y-Z Axes', role: 'Mutually perpendicular basis vectors (î, ĵ, k̂) spanning 3-dimensional Euclidean space.', formulaOrMetric: '|r| = √(x²+y²+z²)' },
      { id: 'trig-curve', name: 'Parametric Harmonic Curve', role: 'Visualizes circular cosine/sine projection coupled with frequency-doubled elevation.', formulaOrMetric: 'Period = 2π' },
    ],
  },
  {
    id: 'v4-engine',
    title: '3D Inline-4 Piston Crankshaft Engine',
    category: 'engineering',
    categoryLabel: 'Engineering & Machines',
    summary: 'Watch four synchronized pistons, connecting rods, and crankshaft fire in a 1-3-4-2 four-stroke cycle.',
    curriculumTag: 'Thermodynamics · Otto Cycle',
    keyFormula: 'η = 1 − 1 / r^(γ−1)  (Thermal Efficiency)',
    parts: [
      { id: 'pistons', name: 'Reciprocating Aluminum Pistons', role: 'Convert expanding combustion gas pressure into linear mechanical force.', formulaOrMetric: 'Compression 10:1' },
      { id: 'crankshaft', name: 'Balanced Forged Crankshaft', role: 'Transforms reciprocating piston strokes into smooth rotational torque.', formulaOrMetric: '4-Stroke Cycle' },
    ],
  },
  {
    id: 'wind-turbine',
    title: '3D Clean Energy Wind Turbine & Solar Array',
    category: 'engineering',
    categoryLabel: 'Clean Energy',
    summary: 'Aerodynamic three-blade rotor driving a nacelle generator next to a tilted monocrystalline photovoltaic solar array.',
    curriculumTag: 'Physics & Renewable Energy',
    keyFormula: 'P = ½ · ρ · A · v³ · C_p  (Betz Limit ≤ 59.3%)',
    parts: [
      { id: 'rotor-blades', name: 'Airfoil Rotor Blades', role: 'Pressure differential creates aerodynamic lift spinning the main rotor shaft.', formulaOrMetric: 'Betz Max: 59.3%' },
      { id: 'solar-array', name: 'Silicon Solar Panel Array', role: 'Photons knock electrons across p-n junctions generating clean DC electricity.', formulaOrMetric: 'Efficiency: ~22%' },
    ],
  },
  {
    id: 'jet-aircraft',
    title: '3D Supersonic Aerodynamic Jet & Turbine',
    category: 'engineering',
    categoryLabel: 'Aerospace',
    summary: 'Inspect swept delta wings, pressurized fuselage, vertical stabilizer, and glowing twin turbofan afterburners.',
    curriculumTag: 'Fluid Mechanics · Bernoulli Principle',
    keyFormula: 'P + ½ρv² + ρgh = const  (Bernoulli Lift)',
    parts: [
      { id: 'swept-wings', name: 'Swept Airfoil Wings', role: 'Faster upper airflow lowers static pressure above the wing, generating aerodynamic lift.', formulaOrMetric: 'L/D Ratio ≈ 15' },
      { id: 'turbofans', name: 'Twin Jet Propulsion Nozzles', role: 'Accelerates intake air rearward by Newton Third Law to produce forward thrust.', formulaOrMetric: 'F = ṁ(v_e − v₀)' },
    ],
  },
  {
    id: 'robot-rover',
    title: '3D Autonomous Planetary Rover & Robotic Arm',
    category: 'engineering',
    categoryLabel: 'Robotics & AI',
    summary: 'Six-wheel rocker-bogie chassis with stereo mast cameras, articulated sample arm, and RTG power fin.',
    curriculumTag: 'Robotics, Mechatronics & Space Tech',
    keyFormula: 'τ = r × F  &  Kinematics Forward Matrix',
    parts: [
      { id: 'mast-cam', name: 'Stereo Mast & Laser Spectrometer', role: 'Captures 3D terrain depth maps and vaporizes distant rocks to read elemental spectra.', formulaOrMetric: 'LIBS Laser' },
      { id: 'rocker-wheels', name: '6-Wheel Cleated Suspension', role: 'Climbing chassis keeps all six wheels grounded across 30-degree rocky slopes.', formulaOrMetric: 'Torque Vectoring' },
    ],
  },
  {
    id: 'microscope',
    title: '3D Compound Optical Microscope',
    category: 'engineering',
    categoryLabel: 'Scientific Instruments',
    summary: 'Inspect eyepiece ocular, revolving objective turret, specimen slide stage, condenser mirror, and coarse/fine focus knobs.',
    curriculumTag: 'Class 8–12 Practical Biology & Optics',
    keyFormula: 'M_total = M_objective × M_eyepiece  (up to 1000×)',
    parts: [
      { id: 'objectives', name: 'Revolving Objective Turret', role: 'Precision convex glass lenses (10×, 40×, 100×) creating a magnified real intermediate image.', formulaOrMetric: 'NA up to 1.25' },
      { id: 'eyepiece', name: 'Ocular Eyepiece Lens', role: 'Magnifies the intermediate image a second time into a crisp virtual image for the observer.', formulaOrMetric: 'Resolving Power ~0.2 μm' },
    ],
  },
];

export interface UniversalExperiment {
  id: string;
  title: string;
  branch:
    | 'Physics · Mechanics'
    | 'Physics · Electricity & Magnetism'
    | 'Physics · Optics'
    | 'Physics · Heat & Thermodynamics'
    | 'Physics · Waves & Sound'
    | 'Biology · Cell Biology'
    | 'Biology · Human Systems'
    | 'Biology · Plant & Ecology'
    | 'Biology · Genetics & Microbes'
    | 'Chemistry · Reactions & Structure'
    | 'Earth & Volcano Lab';
  difficulty: 'School (1–10)' | 'Intermediate / NEET / JEE' | 'Degree & Advanced';
  linkedModelId: ThreeModelId;
  formula: string;
  materials: string[];
  principle: string;
  procedureSteps: string[];
  resultConclusion: string;
  sampleObservations: Array<{ param: string; measured: string; unit: string }>;
  practiceQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export const UNIVERSAL_EXPERIMENTS: UniversalExperiment[] = [
  {
    id: 'exp-pendulum',
    title: 'Simple & Compound Pendulum · Measuring Local g',
    branch: 'Physics · Mechanics',
    difficulty: 'School (1–10)',
    linkedModelId: 'physics-pendulum',
    formula: 'T = 2π √(L / g)   ⇒   g = 4π² L / T²',
    materials: ['Rigid Clamp Stand', 'Inextensible Thread', 'Brass Bob', 'Vernier Calipers', 'Digital Stopwatch'],
    principle: 'For small angular displacement (<10°), restoring torque is proportional to θ, creating simple harmonic motion independent of bob mass.',
    procedureSteps: [
      'Measure effective length L from suspension point to center of mass of brass bob.',
      'Displace bob sideways by 8° and release smoothly without spin.',
      'Time 20 full oscillations and divide by 20 to obtain period T accurately.',
      'Repeat for L = 0.8 m, 1.0 m, 1.2 m, 1.4 m and verify T² vs L linearity.',
    ],
    resultConclusion: 'Plot of L against T² forms a straight line through origin confirming Earth g ≈ 9.81 m/s².',
    sampleObservations: [
      { param: 'L = 0.80 m', measured: '1.79', unit: 's (T)' },
      { param: 'L = 1.00 m', measured: '2.01', unit: 's (T)' },
      { param: 'L = 1.40 m', measured: '2.37', unit: 's (T)' },
    ],
    practiceQuestion: {
      question: 'If the length of a simple pendulum is quadrupled (4L), what happens to its time period T?',
      options: ['Doubles (2T)', 'Halves (T/2)', 'Quadruples (4T)', 'Remains constant'],
      correctIndex: 0,
      explanation: 'Since T ∝ √L, replacing L with 4L gives √4 = 2, so the time period doubles.',
    },
  },
  {
    id: 'exp-newton-cradle',
    title: 'Conservation of Linear Momentum & Elastic Collisions',
    branch: 'Physics · Mechanics',
    difficulty: 'Intermediate / NEET / JEE',
    linkedModelId: 'physics-newton-cradle',
    formula: 'm₁u₁ + m₂u₂ = m₁v₁ + m₂v₂   &   e = (v₂ − v₁)/(u₁ − u₂)',
    materials: ['5 Identical Hardened Steel Spheres', 'Bifilar Frame', 'Motion Tracker Scale'],
    principle: 'In the absence of external horizontal impulses, total linear momentum and kinetic energy are conserved across elastic impacts.',
    procedureSteps: [
      'Pull 1 end sphere back to height h and release cleanly.',
      'Observe the single sphere on the opposite end eject to nearly identical height h.',
      'Repeat by lifting 2 spheres simultaneously and observe 2 opposite spheres rebound.',
    ],
    resultConclusion: 'Only equal-count ejection satisfies both Σp = const and Σ(½mv²) = const simultaneously.',
    sampleObservations: [
      { param: '1 Ball Drop (h=10cm)', measured: '1 Ball @ 9.8', unit: 'cm' },
      { param: '2 Ball Drop (h=10cm)', measured: '2 Balls @ 9.7', unit: 'cm' },
      { param: 'Restitution e', measured: '0.985', unit: 'ratio' },
    ],
    practiceQuestion: {
      question: 'Why does lifting 2 balls NOT eject 1 ball at twice the speed?',
      options: [
        'Kinetic energy ½mv² would double, violating energy conservation',
        'Gravity turns off during impact',
        'Air drag cancels half the mass',
        'Steel magnets hold the second ball',
      ],
      correctIndex: 0,
      explanation: 'Momentum p = (m)(2v) matches 2mv, but kinetic energy ½m(2v)² = 2mv² exceeds initial mv²!',
    },
  },
  {
    id: 'exp-dc-motor',
    title: 'Electromagnetic Induction & DC Motor Torque',
    branch: 'Physics · Electricity & Magnetism',
    difficulty: 'School (1–10)',
    linkedModelId: 'physics-motor',
    formula: 'F = B · I · L sin θ   &   τ = N · B · I · A sin θ',
    materials: ['Enamelled Copper Armature', 'N-S Permanent Magnets', 'Split-Ring Commutator', 'DC Supply'],
    principle: 'Fleming Left Hand Rule forces reverse every half-turn via split-ring commutator to maintain unidirectional torque.',
    procedureSteps: [
      'Align copper coil axis perpendicular to magnetic field lines between poles.',
      'Supply steady DC current and verify direction of force on each coil limb.',
      'Increase coil current and measure angular speed RPM rise.',
    ],
    resultConclusion: 'Torque scales linearly with magnetic field strength B, current I, and coil turns N.',
    sampleObservations: [
      { param: 'I = 1.0 A', measured: '420', unit: 'RPM' },
      { param: 'I = 2.0 A', measured: '840', unit: 'RPM' },
      { param: 'I = 3.0 A', measured: '1250', unit: 'RPM' },
    ],
    practiceQuestion: {
      question: 'Which component reverses current direction every 180° inside a DC motor?',
      options: ['Split-ring commutator', 'Step-down transformer', 'Diode rectifier', 'Rheostat'],
      correctIndex: 0,
      explanation: 'The split-ring commutator swaps brush contacts each half-rotation so torque stays in one direction.',
    },
  },
  {
    id: 'exp-prism-optics',
    title: 'Refraction & Dispersion Through an Optical Glass Prism',
    branch: 'Physics · Optics',
    difficulty: 'Intermediate / NEET / JEE',
    linkedModelId: 'physics-prism',
    formula: 'μ = sin((A + δ_m) / 2) / sin(A / 2)',
    materials: ['Equilateral Crown-Glass Prism (A=60°)', 'White Light Collimator', 'Spectrometer Goniometer'],
    principle: 'Glass refractive index increases slightly for shorter wavelengths (Violet > Red), splitting polychromatic white light into VIBGYOR.',
    procedureSteps: [
      'Direct a narrow collimated white beam onto the polished prism face.',
      'Rotate prism slowly until the emergent spectrum reaches minimum deviation δ_m.',
      'Measure deviation angles for Red (656 nm) vs Violet (405 nm).',
    ],
    resultConclusion: 'Violet exhibits greater deviation and higher refractive index than Red.',
    sampleObservations: [
      { param: 'Red (656 nm)', measured: '37.8', unit: 'deg δ' },
      { param: 'Yellow (589 nm)', measured: '38.6', unit: 'deg δ' },
      { param: 'Violet (405 nm)', measured: '40.4', unit: 'deg δ' },
    ],
    practiceQuestion: {
      question: 'Which color bends through the largest angle inside a glass prism?',
      options: ['Violet', 'Red', 'Green', 'Yellow'],
      correctIndex: 0,
      explanation: 'Violet has the shortest visible wavelength and highest refractive index in glass, so it deviates most.',
    },
  },
  {
    id: 'exp-standing-wave',
    title: 'Transverse Wave Interference & Harmonic Nodes',
    branch: 'Physics · Waves & Sound',
    difficulty: 'Intermediate / NEET / JEE',
    linkedModelId: 'physics-wave',
    formula: 'v = f · λ = √(T / μ)',
    materials: ['Oscillating Wave Lattice', 'Frequency Generator', 'Stroboscope'],
    principle: 'Two counter-propagating waves of equal amplitude and frequency superpose into stationary nodes and antinodes.',
    procedureSteps: [
      'Adjust wave frequency until standing wave loops stabilize cleanly.',
      'Locate stationary zero-amplitude nodes separated by λ/2.',
      'Double driving frequency and verify node count doubles.',
    ],
    resultConclusion: 'Adjacent nodes are spaced exactly half a wavelength apart while phase velocity stays constant.',
    sampleObservations: [
      { param: 'f = 50 Hz', measured: '0.40', unit: 'm (λ)' },
      { param: 'f = 100 Hz', measured: '0.20', unit: 'm (λ)' },
      { param: 'Wave Speed v', measured: '20.0', unit: 'm/s' },
    ],
    practiceQuestion: {
      question: 'What is the distance between two consecutive nodes in a standing wave?',
      options: ['λ / 2', 'λ', 'λ / 4', '2λ'],
      correctIndex: 0,
      explanation: 'One full wavelength contains two half-loops, so adjacent nodes sit λ/2 apart.',
    },
  },
  {
    id: 'exp-v4-thermo',
    title: 'Four-Stroke Heat Engine & Adiabatic Otto Cycle',
    branch: 'Physics · Heat & Thermodynamics',
    difficulty: 'Degree & Advanced',
    linkedModelId: 'v4-engine',
    formula: 'η_otto = 1 − 1 / r^(γ − 1)',
    materials: ['3D Cutaway 4-Piston Engine', 'Pressure-Volume Sensor', 'Compression Ratio Gauge'],
    principle: 'Chemical thermal energy from fuel combustion heats trapped gas, doing PΔV work on pistons during adiabatic expansion.',
    procedureSteps: [
      'Inspect intake, compression, power, and exhaust stroke timings across cylinders 1-3-4-2.',
      'Observe volume compression r = V_max / V_min before ignition.',
      'Calculate ideal Otto efficiency for γ = 1.4 and r = 10.',
    ],
    resultConclusion: 'Higher compression ratios raise thermal conversion efficiency up to fuel knock limits.',
    sampleObservations: [
      { param: 'Compression r=8', measured: '56.5', unit: '% ideal η' },
      { param: 'Compression r=10', measured: '60.2', unit: '% ideal η' },
      { param: 'Firing Order', measured: '1-3-4-2', unit: 'seq' },
    ],
    practiceQuestion: {
      question: 'In a 4-stroke engine, how many crankshaft revolutions occur per complete thermodynamic cycle?',
      options: ['2 revolutions (720°)', '1 revolution (360°)', '4 revolutions', '0.5 revolutions'],
      correctIndex: 0,
      explanation: 'Each stroke takes 180°, so 4 strokes (Intake, Compression, Power, Exhaust) equal 720° = 2 revolutions.',
    },
  },
  {
    id: 'exp-plant-photosynthesis',
    title: 'Plant Cell Chloroplast & Photosynthesis Bio-Assay',
    branch: 'Biology · Plant & Ecology',
    difficulty: 'School (1–10)',
    linkedModelId: 'plant-cell',
    formula: '6CO₂ + 12H₂O + Light → C₆H₁₂O₆ + 6O₂↑ + 6H₂O',
    materials: ['Elodea / Hydrilla Specimen', 'Chloroplast 3D Model', 'Light Lamp', 'NaHCO₃ Source'],
    principle: 'Chlorophyll reaction centers split water (photolysis) to release O₂ and generate ATP/NADPH for carbon fixation.',
    procedureSteps: [
      'Inspect chloroplast thylakoid stacks inside the 3D Plant Cell model.',
      'Vary light intensity and dissolved CO₂ concentration.',
      'Count oxygen bubble evolution per minute.',
    ],
    resultConclusion: 'Oxygen production increases with irradiance until RuBisCO carbon fixation saturates.',
    sampleObservations: [
      { param: 'Low Light (200 lux)', measured: '6', unit: 'O₂ bubbles/min' },
      { param: 'Bright Light (1000 lux)', measured: '28', unit: 'O₂ bubbles/min' },
    ],
    practiceQuestion: {
      question: 'From which reactant molecule does the released O₂ gas in photosynthesis originate?',
      options: ['Water (H₂O)', 'Carbon dioxide (CO₂)', 'Glucose', 'Chlorophyll'],
      correctIndex: 0,
      explanation: 'Photolysis of H₂O in Photosystem II splits water into protons, electrons, and O₂ gas.',
    },
  },
  {
    id: 'exp-double-circulation',
    title: 'Human Heart Double Circulation & Cardiac Cycle',
    branch: 'Biology · Human Systems',
    difficulty: 'Intermediate / NEET / JEE',
    linkedModelId: 'human-heart',
    formula: 'CO = Stroke Volume (~70 mL) × Heart Rate (~72 bpm) ≈ 5.04 L/min',
    materials: ['3D Beating Heart Model', 'Simulated Blood Flow Particles', 'Stethoscope Audio'],
    principle: 'Deoxygenated blood travels right ventricle → lungs → left atrium, while oxygenated blood pumps left ventricle → systemic aorta.',
    procedureSteps: [
      'Click Left Ventricle, Aortic Arch, and Pulmonary Trunk on the 3D Heart model.',
      'Follow blue (venous) vs red (arterial) particle loops.',
      'Correlate ventricular systole with the "Lub" first heart sound.',
    ],
    resultConclusion: 'Complete separation of oxygenated and deoxygenated blood maximizes metabolic O₂ delivery.',
    sampleObservations: [
      { param: 'Resting Heart Rate', measured: '72', unit: 'bpm' },
      { param: 'Stroke Volume', measured: '70', unit: 'mL/beat' },
      { param: 'Systolic/Diastolic', measured: '120/80', unit: 'mmHg' },
    ],
    practiceQuestion: {
      question: 'Which heart chamber has the thickest muscular myocardium wall and why?',
      options: [
        'Left ventricle, to pump blood across the entire systemic body',
        'Right atrium, to receive vena cava blood',
        'Right ventricle, to pump to nearby lungs',
        'Left atrium, to filter CO₂',
      ],
      correctIndex: 0,
      explanation: 'The left ventricle overcomes high systemic arterial resistance to reach head to toes.',
    },
  },
  {
    id: 'exp-dna-replication',
    title: 'DNA Double Helix Structure & Chargaff Rule',
    branch: 'Biology · Genetics & Microbes',
    difficulty: 'Intermediate / NEET / JEE',
    linkedModelId: 'dna-helix',
    formula: '%A = %T,   %G = %C   &   A + G = T + C',
    materials: ['3D Rotating DNA Helix', 'Base-Pair Inspector'],
    principle: 'Complementary hydrogen bonding (2 between A=T, 3 between G≡C) ensures faithful semi-conservative DNA replication.',
    procedureSteps: [
      'Rotate the 3D DNA double helix and click backbone and base-pair rungs.',
      'Count purine-to-pyrimidine pairing proportions along a 10 bp pitch.',
      'Verify anti-parallel 5′→3′ strand polarity.',
    ],
    resultConclusion: 'Base complementarity preserves genetic sequence fidelity across cell divisions.',
    sampleObservations: [
      { param: 'Helix Diameter', measured: '2.0', unit: 'nm' },
      { param: 'Full Turn Pitch', measured: '3.4', unit: 'nm (10 bp)' },
    ],
    practiceQuestion: {
      question: 'If a double-stranded DNA sample contains 22% Cytosine, what percentage is Adenine?',
      options: ['28%', '22%', '44%', '56%'],
      correctIndex: 0,
      explanation: 'C = 22% ⇒ G = 22% (44% total). Remaining 56% splits equally between A (28%) and T (28%).',
    },
  },
  {
    id: 'exp-volcano-pressure',
    title: 'Volcanic Magma Chamber Pressure & Eruption Dynamics',
    branch: 'Earth & Volcano Lab',
    difficulty: 'School (1–10)',
    linkedModelId: 'volcano',
    formula: 'ΔP = (ρ_crust − ρ_magma) · g · h + P_gas',
    materials: ['3D Cutaway Stratovolcano', 'Eruption Intensity Slider', 'Gas Solubility Gauge'],
    principle: 'As buoyant magma ascends and confining pressure drops, dissolved H₂O/CO₂ exsolve rapidly, powering explosive eruptions.',
    procedureSteps: [
      'Toggle volcano cross-section and inspect the Magma Chamber and Main Conduit.',
      'Increase eruption intensity slider from 20% (effusive) to 100% (Plinian plume).',
      'Observe lava flow velocity and ash column dispersion height.',
    ],
    resultConclusion: 'High-silica viscous magma traps volatiles producing explosive ash plumes, whereas low-viscosity basalt flows effusively.',
    sampleObservations: [
      { param: 'Effusive Basalt', measured: '1150', unit: '°C' },
      { param: 'Explosive Plinian Plume', measured: '28', unit: 'km altitude' },
    ],
    practiceQuestion: {
      question: 'What primary factor makes rhyolitic eruptions far more explosive than basaltic eruptions?',
      options: [
        'Higher silica content increases viscosity and traps expanding gases',
        'Basalt has higher gravity',
        'Rhyolite cools inside oceans only',
        'Tectonic plates stop moving',
      ],
      correctIndex: 0,
      explanation: 'High SiO₂ polymerized networks make magma thick, trapping gas bubbles until pressure ruptures violently.',
    },
  },
  {
    id: 'exp-acid-base-reaction',
    title: 'Acid-Base Neutralization & Effervescent Gas Evolution',
    branch: 'Chemistry · Reactions & Structure',
    difficulty: 'School (1–10)',
    linkedModelId: 'reaction-beaker',
    formula: 'NaHCO₃(s) + HCl(aq) → NaCl(aq) + H₂O(l) + CO₂(g)↑',
    materials: ['Borosilicate Reaction Flask', '0.5M Acid', 'Sodium Bicarbonate', 'Digital pH Probe'],
    principle: 'Proton transfer forms unstable carbonic acid (H₂CO₃), which decomposes rapidly into water and rising CO₂ gas bubbles.',
    procedureSteps: [
      'Inspect the 3D reaction vessel and rising CO₂ bubble stream.',
      'Monitor solution pH shift toward neutral 7.0 as acid neutralizes.',
      'Confirm exothermic ΔT temperature rise.',
    ],
    resultConclusion: 'Carbonate + acid neutralization produces salt, water, and quantitative CO₂ gas.',
    sampleObservations: [
      { param: 'Initial Acid pH', measured: '2.4', unit: 'pH' },
      { param: 'Final Neutral pH', measured: '7.0', unit: 'pH' },
      { param: 'ΔT Temperature', measured: '+3.8', unit: '°C' },
    ],
    practiceQuestion: {
      question: 'Which gas turns limewater milky during the carbonate-acid effervescence test?',
      options: ['Carbon dioxide (CO₂)', 'Hydrogen (H₂)', 'Oxygen (O₂)', 'Nitrogen (N₂)'],
      correctIndex: 0,
      explanation: 'CO₂ reacts with Ca(OH)₂ limewater to precipitate insoluble white calcium carbonate (CaCO₃).',
    },
  },
  {
    id: 'exp-cell-mitosis',
    title: 'Eukaryotic Animal Cell & Organelle Microscopy',
    branch: 'Biology · Cell Biology',
    difficulty: 'School (1–10)',
    linkedModelId: 'animal-cell',
    formula: 'Magnification = Image Size / Actual Organelle Size',
    materials: ['3D Compound Microscope', '3D Animal Cell Model', 'Methylene Blue Stain'],
    principle: 'Eukaryotic animal cells compartmentalize metabolic reactions inside membrane-bound organelles without a rigid cell wall.',
    procedureSteps: [
      'Switch between 3D Compound Microscope and 3D Animal Cell cutaway.',
      'Identify Nucleus, Mitochondria, and Fluid Plasma Membrane.',
      'Compare osmotic flexibility against Plant Cell cellulose walls.',
    ],
    resultConclusion: 'Compartmentalization optimizes simultaneous respiration, protein synthesis, and vesicular transport.',
    sampleObservations: [
      { param: 'Average Cheek Cell', measured: '50', unit: 'μm' },
      { param: 'Nucleus Diameter', measured: '8', unit: 'μm' },
    ],
    practiceQuestion: {
      question: 'Which structure is present in a Plant Cell but absent in an Animal Cell?',
      options: ['Chloroplast & Cellulose Cell Wall', 'Mitochondria', 'Nucleus', 'Ribosomes'],
      correctIndex: 0,
      explanation: 'Animal cells lack chloroplasts and cellulose cell walls, relying on heterotrophic respiration.',
    },
  },
];

export interface WorldLocationNode {
  id: string;
  name: string;
  biome: string;
  x: number;
  z: number;
  color: string;
  accentHex: number;
  linkedModelId: ThreeModelId;
  linkedExperimentId?: string;
  description: string;
  questTitle: string;
  questPrompt: string;
  questOptions: string[];
  questCorrectIndex: number;
  rewardXp: number;
  rewardCoins: number;
  rewardGems: number;
}

export const WORLD_LOCATIONS: WorldLocationNode[] = [
  {
    id: 'science-city',
    name: 'Science City Plaza',
    biome: 'Central Hub & Observatory',
    x: 0,
    z: 0,
    color: '#38bdf8',
    accentHex: 0x38bdf8,
    linkedModelId: 'v4-engine',
    description: 'Futuristic central plaza linking Engineering Halls, Clean Energy Towers, and the Science Museum.',
    questTitle: 'Thermodynamics Plaza Challenge',
    questPrompt: 'Why do modern wind turbines cap at ~59.3% energy capture (Betz Limit)?',
    questOptions: [
      'Air must retain exit velocity downstream rather than stopping completely at the blades',
      'Copper wires melt above 59%',
      'Gravity pulls wind sideways',
      'Solar panels block the wind',
    ],
    questCorrectIndex: 0,
    rewardXp: 80,
    rewardCoins: 60,
    rewardGems: 2,
  },
  {
    id: 'physics-island',
    name: 'Physics Island',
    biome: 'Mechanics, Optics & Electromagnetism',
    x: -26,
    z: -16,
    color: '#818cf8',
    accentHex: 0x818cf8,
    linkedModelId: 'physics-prism',
    linkedExperimentId: 'exp-prism-optics',
    description: 'Home to giant optical prisms, Newton cradles, pendulum towers, and electromagnetic coils.',
    questTitle: 'Optics & Motion Trial',
    questPrompt: 'A pendulum clock runs accurately on Earth (g = 9.8 m/s²). What happens to its period T on the Moon (g/6)?',
    questOptions: [
      'Period increases by √6 (ticks slower)',
      'Period decreases by 6×',
      'Period stays identical',
      'Pendulum spins sideways',
    ],
    questCorrectIndex: 0,
    rewardXp: 100,
    rewardCoins: 75,
    rewardGems: 3,
  },
  {
    id: 'biology-forest',
    name: 'Biology Forest',
    biome: 'Living Cells, DNA & Anatomy',
    x: 26,
    z: -16,
    color: '#34d399',
    accentHex: 0x34d399,
    linkedModelId: 'plant-cell',
    linkedExperimentId: 'exp-plant-photosynthesis',
    description: 'Lush bioluminescent dome housing giant 3D plant cells, helical DNA monuments, and human anatomy labs.',
    questTitle: 'Cellular Powerhouse Mission',
    questPrompt: 'Which plant organelle converts solar photons into chemical glucose inside thylakoid membranes?',
    questOptions: ['Chloroplast', 'Golgi body', 'Ribosome', 'Lysosome'],
    questCorrectIndex: 0,
    rewardXp: 90,
    rewardCoins: 70,
    rewardGems: 2,
  },
  {
    id: 'chemistry-kingdom',
    name: 'Chemistry Kingdom',
    biome: 'Quantum Atoms & Reactions',
    x: 28,
    z: 18,
    color: '#f472b6',
    accentHex: 0xf472b6,
    linkedModelId: 'atom-bohr',
    linkedExperimentId: 'exp-acid-base-reaction',
    description: 'Crystalline citadel with towering NaCl ionic spires, glowing Bohr orbitals, and reaction cauldrons.',
    questTitle: 'VSEPR Bonding Trial',
    questPrompt: 'What is the bond angle in a polar water (H₂O) molecule due to two lone pairs on Oxygen?',
    questOptions: ['104.5°', '180°', '90°', '120°'],
    questCorrectIndex: 0,
    rewardXp: 100,
    rewardCoins: 80,
    rewardGems: 3,
  },
  {
    id: 'volcano-ridge',
    name: 'Volcano & Earth Ridge',
    biome: 'Geology & Plate Tectonics',
    x: -28,
    z: 18,
    color: '#f97316',
    accentHex: 0xf97316,
    linkedModelId: 'volcano',
    linkedExperimentId: 'exp-volcano-pressure',
    description: 'Active geothermal caldera showcasing cutaway magma chambers, seismic fault gauges, and Earth core slices.',
    questTitle: 'Magma Geodynamics Mission',
    questPrompt: 'Which molten iron-nickel layer of Earth generates our protective geomagnetic field?',
    questOptions: ['Liquid Outer Core', 'Silicate Crust', 'Troposphere', 'Asthenosphere only'],
    questCorrectIndex: 0,
    rewardXp: 110,
    rewardCoins: 90,
    rewardGems: 4,
  },
  {
    id: 'space-launchpad',
    name: 'ISRO & Space Launchpad',
    biome: 'Solar System & Deep Cosmos',
    x: 0,
    z: -32,
    color: '#a855f7',
    accentHex: 0xa855f7,
    linkedModelId: 'solar-system',
    description: 'Orbital spaceport launching rockets into an explorable 3D Solar System, Black Hole, and Space Station.',
    questTitle: 'Orbital Velocity Calibration',
    questPrompt: 'According to Kepler Third Law, a planet farther from the Sun has:',
    questOptions: [
      'A significantly longer orbital period T',
      'Zero gravitational pull',
      'Faster orbital speed than Mercury',
      'Square-root shorter year',
    ],
    questCorrectIndex: 0,
    rewardXp: 120,
    rewardCoins: 100,
    rewardGems: 4,
  },
  {
    id: 'dino-history-valley',
    name: 'Dinosaur & Time-Travel Valley',
    biome: 'Prehistoric Era & Ancient Civilizations',
    x: -2,
    z: 30,
    color: '#eab308',
    accentHex: 0xeab308,
    linkedModelId: 'dinosaur-trex',
    description: 'Time-portal valley connecting Cretaceous T-Rex fossil digs, Egyptian Pyramids, and Ancient Indian Temples.',
    questTitle: 'Paleo & Heritage Expedition',
    questPrompt: 'Which thin chemical element layer marks the 66-million-year-old asteroid impact ending non-avian dinosaurs?',
    questOptions: ['Iridium-rich K-Pg boundary clay', 'Pure liquid mercury', 'Synthetic nylon', 'Ozone frost'],
    questCorrectIndex: 0,
    rewardXp: 100,
    rewardCoins: 85,
    rewardGems: 3,
  },
];

export interface ShopCosmeticItem {
  id: string;
  name: string;
  category: 'outfit' | 'room-item';
  priceCoins: number;
  colorHex: string;
  description: string;
}

export const SHOP_ITEMS: ShopCosmeticItem[] = [
  { id: 'outfit-cosmic', name: 'Cosmic Neon Suit', category: 'outfit', priceCoins: 0, colorHex: '#38bdf8', description: 'Standard quantum explorer suit.' },
  { id: 'outfit-isro', name: 'Orbital Flight Jacket', category: 'outfit', priceCoins: 90, colorHex: '#f97316', description: 'High-visibility aerospace explorer suit.' },
  { id: 'outfit-emerald', name: 'Bio-Botanist Cloak', category: 'outfit', priceCoins: 110, colorHex: '#10b981', description: 'Forest eco-scientist uniform.' },
  { id: 'outfit-royal', name: 'Grandmaster Violet Armor', category: 'outfit', priceCoins: 160, colorHex: '#a855f7', description: 'Unlocked for top Science City champions.' },
  { id: 'room-desk', name: 'Holographic Study Desk', category: 'room-item', priceCoins: 0, colorHex: '#38bdf8', description: 'Core workspace station in your 3D room.' },
  { id: 'room-bookshelf', name: 'NCERT & Reference Bookshelf', category: 'room-item', priceCoins: 0, colorHex: '#92400e', description: 'Oak library shelf packed with textbooks.' },
  { id: 'room-globe', name: 'Levitating Earth Holo-Globe', category: 'room-item', priceCoins: 80, colorHex: '#0ea5e9', description: 'Rotating magnetic world globe for your desk.' },
  { id: 'room-telescope', name: 'Brass Refractor Telescope', category: 'room-item', priceCoins: 120, colorHex: '#f59e0b', description: 'Stargazing telescope pointed toward Orion.' },
  { id: 'room-microscope', name: 'Lab Optical Microscope', category: 'room-item', priceCoins: 100, colorHex: '#6366f1', description: 'Benchtop biology scope for your study room.' },
  { id: 'room-trophy', name: 'Golden Universe Trophy', category: 'room-item', priceCoins: 150, colorHex: '#eab308', description: 'Glowing pedestal honoring mission mastery.' },
];

export interface SkillTreeNode {
  id: string;
  branch: 'Physics' | 'Chemistry' | 'Biology' | 'Mathematics' | 'Computer Science' | 'Space & Earth';
  tier: 1 | 2 | 3;
  title: string;
  xpCost: number;
  prereqId?: string;
  summary: string;
}

export const SKILL_TREE_NODES: SkillTreeNode[] = [
  { id: 'phy-1', branch: 'Physics', tier: 1, title: 'Newtonian Mechanics & SHM', xpCost: 0, summary: 'Forces, momentum conservation, and pendulum dynamics.' },
  { id: 'phy-2', branch: 'Physics', tier: 2, title: 'Ray Optics & Wave Interference', xpCost: 120, prereqId: 'phy-1', summary: 'Snell Law refraction, prism dispersion, and standing waves.' },
  { id: 'phy-3', branch: 'Physics', tier: 3, title: 'Electromagnetism & Thermodynamics', xpCost: 260, prereqId: 'phy-2', summary: 'DC motors, magnetic induction, and Otto engine cycles.' },

  { id: 'chem-1', branch: 'Chemistry', tier: 1, title: 'Bohr Atomic Orbitals', xpCost: 0, summary: 'Electron shell configurations and periodic trends.' },
  { id: 'chem-2', branch: 'Chemistry', tier: 2, title: 'VSEPR Molecules & Ionic Lattices', xpCost: 120, prereqId: 'chem-1', summary: 'Polar covalent water geometry and NaCl FCC crystals.' },
  { id: 'chem-3', branch: 'Chemistry', tier: 3, title: 'Energetics & Reaction Kinetics', xpCost: 260, prereqId: 'chem-2', summary: 'Neutralization enthalpy, pH equilibria, and catalysis.' },

  { id: 'bio-1', branch: 'Biology', tier: 1, title: 'Cell Organelles & Microscopy', xpCost: 0, summary: 'Eukaryotic plant & animal cell structures.' },
  { id: 'bio-2', branch: 'Biology', tier: 2, title: 'Human Organ Systems', xpCost: 120, prereqId: 'bio-1', summary: 'Cardiac double circulation, lungs, and neural cortex.' },
  { id: 'bio-3', branch: 'Biology', tier: 3, title: 'DNA Genetics & Microbiology', xpCost: 260, prereqId: 'bio-2', summary: 'Chargaff base-pairing, phages, and protein synthesis.' },

  { id: 'math-1', branch: 'Mathematics', tier: 1, title: 'Euclidean 3D Solids', xpCost: 0, summary: 'Surface area and volume of spheres, cones, and pyramids.' },
  { id: 'math-2', branch: 'Mathematics', tier: 2, title: 'Trigonometry & Vectors', xpCost: 120, prereqId: 'math-1', summary: '3D XYZ orthogonal coordinates and sine-cosine waves.' },
  { id: 'math-3', branch: 'Mathematics', tier: 3, title: 'Calculus & Differential Motion', xpCost: 260, prereqId: 'math-2', summary: 'Optimization, parametric helices, and rate kinematics.' },

  { id: 'cs-1', branch: 'Computer Science', tier: 1, title: 'Algorithms & Binary Logic', xpCost: 0, summary: 'Boolean gates, Big-O complexity, and data structures.' },
  { id: 'cs-2', branch: 'Computer Science', tier: 2, title: '3D Graphics & WebGL Shaders', xpCost: 140, prereqId: 'cs-1', summary: 'Matrix transforms, raycasting, and PBR lighting pipelines.' },
  { id: 'cs-3', branch: 'Computer Science', tier: 3, title: 'AI Reasoning & Neural Systems', xpCost: 280, prereqId: 'cs-2', summary: 'Multimodal transformers, embeddings, and tutor agents.' },

  { id: 'space-1', branch: 'Space & Earth', tier: 1, title: 'Earth Core & Volcano Dynamics', xpCost: 0, summary: 'Plate tectonics, magma chambers, and seismic waves.' },
  { id: 'space-2', branch: 'Space & Earth', tier: 2, title: 'Kepler Orbits & ISRO Missions', xpCost: 140, prereqId: 'space-1', summary: 'Planetary resonances, Aditya-L1, and Chandrayaan.' },
  { id: 'space-3', branch: 'Space & Earth', tier: 3, title: 'Relativistic Black Holes', xpCost: 300, prereqId: 'space-2', summary: 'Schwarzschild event horizons and accretion astrophysics.' },
];

export interface UniversityDepartment {
  id: string;
  name: string;
  chairTitle: string;
  chairAvatarName: string;
  credits: number;
  courses: string[];
  linkedModelId: ThreeModelId;
  accentClass: string;
}

export const UNIVERSITY_DEPARTMENTS: UniversityDepartment[] = [
  { id: 'dept-phy', name: 'Department of Physics & Quantum Labs', chairTitle: 'Prof. Vikram Rao, PhD', chairAvatarName: 'Dr. Vikram', credits: 24, courses: ['Classical Mechanics', 'Ray & Wave Optics', 'Electromagnetism'], linkedModelId: 'physics-prism', accentClass: 'text-indigo-400' },
  { id: 'dept-chem', name: 'Department of Chemical Sciences', chairTitle: 'Dr. Arya Deshmukh', chairAvatarName: 'Prof. Arya', credits: 22, courses: ['Atomic Orbitals', 'Solid-State Crystals', 'Organic Synthesis'], linkedModelId: 'molecule-h2o', accentClass: 'text-pink-400' },
  { id: 'dept-bio', name: 'Department of Biosciences & Anatomy', chairTitle: 'Prof. Arya Deshmukh', chairAvatarName: 'Prof. Arya', credits: 26, courses: ['Cellular Architecture', 'Human Cardiology', 'Molecular Genetics'], linkedModelId: 'human-heart', accentClass: 'text-emerald-400' },
  { id: 'dept-math', name: 'Department of Pure & Applied Mathematics', chairTitle: 'Dr. Vikram Rao', chairAvatarName: 'Dr. Vikram', credits: 20, courses: ['3D Analytic Geometry', 'Multivariable Calculus', 'Linear Algebra'], linkedModelId: 'math-coords', accentClass: 'text-cyan-400' },
  { id: 'dept-eng', name: 'School of Robotics & Clean Engineering', chairTitle: 'Dr. Vikram Rao', chairAvatarName: 'Dr. Vikram', credits: 24, courses: ['Thermodynamic Engines', 'Wind & Solar Grids', 'Autonomous Rovers'], linkedModelId: 'robot-rover', accentClass: 'text-amber-400' },
  { id: 'dept-space', name: 'Institute of Space & Planetary Science', chairTitle: 'Prof. Arya Deshmukh', chairAvatarName: 'Prof. Arya', credits: 24, courses: ['Orbital Mechanics', 'Black Hole Relativity', 'Geodynamics'], linkedModelId: 'solar-system', accentClass: 'text-purple-400' },
  { id: 'dept-hist', name: 'School of Civilizations & Paleontology', chairTitle: 'Prof. Vikram Rao', chairAvatarName: 'Dr. Vikram', credits: 18, courses: ['Mesozoic Paleobiology', 'Ancient Architecture', 'Heritage Timelines'], linkedModelId: 'indian-temple', accentClass: 'text-orange-400' },
  { id: 'dept-cs', name: 'Department of AI & 3D Computing', chairTitle: 'Prof. Arya Deshmukh', chairAvatarName: 'Prof. Arya', credits: 24, courses: ['AI Prompt & Mistake Systems', 'WebGL Physics', 'Algorithms'], linkedModelId: 'bacteriophage', accentClass: 'text-sky-400' },
];

export const RACING_QUESTIONS = [
  { q: 'What is the SI unit of electrical resistance?', options: ['Ohm (Ω)', 'Watt (W)', 'Tesla (T)', 'Joule (J)'], correctIndex: 0 },
  { q: 'Which gas makes up ~78% of Earth atmosphere?', options: ['Nitrogen (N₂)', 'Oxygen (O₂)', 'Carbon dioxide', 'Argon'], correctIndex: 0 },
  { q: 'What is the derivative of sin(x)?', options: ['cos(x)', '−cos(x)', 'tan(x)', 'sec²(x)'], correctIndex: 0 },
  { q: 'Which organelle synthesizes ATP energy inside eukaryotic cells?', options: ['Mitochondria', 'Vacuole', 'Golgi body', 'Cell wall'], correctIndex: 0 },
  { q: 'How long does light take to travel from the Sun to Earth (1 AU)?', options: ['~8 minutes 20 seconds', '1 second', '4 hours', '1 year'], correctIndex: 0 },
  { q: 'What is the pH of pure neutral water at 25 °C?', options: ['7.0', '1.0', '14.0', '4.5'], correctIndex: 0 },
  { q: 'According to Newton Second Law, Force F equals:', options: ['m × a', 'm / v', '½ m v²', 'P × V'], correctIndex: 0 },
  { q: 'Which planet in our Solar System has the most iconic wide ice rings?', options: ['Saturn', 'Mercury', 'Mars', 'Venus'], correctIndex: 0 },
];
