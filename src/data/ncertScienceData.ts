import { ThreeModelId } from './knowledgeUniverseData';

export interface NcertActivity {
  id: string;
  code: string;
  title: string;
  aim: string;
  materials: string[];
  steps: string[];
  modelId: ThreeModelId;
}

export interface NcertChapter {
  id: string;
  classLevel: 6 | 7 | 8 | 9 | 10;
  chapterNumber: number;
  title: string;
  officialUrl: string;
  summary: string;
  defaultModelId: ThreeModelId;
  activities: NcertActivity[];
}

export const NCERT_SCIENCE_CHAPTERS: NcertChapter[] = [
  // Class 6
  {
    id: 'c6-ch1',
    classLevel: 6,
    chapterNumber: 1,
    title: 'Components of Food & Living Cells',
    officialUrl: 'https://ncert.nic.in/textbook.php?fesc1=1-11',
    summary: 'Explore nutrients, starch and protein tests, and how plant cells store energy.',
    defaultModelId: 'plant-cell',
    activities: [
      {
        id: 'c6-1-1',
        code: 'Activity 1.1',
        title: 'Test for Starch in Leaves & Potato',
        aim: 'Verify the presence of starch using dilute iodine solution.',
        materials: ['Potato slice or leaf', 'Dilute iodine solution', 'Dropper', 'Watch glass'],
        steps: [
          'Place a small slice of fresh potato on the watch glass.',
          'Add 2 to 3 drops of dilute iodine solution with a dropper.',
          'Observe the color change to blue-black confirming starch.',
          'Compare with a control food item containing no starch.',
        ],
        modelId: 'plant-cell',
      },
      {
        id: 'c6-1-2',
        code: 'Activity 1.2',
        title: 'Water Molecule & Solution Mixing',
        aim: 'Observe how polar water dissolves salts and sugars evenly.',
        materials: ['Beaker of clean water', 'Table salt', 'Glass stirring rod'],
        steps: [
          'Fill the beaker halfway with clean water.',
          'Add one spoon of salt and record initial appearance.',
          'Stir gently and inspect the dissolved crystal ions in 3D.',
        ],
        modelId: 'molecule-h2o',
      },
    ],
  },
  {
    id: 'c6-ch11',
    classLevel: 6,
    chapterNumber: 11,
    title: 'Light, Shadows and Reflections',
    officialUrl: 'https://ncert.nic.in/textbook.php?fesc1=8-11',
    summary: 'Straight-line propagation of light, reflection, and prism spectrum basics.',
    defaultModelId: 'physics-prism',
    activities: [
      {
        id: 'c6-11-1',
        code: 'Activity 11.1',
        title: 'Dispersion of Sunlight Through a Prism',
        aim: 'Split white light into seven visible spectrum colors.',
        materials: ['Glass triangular prism', 'Torch or sunlight beam', 'White paper screen'],
        steps: [
          'Darken the room slightly and allow a narrow beam of white light.',
          'Place the triangular glass prism in the path of the beam.',
          'Rotate the prism gently until a rainbow band appears on the screen.',
          'Note the order of colors from red to violet (VIBGYOR).',
        ],
        modelId: 'physics-prism',
      },
    ],
  },
  // Class 7
  {
    id: 'c7-ch1',
    classLevel: 7,
    chapterNumber: 1,
    title: 'Nutrition in Plants',
    officialUrl: 'https://ncert.nic.in/textbook.php?gesc1=1-13',
    summary: 'Chloroplasts, photosynthesis, stomata gas exchange, and autotrophic nutrition.',
    defaultModelId: 'plant-cell',
    activities: [
      {
        id: 'c7-1-1',
        code: 'Activity 1.1',
        title: 'Role of Sunlight in Chloroplasts',
        aim: 'Show that sunlight is essential for chlorophyll to make food.',
        materials: ['Two potted green plants', 'Dark cupboard', 'Iodine solution', 'Microscope slide'],
        steps: [
          'Keep one potted plant in darkness for 72 hours and the other in sunlight.',
          'Pluck one leaf from each plant and perform the iodine test.',
          'Inspect chloroplast structures inside the 3D plant cell model.',
        ],
        modelId: 'plant-cell',
      },
    ],
  },
  {
    id: 'c7-ch5',
    classLevel: 7,
    chapterNumber: 5,
    title: 'Acids, Bases and Salts',
    officialUrl: 'https://ncert.nic.in/textbook.php?gesc1=4-13',
    summary: 'Natural indicators, neutralization reactions, and crystalline salt formation.',
    defaultModelId: 'reaction-beaker',
    activities: [
      {
        id: 'c7-5-1',
        code: 'Activity 5.1',
        title: 'Neutralization Reaction in a Beaker',
        aim: 'Demonstrate neutralization between an acid and a base producing salt and heat.',
        materials: ['Reaction beaker', 'Dilute HCl', 'Dilute NaOH', 'Phenolphthalein indicator', 'Dropper'],
        steps: [
          'Pour 10 mL of dilute hydrochloric acid into the beaker.',
          'Add 2 drops of phenolphthalein indicator (remains colorless).',
          'Add sodium hydroxide drop by drop while swirling gently.',
          'Stop at the faint pink endpoint and feel the gentle warmth of the beaker.',
        ],
        modelId: 'reaction-beaker',
      },
      {
        id: 'c7-5-2',
        code: 'Activity 5.2',
        title: 'Sodium Chloride Crystal Lattice',
        aim: 'Explore how positive sodium and negative chloride ions arrange into crystals.',
        materials: ['Saturated salt solution', 'Clean glass dish', 'Magnifying lens'],
        steps: [
          'Dissolve salt in warm water until no more dissolves.',
          'Leave the solution undisturbed to evaporate slowly.',
          'Compare the cubic crystals with the 3D NaCl crystal lattice.',
        ],
        modelId: 'crystal-lattice',
      },
    ],
  },
  {
    id: 'c7-ch11',
    classLevel: 7,
    chapterNumber: 11,
    title: 'Transportation in Animals and Plants',
    officialUrl: 'https://ncert.nic.in/textbook.php?gesc1=7-13',
    summary: 'Four-chambered human heart, arteries, veins, pulse rate, and circulation.',
    defaultModelId: 'human-heart',
    activities: [
      {
        id: 'c7-11-1',
        code: 'Activity 11.1',
        title: 'Heartbeat & Double Circulation Model',
        aim: 'Trace oxygenated and deoxygenated blood through the four heart chambers.',
        materials: ['Stopwatch', '3D Heart cutaway model', 'Notebook'],
        steps: [
          'Measure your resting pulse at the wrist for 60 seconds.',
          'Locate the right atrium, right ventricle, left atrium, and left ventricle in 3D.',
          'Follow blood exiting through the pulmonary artery and returning via pulmonary veins.',
          'Observe the thick left ventricle wall pumping blood into the aorta.',
        ],
        modelId: 'human-heart',
      },
    ],
  },
  {
    id: 'c7-ch13',
    classLevel: 7,
    chapterNumber: 13,
    title: 'Motion and Time',
    officialUrl: 'https://ncert.nic.in/textbook.php?gesc1=9-13',
    summary: 'Simple pendulum oscillation, time period, speed, and distance-time graphs.',
    defaultModelId: 'physics-pendulum',
    activities: [
      {
        id: 'c7-13-1',
        code: 'Activity 13.2',
        title: 'Measure Time Period of a Simple Pendulum',
        aim: 'Calculate the time period for one complete oscillation using 20 swings.',
        materials: ['Metallic bob', '1-meter thread', 'Clamp stand', 'Stopwatch'],
        steps: [
          'Suspend the metallic bob freely from the rigid stand.',
          'Displace the bob slightly to one side and release gently.',
          'Record the time taken for 20 complete oscillations.',
          'Divide total time by 20 to obtain the exact time period T.',
        ],
        modelId: 'physics-pendulum',
      },
    ],
  },
  // Class 8
  {
    id: 'c8-ch8',
    classLevel: 8,
    chapterNumber: 8,
    title: 'Cell — Structure and Functions',
    officialUrl: 'https://ncert.nic.in/textbook.php?hesc1=1-13',
    summary: 'Microscope observations comparing plant and animal cell organelles.',
    defaultModelId: 'animal-cell',
    activities: [
      {
        id: 'c8-8-1',
        code: 'Activity 8.3',
        title: 'Onion Peel Plant Cell vs Cheek Cell',
        aim: 'Distinguish cell wall, chloroplast, vacuole, and nucleus under magnification.',
        materials: ['Compound microscope', 'Glass slide & coverslip', 'Onion peel', 'Methylene blue stain'],
        steps: [
          'Peel the thin translucent membrane from an onion layer.',
          'Place it flat in a drop of water and add one drop of stain.',
          'Cover gently with a coverslip to avoid air bubbles.',
          'Inspect using the 3D microscope and compare plant vs animal cell models.',
        ],
        modelId: 'microscope',
      },
      {
        id: 'c8-8-2',
        code: 'Activity 8.4',
        title: 'Inspect Animal Cell Organelles in 3D',
        aim: 'Identify nucleus, mitochondria, Golgi apparatus, and ribosomes.',
        materials: ['3D Animal Cell model', 'Observation chart'],
        steps: [
          'Use the cutaway slider to expose inner organelles.',
          'Click the nucleus and mitochondria to read their functions.',
          'Note two organelles missing in animal cells compared to plant cells.',
        ],
        modelId: 'animal-cell',
      },
    ],
  },
  {
    id: 'c8-ch15',
    classLevel: 8,
    chapterNumber: 15,
    title: 'Some Natural Phenomena & Earth Layers',
    officialUrl: 'https://ncert.nic.in/textbook.php?hesc1=12-13',
    summary: 'Tectonic plates, earthquake faults, volcanoes, and Earth interior structure.',
    defaultModelId: 'volcano',
    activities: [
      {
        id: 'c8-15-1',
        code: 'Activity 15.1',
        title: 'Volcanic Eruption & Magma Pressure',
        aim: 'Visualize magma chamber pressure pushing lava through the central vent.',
        materials: ['3D Volcano cutaway model', 'Intensity slider'],
        steps: [
          'Open the 3D volcano cutaway view to inspect crust strata.',
          'Locate the subterranean magma chamber and main conduit vent.',
          'Increase eruption intensity to observe ash plume and lava flow dynamics.',
        ],
        modelId: 'volcano',
      },
      {
        id: 'c8-15-2',
        code: 'Activity 15.2',
        title: 'Tectonic Fault Slip & Seismic Waves',
        aim: 'Understand how stress along fault boundaries releases earthquakes.',
        materials: ['3D Earthquake Fault model', 'Earth layers reference'],
        steps: [
          'Observe the two tectonic blocks meeting along the fault plane.',
          'Identify the focus underground and the epicenter directly above.',
          'Switch to Earth Layers to compare crust, mantle, and core thickness.',
        ],
        modelId: 'earthquake-fault',
      },
    ],
  },
  {
    id: 'c8-ch17',
    classLevel: 8,
    chapterNumber: 17,
    title: 'Stars and the Solar System',
    officialUrl: 'https://ncert.nic.in/textbook.php?hesc1=13-13',
    summary: 'Planetary orbits, Sun gravity, gas giants, Saturn rings, and asteroid belt.',
    defaultModelId: 'solar-system',
    activities: [
      {
        id: 'c8-17-1',
        code: 'Activity 17.1',
        title: 'Orbital Motion of Planets Around the Sun',
        aim: 'Compare inner rocky planets and outer gas giants in 3D space.',
        materials: ['3D Solar System model', 'Orbital speed slider'],
        steps: [
          'Locate the central G-type Sun holding 99.86% of system mass.',
          'Observe how inner planets orbit faster than outer gas giants.',
          'Zoom into Saturn ice rings and the asteroid belt between Mars and Jupiter.',
        ],
        modelId: 'solar-system',
      },
    ],
  },
  // Class 9
  {
    id: 'c9-ch4',
    classLevel: 9,
    chapterNumber: 4,
    title: 'Structure of the Atom',
    officialUrl: 'https://ncert.nic.in/textbook.php?iesc1=4-12',
    summary: 'Bohr atomic model, discrete K/L/M electron shells (2n²), protons, and neutrons.',
    defaultModelId: 'atom-bohr',
    activities: [
      {
        id: 'c9-4-1',
        code: 'Activity 4.1',
        title: 'Bohr Electron Shell Configuration (2n²)',
        aim: 'Verify electron occupancy across K, L, and M energy levels.',
        materials: ['3D Bohr Atom model', 'Periodic table reference'],
        steps: [
          'Click the central nucleus containing protons and neutrons.',
          'Count maximum electrons allowed in K shell (2×1² = 2) and L shell (2×2² = 8).',
          'Observe valence electrons in the outermost orbit governing bonding.',
        ],
        modelId: 'atom-bohr',
      },
    ],
  },
  {
    id: 'c9-ch9',
    classLevel: 9,
    chapterNumber: 9,
    title: 'Force and Laws of Motion',
    officialUrl: 'https://ncert.nic.in/textbook.php?iesc1=8-12',
    summary: 'Newton’s three laws, inertia, momentum conservation, and elastic collisions.',
    defaultModelId: 'physics-newton-cradle',
    activities: [
      {
        id: 'c9-9-1',
        code: 'Activity 9.1',
        title: 'Conservation of Momentum (Newton’s Cradle)',
        aim: 'Observe momentum and kinetic energy transferring through colliding steel spheres.',
        materials: ['Newton’s Cradle apparatus', 'Speed control'],
        steps: [
          'Release one end sphere and count how many spheres swing out opposite.',
          'Verify that total momentum before and after impact stays constant (m₁v₁ = m₂v₂).',
          'Adjust intensity to compare higher initial potential energy.',
        ],
        modelId: 'physics-newton-cradle',
      },
    ],
  },
  {
    id: 'c9-ch12',
    classLevel: 9,
    chapterNumber: 12,
    title: 'Sound & Transverse Waves',
    officialUrl: 'https://ncert.nic.in/textbook.php?iesc1=11-12',
    summary: 'Wavelength, frequency, amplitude, and wave velocity (v = λf).',
    defaultModelId: 'physics-wave',
    activities: [
      {
        id: 'c9-12-1',
        code: 'Activity 12.1',
        title: 'Wave Amplitude & Frequency Visualization',
        aim: 'Measure crests, troughs, and how frequency affects pitch.',
        materials: ['3D Wave tank simulator', 'Intensity slider'],
        steps: [
          'Identify wave crests, troughs, and one full wavelength λ.',
          'Increase wave intensity to see amplitude rise while wavelength holds.',
          'Relate frequency and wavelength using v = f × λ.',
        ],
        modelId: 'physics-wave',
      },
    ],
  },
  // Class 10
  {
    id: 'c10-ch1',
    classLevel: 10,
    chapterNumber: 1,
    title: 'Chemical Reactions and Equations',
    officialUrl: 'https://ncert.nic.in/textbook.php?jesc1=1-13',
    summary: 'Balancing chemical equations, exothermic reactions, precipitate and gas evolution.',
    defaultModelId: 'reaction-beaker',
    activities: [
      {
        id: 'c10-1-1',
        code: 'Activity 1.3',
        title: 'Exothermic Reaction & Gas Evolution',
        aim: 'Observe temperature change and bubble evolution during aqueous reactions.',
        materials: ['Conical flask / beaker', 'Zinc granules', 'Dilute sulphuric acid', 'Thermometer'],
        steps: [
          'Place a few zinc granules cleanly inside the beaker.',
          'Add dilute acid carefully along the inner wall of the beaker.',
          'Observe rising hydrogen bubbles and record the temperature increase.',
          'Write the balanced equation: Zn + H₂SO₄ → ZnSO₄ + H₂↑.',
        ],
        modelId: 'reaction-beaker',
      },
    ],
  },
  {
    id: 'c10-ch6',
    classLevel: 10,
    chapterNumber: 6,
    title: 'Life Processes & Control-Coordination',
    officialUrl: 'https://ncert.nic.in/textbook.php?jesc1=5-13',
    summary: 'Human brain regions, cerebrum, cerebellum, brainstem, and full organ systems.',
    defaultModelId: 'human-brain',
    activities: [
      {
        id: 'c10-6-1',
        code: 'Activity 6.1',
        title: 'Human Brain Lobes & Reflex Pathways',
        aim: 'Map voluntary reasoning, balance, and involuntary vital control centers.',
        materials: ['3D Human Brain model', 'Labeled notebook diagram'],
        steps: [
          'Inspect the folded cerebral cortex governing memory and logic.',
          'Locate the cerebellum at the rear responsible for posture and balance.',
          'Trace the medulla/brainstem controlling heartbeat and breathing.',
        ],
        modelId: 'human-brain',
      },
    ],
  },
  {
    id: 'c10-ch9',
    classLevel: 10,
    chapterNumber: 9,
    title: 'Heredity & DNA Double Helix',
    officialUrl: 'https://ncert.nic.in/textbook.php?jesc1=8-13',
    summary: 'Genes, chromosomes, complementary base pairing (A–T, G–C), and inheritance.',
    defaultModelId: 'dna-helix',
    activities: [
      {
        id: 'c10-9-1',
        code: 'Activity 9.2',
        title: 'DNA Double Helix Base-Pair Mapping',
        aim: 'Explore sugar-phosphate backbones and hydrogen-bonded base rungs.',
        materials: ['3D DNA Double Helix model'],
        steps: [
          'Rotate the 3D helix to view the antiparallel twin backbones.',
          'Verify complementary base pairs: Adenine pairs with Thymine, Guanine with Cytosine.',
          'Explain how copying each strand passes genetic traits to daughter cells.',
        ],
        modelId: 'dna-helix',
      },
    ],
  },
  {
    id: 'c10-ch13',
    classLevel: 10,
    chapterNumber: 13,
    title: 'Magnetic Effects of Electric Current',
    officialUrl: 'https://ncert.nic.in/textbook.php?jesc1=12-13',
    summary: 'Fleming’s Left-Hand Rule, electromagnets, split-ring commutator, and DC electric motor.',
    defaultModelId: 'physics-motor',
    activities: [
      {
        id: 'c10-13-1',
        code: 'Activity 13.7',
        title: 'Working of a DC Electric Motor',
        aim: 'Demonstrate how current in a magnetic field produces continuous rotation.',
        materials: ['3D Electric Motor model', 'Armature coil', 'Permanent magnets', 'Split-ring commutator'],
        steps: [
          'Identify the North and South magnetic poles surrounding the armature coil.',
          'Apply Fleming’s Left-Hand Rule to predict upward and downward forces.',
          'Watch the split-ring commutator reverse current every half rotation.',
        ],
        modelId: 'physics-motor',
      },
    ],
  },
];

export function findNcertChapterForModel(modelId: ThreeModelId): NcertChapter | null {
  return (
    NCERT_SCIENCE_CHAPTERS.find(
      (ch) =>
        ch.defaultModelId === modelId || ch.activities.some((a) => a.modelId === modelId)
    ) || null
  );
}
