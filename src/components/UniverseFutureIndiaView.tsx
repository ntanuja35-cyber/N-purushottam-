import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Code2,
  Compass,
  Cpu,
  Globe2,
  Lightbulb,
  Loader2,
  Orbit,
  Pause,
  Play,
  Rocket,
  Satellite,
  Sparkles,
  ThumbsUp,
  ZoomIn,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { LanguageCode } from '../i18n/types';
import { formatTimeAgo } from './collab/types';
import { ThreeModelId } from '../data/knowledgeUniverseData';
import { ThreeModelViewport } from './three/ThreeModelViewport';
import { useGameUniverse } from '../hooks/useGameUniverse';

interface UniverseFutureIndiaViewProps {
  language: LanguageCode;
  onOpenStudyFlowAi?: () => void;
}

type CosmosLayer = 'all' | 'universe' | 'solar' | 'isro' | 'global-sat';

interface CosmicObject {
  id: string;
  name: string;
  layer: Exclude<CosmosLayer, 'all'>;
  orbitType: string;
  altitudeOrDistance: string;
  agencyOrEpoch: string;
  launchVehicle: string;
  missionSummary: string;
  color: string;
  radiusNorm: number; // 0..1 normalized radial ring on canvas
  angleOffset: number; // radians
  angularSpeed: number; // rad/sec base
  sizePx: number;
}

const COSMIC_OBJECTS: CosmicObject[] = [
  // Solar System
  {
    id: 'sun',
    name: 'Sun (Sol)',
    layer: 'solar',
    orbitType: 'Galactic Core Orbit',
    altitudeOrDistance: '0 AU (Center · 149.6M km from Earth)',
    agencyOrEpoch: 'G-Type Main-Sequence Star · 4.6B yrs',
    launchVehicle: 'Nuclear Fusion (H → He)',
    missionSummary: 'Radiates solar energy driving Earth climate, photosynthesis, and all planetary orbits.',
    color: '#f59e0b',
    radiusNorm: 0,
    angleOffset: 0,
    angularSpeed: 0,
    sizePx: 18,
  },
  {
    id: 'mercury',
    name: 'Mercury',
    layer: 'solar',
    orbitType: 'Elliptical Solar Orbit (88d)',
    altitudeOrDistance: '0.39 AU (57.9M km)',
    agencyOrEpoch: 'Terrestrial Planet',
    launchVehicle: 'Visited by MESSENGER & BepiColombo',
    missionSummary: 'Closest and smallest planet with extreme day-night temperatures and iron-rich core.',
    color: '#94a3b8',
    radiusNorm: 0.14,
    angleOffset: 0.6,
    angularSpeed: 1.4,
    sizePx: 5,
  },
  {
    id: 'venus',
    name: 'Venus',
    layer: 'solar',
    orbitType: 'Circular Solar Orbit (225d)',
    altitudeOrDistance: '0.72 AU (108.2M km)',
    agencyOrEpoch: 'Terrestrial Planet',
    launchVehicle: 'Upcoming ISRO Shukrayaan-1 Target',
    missionSummary: 'Hottest planet due to dense CO₂ greenhouse atmosphere and retrograde rotation.',
    color: '#eab308',
    radiusNorm: 0.21,
    angleOffset: 2.1,
    angularSpeed: 1.0,
    sizePx: 7,
  },
  {
    id: 'earth',
    name: 'Earth',
    layer: 'solar',
    orbitType: 'Habitable Zone Orbit (365.25d)',
    altitudeOrDistance: '1.00 AU (149.6M km)',
    agencyOrEpoch: 'Terrestrial Planet + Moon',
    launchVehicle: 'Home of Human Spaceflight',
    missionSummary: 'Liquid water biosphere protected by geomagnetic field and nitrogen-oxygen atmosphere.',
    color: '#38bdf8',
    radiusNorm: 0.30,
    angleOffset: 3.4,
    angularSpeed: 0.78,
    sizePx: 8.5,
  },
  {
    id: 'moon',
    name: 'Moon (Luna)',
    layer: 'solar',
    orbitType: 'Earth Lunar Orbit (27.3d)',
    altitudeOrDistance: '384,400 km from Earth',
    agencyOrEpoch: 'Natural Satellite',
    launchVehicle: 'Chandrayaan-1/2/3 & Apollo',
    missionSummary: 'Water ice craters at the lunar south pole explored cleanly by ISRO Chandrayaan-3.',
    color: '#e2e8f0',
    radiusNorm: 0.34,
    angleOffset: 3.65,
    angularSpeed: 0.78,
    sizePx: 4,
  },
  {
    id: 'mars',
    name: 'Mars',
    layer: 'solar',
    orbitType: 'Solar Orbit (687d)',
    altitudeOrDistance: '1.52 AU (227.9M km)',
    agencyOrEpoch: 'Terrestrial Planet',
    launchVehicle: 'ISRO MOM, Perseverance, Curiosity',
    missionSummary: 'Home to Olympus Mons and Valles Marineris; primary candidate for future human habitats.',
    color: '#ef4444',
    radiusNorm: 0.42,
    angleOffset: 5.0,
    angularSpeed: 0.56,
    sizePx: 6.5,
  },
  {
    id: 'asteroid-belt',
    name: 'Main Asteroid Belt (Ceres)',
    layer: 'solar',
    orbitType: 'Interplanetary Belt',
    altitudeOrDistance: '2.2 – 3.2 AU',
    agencyOrEpoch: 'Dwarf Planet & Protoplanets',
    launchVehicle: 'NASA Dawn Mission',
    missionSummary: 'Rocky and metallic remnants from early solar system formation between Mars and Jupiter.',
    color: '#a8a29e',
    radiusNorm: 0.50,
    angleOffset: 1.2,
    angularSpeed: 0.42,
    sizePx: 4.5,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    layer: 'solar',
    orbitType: 'Outer Solar Orbit (11.86y)',
    altitudeOrDistance: '5.20 AU (778.5M km)',
    agencyOrEpoch: 'Gas Giant · 95 Moons',
    launchVehicle: 'Juno & Europa Clipper',
    missionSummary: 'Largest planet in our solar system with the Great Red Spot and icy ocean moon Europa.',
    color: '#fb923c',
    radiusNorm: 0.60,
    angleOffset: 4.1,
    angularSpeed: 0.30,
    sizePx: 13,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    layer: 'solar',
    orbitType: 'Outer Solar Orbit (29.4y)',
    altitudeOrDistance: '9.58 AU (1.43B km)',
    agencyOrEpoch: 'Ringed Gas Giant',
    launchVehicle: 'Cassini-Huygens',
    missionSummary: 'Famous for wide ice-and-rock rings and Titan, a moon with liquid methane lakes.',
    color: '#fde047',
    radiusNorm: 0.70,
    angleOffset: 0.9,
    angularSpeed: 0.22,
    sizePx: 11,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    layer: 'solar',
    orbitType: 'Outer Solar Orbit (84y)',
    altitudeOrDistance: '19.2 AU',
    agencyOrEpoch: 'Ice Giant (98 deg axial tilt)',
    launchVehicle: 'Voyager 2 Flyby',
    missionSummary: 'Rotates sideways with methane-tinted cyan cloud bands and faint vertical rings.',
    color: '#67e8f9',
    radiusNorm: 0.78,
    angleOffset: 2.7,
    angularSpeed: 0.16,
    sizePx: 8,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    layer: 'solar',
    orbitType: 'Outer Solar Orbit (164.8y)',
    altitudeOrDistance: '30.1 AU',
    agencyOrEpoch: 'Ice Giant · Supersonic Winds',
    launchVehicle: 'Voyager 2 Flyby',
    missionSummary: 'Farthest major planet with 2,100 km/h winds and cryovolcanic moon Triton.',
    color: '#3b82f6',
    radiusNorm: 0.85,
    angleOffset: 5.5,
    angularSpeed: 0.12,
    sizePx: 8,
  },
  {
    id: 'kuiper-belt',
    name: 'Kuiper Belt (Pluto)',
    layer: 'solar',
    orbitType: 'Trans-Neptunian Region',
    altitudeOrDistance: '30 – 50 AU',
    agencyOrEpoch: 'Dwarf Planet Zone',
    launchVehicle: 'New Horizons',
    missionSummary: 'Icy frontier holding dwarf planets Pluto, Eris, Haumea, and short-period comets.',
    color: '#cbd5e1',
    radiusNorm: 0.92,
    angleOffset: 3.8,
    angularSpeed: 0.09,
    sizePx: 4.5,
  },

  // ISRO & Indian Satellites
  {
    id: 'aryabhata',
    name: 'Aryabhata (1975)',
    layer: 'isro',
    orbitType: 'Low Earth Orbit (LEO)',
    altitudeOrDistance: '568 × 619 km',
    agencyOrEpoch: 'ISRO (India First Satellite)',
    launchVehicle: 'Kosmos-3M · Apr 19, 1975',
    missionSummary: 'India first satellite conducting X-ray astronomy, aeronomy, and solar physics.',
    color: '#f97316',
    radiusNorm: 0.27,
    angleOffset: 0.4,
    angularSpeed: 1.1,
    sizePx: 5.5,
  },
  {
    id: 'cartosat-3',
    name: 'Cartosat-3',
    layer: 'isro',
    orbitType: 'Sun-Synchronous Orbit (SSO)',
    altitudeOrDistance: '509 km',
    agencyOrEpoch: 'ISRO Earth Observation',
    launchVehicle: 'PSLV-C47',
    missionSummary: 'Ultra-high resolution 0.25m panchromatic imaging for urban mapping & disaster planning.',
    color: '#10b981',
    radiusNorm: 0.28,
    angleOffset: 1.7,
    angularSpeed: 1.05,
    sizePx: 5.5,
  },
  {
    id: 'eos-04',
    name: 'RISAT / EOS-04',
    layer: 'isro',
    orbitType: 'Sun-Synchronous Polar Orbit',
    altitudeOrDistance: '529 km',
    agencyOrEpoch: 'ISRO Radar Imaging',
    launchVehicle: 'PSLV-C52',
    missionSummary: 'C-band Synthetic Aperture Radar capturing all-weather flood, crop & forestry imagery.',
    color: '#14b8a6',
    radiusNorm: 0.31,
    angleOffset: 2.9,
    angularSpeed: 0.96,
    sizePx: 5.5,
  },
  {
    id: 'astrosat',
    name: 'AstroSat',
    layer: 'isro',
    orbitType: 'Near-Equatorial LEO',
    altitudeOrDistance: '650 km',
    agencyOrEpoch: 'ISRO Multi-Wavelength Observatory',
    launchVehicle: 'PSLV-C30',
    missionSummary: 'India first dedicated space observatory studying black holes & galaxies in UV and X-rays.',
    color: '#a855f7',
    radiusNorm: 0.33,
    angleOffset: 4.3,
    angularSpeed: 0.9,
    sizePx: 6,
  },
  {
    id: 'navic',
    name: 'NavIC (IRNSS Constellation)',
    layer: 'isro',
    orbitType: 'GEO + Inclined GSO (7 Satellites)',
    altitudeOrDistance: '36,000 km',
    agencyOrEpoch: 'ISRO Regional Navigation',
    launchVehicle: 'PSLV-XL & GSLV',
    missionSummary: 'India autonomous satellite navigation system covering India + 1,500 km radius cleanly.',
    color: '#f59e0b',
    radiusNorm: 0.48,
    angleOffset: 0.8,
    angularSpeed: 0.5,
    sizePx: 6.5,
  },
  {
    id: 'gsat-30',
    name: 'GSAT & INSAT-3DS',
    layer: 'isro',
    orbitType: 'Geostationary Orbit (GEO)',
    altitudeOrDistance: '35,786 km',
    agencyOrEpoch: 'ISRO Telecom & Weather',
    launchVehicle: 'GSLV-F14 / Ariane-5',
    missionSummary: 'Powers DTH broadcast, rural broadband, cyclone tracking, and meteorological forecasting.',
    color: '#0ea5e9',
    radiusNorm: 0.52,
    angleOffset: 3.1,
    angularSpeed: 0.45,
    sizePx: 6.5,
  },
  {
    id: 'chandrayaan-3',
    name: 'Chandrayaan-3 (Vikram & Pragyan)',
    layer: 'isro',
    orbitType: 'Lunar South Pole Landing',
    altitudeOrDistance: '384,400 km (Shiv Shakti Point)',
    agencyOrEpoch: 'ISRO Lunar Exploration (2023)',
    launchVehicle: 'LVM3-M4 (Bahubali)',
    missionSummary: 'Made India the 1st nation to soft-land near the lunar south pole and detect sulfur.',
    color: '#facc15',
    radiusNorm: 0.36,
    angleOffset: 5.4,
    angularSpeed: 0.78,
    sizePx: 6.5,
  },
  {
    id: 'mangalyaan',
    name: 'Mangalyaan (MOM)',
    layer: 'isro',
    orbitType: 'Areocentric Elliptical Mars Orbit',
    altitudeOrDistance: '228M km',
    agencyOrEpoch: 'ISRO Mars Orbiter Mission',
    launchVehicle: 'PSLV-C25',
    missionSummary: 'First Asian nation to reach Mars orbit and the 1st anywhere to succeed on maiden attempt.',
    color: '#fb7185',
    radiusNorm: 0.45,
    angleOffset: 4.8,
    angularSpeed: 0.55,
    sizePx: 6,
  },
  {
    id: 'aditya-l1',
    name: 'Aditya-L1',
    layer: 'isro',
    orbitType: 'Sun-Earth L1 Halo Orbit',
    altitudeOrDistance: '1.5M km toward Sun',
    agencyOrEpoch: 'ISRO Solar Observatory',
    launchVehicle: 'PSLV-C57',
    missionSummary: 'Continuously monitors solar flares, coronal mass ejections, and space weather storms.',
    color: '#fde047',
    radiusNorm: 0.24,
    angleOffset: 3.3,
    angularSpeed: 0.78,
    sizePx: 6.5,
  },
  {
    id: 'gaganyaan',
    name: 'Gaganyaan Orbital Program',
    layer: 'isro',
    orbitType: 'Low Earth Crew Orbit',
    altitudeOrDistance: '400 km',
    agencyOrEpoch: 'ISRO Human Spaceflight',
    launchVehicle: 'HLVM3 Human-Rated',
    missionSummary: 'India indigenous crewed mission preparing Vyomnauts and Bharatiya Antariksh Station.',
    color: '#34d399',
    radiusNorm: 0.29,
    angleOffset: 5.9,
    angularSpeed: 1.0,
    sizePx: 6,
  },

  // Global Satellites & Telescopes
  {
    id: 'iss',
    name: 'International Space Station (ISS)',
    layer: 'global-sat',
    orbitType: 'Low Earth Orbit (92 min/orbit)',
    altitudeOrDistance: '408 km',
    agencyOrEpoch: 'NASA · ESA · JAXA · CSA · Roscosmos',
    launchVehicle: 'Modular Orbit Assembly',
    missionSummary: 'Crewed microgravity research laboratory hosting physics, medicine & Earth observation.',
    color: '#38bdf8',
    radiusNorm: 0.26,
    angleOffset: 1.0,
    angularSpeed: 1.25,
    sizePx: 6.5,
  },
  {
    id: 'hubble',
    name: 'Hubble Space Telescope',
    layer: 'global-sat',
    orbitType: 'Low Earth Orbit',
    altitudeOrDistance: '540 km',
    agencyOrEpoch: 'NASA / ESA (1990–Present)',
    launchVehicle: 'Space Shuttle Discovery',
    missionSummary: 'Measured the universe expansion rate and captured Hubble Ultra Deep Field galaxies.',
    color: '#818cf8',
    radiusNorm: 0.30,
    angleOffset: 2.2,
    angularSpeed: 1.02,
    sizePx: 6,
  },
  {
    id: 'jwst',
    name: 'James Webb Space Telescope (JWST)',
    layer: 'global-sat',
    orbitType: 'Sun-Earth L2 Halo Orbit',
    altitudeOrDistance: '1.5M km away from Sun',
    agencyOrEpoch: 'NASA / ESA / CSA Infrared Telescope',
    launchVehicle: 'Ariane 5',
    missionSummary: '6.5m gold-coated mirror peering into the earliest galaxies & exoplanet atmospheres.',
    color: '#fbbf24',
    radiusNorm: 0.39,
    angleOffset: 3.9,
    angularSpeed: 0.65,
    sizePx: 7,
  },
  {
    id: 'gps',
    name: 'GPS Constellation',
    layer: 'global-sat',
    orbitType: 'Medium Earth Orbit (MEO · 31 sats)',
    altitudeOrDistance: '20,200 km',
    agencyOrEpoch: 'Global Positioning System',
    launchVehicle: 'Falcon 9 / Atlas / Delta',
    missionSummary: 'Provides nanosecond atomic clock trilateration for aviation, maps, and timing sync.',
    color: '#2dd4bf',
    radiusNorm: 0.46,
    angleOffset: 1.9,
    angularSpeed: 0.58,
    sizePx: 5.5,
  },
  {
    id: 'starlink',
    name: 'Starlink LEO Mesh',
    layer: 'global-sat',
    orbitType: 'Low Earth Shell Constellation',
    altitudeOrDistance: '550 km',
    agencyOrEpoch: 'Low-Latency Satellite Internet',
    launchVehicle: 'Falcon 9',
    missionSummary: 'Thousands of laser-linked LEO satellites delivering broadband to remote areas.',
    color: '#e2e8f0',
    radiusNorm: 0.27,
    angleOffset: 4.9,
    angularSpeed: 1.18,
    sizePx: 4.5,
  },
  {
    id: 'goes',
    name: 'GOES Weather Satellites',
    layer: 'global-sat',
    orbitType: 'Geostationary Orbit',
    altitudeOrDistance: '35,786 km',
    agencyOrEpoch: 'NOAA / NASA Weather',
    launchVehicle: 'Atlas V / Falcon Heavy',
    missionSummary: 'Tracks lightning, hurricanes, solar storms, and real-time atmospheric moisture.',
    color: '#60a5fa',
    radiusNorm: 0.54,
    angleOffset: 0.2,
    angularSpeed: 0.44,
    sizePx: 5.5,
  },
  {
    id: 'voyager-1',
    name: 'Voyager 1',
    layer: 'global-sat',
    orbitType: 'Interstellar Escape Trajectory',
    altitudeOrDistance: '165+ AU (24.7B km)',
    agencyOrEpoch: 'NASA Deep Space (1977)',
    launchVehicle: 'Titan IIIE',
    missionSummary: 'Farthest human-made spacecraft crossing the heliopause with the Golden Record.',
    color: '#f472b6',
    radiusNorm: 0.96,
    angleOffset: 0.5,
    angularSpeed: 0.08,
    sizePx: 6,
  },

  // Universe & Deep Space
  {
    id: 'milky-way',
    name: 'Milky Way Galaxy',
    layer: 'universe',
    orbitType: 'Barred Spiral Galaxy (200B+ Stars)',
    altitudeOrDistance: '105,700 light-years diameter',
    agencyOrEpoch: 'Local Group',
    launchVehicle: 'Cosmic Gravitational Structure',
    missionSummary: 'Our home galaxy containing the Orion Arm where the Solar System orbits every 230M years.',
    color: '#c084fc',
    radiusNorm: 0.80,
    angleOffset: 2.4,
    angularSpeed: 0.14,
    sizePx: 9,
  },
  {
    id: 'sgr-a',
    name: 'Sagittarius A* Black Hole',
    layer: 'universe',
    orbitType: 'Galactic Center Singularity',
    altitudeOrDistance: '26,670 light-years away',
    agencyOrEpoch: 'Event Horizon Telescope Target',
    launchVehicle: '4.3 Million Solar Masses',
    missionSummary: 'Supermassive black hole anchoring the Milky Way core, directly imaged in 2022.',
    color: '#f43f5e',
    radiusNorm: 0.88,
    angleOffset: 4.5,
    angularSpeed: 0.10,
    sizePx: 9.5,
  },
  {
    id: 'andromeda',
    name: 'Andromeda Galaxy (M31)',
    layer: 'universe',
    orbitType: 'Spiral Galaxy',
    altitudeOrDistance: '2.537 Million light-years',
    agencyOrEpoch: 'Local Group (~1 Trillion Stars)',
    launchVehicle: 'Observed by Hubble & JWST',
    missionSummary: 'Nearest major spiral galaxy approaching the Milky Way for a cosmic merger in 4.5B years.',
    color: '#a78bfa',
    radiusNorm: 0.95,
    angleOffset: 1.5,
    angularSpeed: 0.07,
    sizePx: 9,
  },
  {
    id: 'orion-nebula',
    name: 'Orion & Eagle Nebulae',
    layer: 'universe',
    orbitType: 'Stellar Nursery Clouds',
    altitudeOrDistance: '1,344 – 5,700 light-years',
    agencyOrEpoch: 'Pillars of Creation',
    launchVehicle: 'JWST NIRCam Deep Imaging',
    missionSummary: 'Giant ionized hydrogen clouds collapsing to ignite thousands of newborn protostars.',
    color: '#ec4899',
    radiusNorm: 0.75,
    angleOffset: 5.9,
    angularSpeed: 0.15,
    sizePx: 8,
  },
  {
    id: 'trappist-1e',
    name: 'TRAPPIST-1e & Kepler-452b',
    layer: 'universe',
    orbitType: 'Habitable-Zone Exoplanets',
    altitudeOrDistance: '40 – 1,800 light-years',
    agencyOrEpoch: 'Exoplanet Astrophysics',
    launchVehicle: 'Transit Spectroscopy',
    missionSummary: 'Earth-sized rocky exoplanets orbiting ultra-cool stars inside liquid-water zones.',
    color: '#22d3ee',
    radiusNorm: 0.89,
    angleOffset: 3.1,
    angularSpeed: 0.09,
    sizePx: 7.5,
  },
];

const FUTURE_INDIA_PILLARS = [
  {
    title: 'India Semiconductor Mission (ISM)',
    badge: 'VLSI & Fab',
    desc: 'Building domestic silicon fabrication plants in Dholera & Assam plus chip-design startups empowering AI hardware, EVs, and defense.',
  },
  {
    title: 'National Green Hydrogen Mission',
    badge: 'Clean Energy',
    desc: 'Scaling electrolyzers, solar-wind hybrids, and green ammonia for zero-carbon steel, maritime shipping, and energy independence.',
  },
  {
    title: 'Digital Public Infrastructure (UPI & ONDC)',
    badge: 'FinTech & AI',
    desc: 'Open interoperable protocols connecting 1.4B citizens—instant payments, DigiLocker academic credentials, and Bhashini language AI.',
  },
  {
    title: 'National Quantum & Space Vision 2047',
    badge: 'DeepTech',
    desc: 'Quantum key distribution, 1,000-qubit roadmaps, Bharatiya Antariksh Station by 2035, and Indian astronauts on the Moon by 2040.',
  },
];

const INDIAN_SCIENTISTS = [
  { name: 'Dr. Vikram Sarabhai', role: 'Father of Indian Space Program · Founded ISRO & PRL' },
  { name: 'Dr. A.P.J. Abdul Kalam', role: 'SLV-3 Project Director & Missile Man of India' },
  { name: 'Sir C.V. Raman', role: 'Nobel Prize (1930) · Raman Effect in Light Scattering' },
  { name: 'S. Chandrasekhar', role: 'Nobel Prize (1983) · Chandrasekhar Limit & White Dwarfs' },
  { name: 'Dr. Tessy Thomas', role: 'Missile Woman of India · Agni-IV & Agni-V Guidance' },
  { name: 'S. Somanath & P. Veeramuthuvel', role: 'LVM3 Architecture & Chandrayaan-3 South Pole Triumph' },
  { name: 'Dr. Homi J. Bhabha', role: 'Father of Indian Nuclear Science · TIFR & BARC' },
  { name: 'Janaki Ammal & Kalpana Chawla', role: 'Pioneers in Cytogenetics Botany & Orbital Spaceflight' },
];

const CODING_PRESETS = [
  {
    id: 'orbital',
    label: 'Orbital Velocity (Physics)',
    code: `// Compute circular orbital speed v = sqrt(GM / r) for LEO satellites
const G = 6.6743e-11;
const M_EARTH = 5.972e24;
const R_EARTH = 6371e3;

for (const altKm of [408, 550, 20200, 35786]) {
  const r = R_EARTH + altKm * 1000;
  const vKms = Math.sqrt((G * M_EARTH) / r) / 1000;
  console.log(\`Altitude \${altKm} km -> Speed: \${vKms.toFixed(2)} km/s\`);
}`,
  },
  {
    id: 'primes',
    label: 'Sieve of Eratosthenes (DSA)',
    code: `// Find all prime numbers up to N = 50
const N = 50;
const prime = Array(N + 1).fill(true);
prime[0] = prime[1] = false;
for (let p = 2; p * p <= N; p++) {
  if (prime[p]) {
    for (let i = p * p; i <= N; i += p) prime[i] = false;
  }
}
const result = [];
for (let i = 2; i <= N; i++) if (prime[i]) result.push(i);
console.log("Primes <= 50:", result.join(", "));`,
  },
  {
    id: 'fib',
    label: 'Fibonacci DP Sequence',
    code: `// Bottom-up Dynamic Programming Fibonacci
const dp = [0, 1];
for (let i = 2; i <= 12; i++) {
  dp[i] = dp[i - 1] + dp[i - 2];
}
console.log("First 13 Fibonacci numbers:", dp.join(" -> "));`,
  },
];

const CAREER_TRACKS = [
  {
    title: 'Aerospace & Space Systems Engineer',
    exams: 'JEE Advanced / GATE / IIST',
    skills: 'Orbital Mechanics, Propulsion, C++, Embedded RTOS, Control Systems',
  },
  {
    title: 'AI, Machine Learning & Quantum Researcher',
    exams: 'JEE / GATE CS / IISc / IIT AI',
    skills: 'Linear Algebra, PyTorch, Transformers, Distributed Systems, Ethics',
  },
  {
    title: 'Semiconductor & VLSI Architect',
    exams: 'GATE ECE / M.Tech VLSI',
    skills: 'Verilog/SystemVerilog, CMOS Physics, FPGA Prototyping, Timing Closure',
  },
  {
    title: 'Biotech & Medical Genomics',
    exams: 'NEET UG / IISER IAT / DBT-JRF',
    skills: 'Molecular Biology, CRISPR, Bioinformatics Python, Clinical Research',
  },
];

export function UniverseFutureIndiaView({
  language,
  onOpenStudyFlowAi,
}: UniverseFutureIndiaViewProps) {
  const {
    innovationPosts,
    createInnovationPost,
    toggleUpvoteInnovationPost,
    awardPoints,
  } = useFirebase();
  const { gameState, toggleSavedModel } = useGameUniverse();

  const [subTab, setSubTab] = useState<'observatory' | 'future-india' | 'coding' | 'innovation'>(
    'observatory'
  );
  const [viewMode3D, setViewMode3D] = useState<boolean>(true);
  const [threeSpaceModel, setThreeSpaceModel] = useState<ThreeModelId>('solar-system');
  const [layer, setLayer] = useState<CosmosLayer>('all');
  const [selectedId, setSelectedId] = useState<string>('chandrayaan-3');
  const [zoom, setZoom] = useState<number>(1.0);
  const [orbitSpeed, setOrbitSpeed] = useState<number>(1.0);
  const [orbitPlaying, setOrbitPlaying] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);
  const projectedRef = useRef<Array<{ id: string; x: number; y: number; hitR: number }>>([]);

  // AI Cosmic Explainer state
  const [cosmosQuestion, setCosmosQuestion] = useState('');
  const [cosmosLoading, setCosmosLoading] = useState(false);
  const [cosmosError, setCosmosError] = useState<string | null>(null);
  const [cosmosReply, setCosmosReply] = useState<{
    headline: string;
    overview: string;
    orbitalOrPhysicalFacts: string[];
    indianMissionConnection: string;
    funFact: string;
  } | null>(null);

  // Coding Sandbox state
  const [codeInput, setCodeInput] = useState(CODING_PRESETS[0].code);
  const [codeLogs, setCodeLogs] = useState<string[]>([]);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Innovation Corner state
  const [invTitle, setInvTitle] = useState('');
  const [invSubject, setInvSubject] = useState('Space & Robotics');
  const [invSummary, setInvSummary] = useState('');
  const [invBusy, setInvBusy] = useState(false);
  const [invErr, setInvErr] = useState<string | null>(null);

  const visibleObjects = useMemo(
    () => (layer === 'all' ? COSMIC_OBJECTS : COSMIC_OBJECTS.filter((o) => o.layer === layer)),
    [layer]
  );

  const selectedObj = useMemo(
    () => COSMIC_OBJECTS.find((o) => o.id === selectedId) || visibleObjects[0] || COSMIC_OBJECTS[0],
    [selectedId, visibleObjects]
  );

  useEffect(() => {
    setCosmosReply(null);
    setCosmosError(null);
  }, [selectedObj.id]);

  // Animated 2D Cosmic & Orbital Map Canvas
  useEffect(() => {
    if (subTab !== 'observatory') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (orbitPlaying) {
        timeRef.current += dt * orbitSpeed;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) * 0.45 * zoom;

      // Deep space backdrop
      const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#070b18');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Deterministic starfield
      for (let i = 0; i < 90; i++) {
        const sx = ((i * 197 + 43) % 997) / 997 * w;
        const sy = ((i * 313 + 71) % 991) / 991 * h;
        const alpha = 0.25 + ((i * 29) % 70) / 100;
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2);
      }

      // Orbit rings
      const uniqueRings = Array.from(
        new Set(visibleObjects.filter((o) => o.radiusNorm > 0).map((o) => o.radiusNorm))
      );
      uniqueRings.forEach((rn) => {
        ctx.beginPath();
        ctx.arc(cx, cy, rn * maxR, 0, Math.PI * 2);
        ctx.strokeStyle =
          rn >= 0.74
            ? 'rgba(167, 139, 250, 0.16)'
            : rn >= 0.44 && rn <= 0.56
            ? 'rgba(56, 189, 248, 0.18)'
            : 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      const hits: Array<{ id: string; x: number; y: number; hitR: number }> = [];

      visibleObjects.forEach((obj) => {
        const angle = obj.angleOffset + timeRef.current * obj.angularSpeed * 0.45;
        const r = obj.radiusNorm * maxR;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;

        // Glow for selected or Sun
        if (obj.id === selectedObj.id || obj.id === 'sun') {
          ctx.beginPath();
          ctx.arc(x, y, obj.sizePx + 7, 0, Math.PI * 2);
          ctx.fillStyle = obj.id === selectedObj.id ? 'rgba(56, 189, 248, 0.25)' : 'rgba(245, 158, 11, 0.28)';
          ctx.fill();
        }

        // Body marker
        ctx.beginPath();
        ctx.arc(x, y, obj.sizePx, 0, Math.PI * 2);
        ctx.fillStyle = obj.color;
        ctx.fill();

        if (obj.id === 'saturn') {
          ctx.beginPath();
          ctx.ellipse(x, y, obj.sizePx * 1.9, obj.sizePx * 0.55, -0.3, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        if (obj.id === selectedObj.id) {
          ctx.beginPath();
          ctx.arc(x, y, obj.sizePx + 4, 0, Math.PI * 2);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Label
        ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = obj.id === selectedObj.id ? '#7dd3fc' : 'rgba(241, 245, 249, 0.85)';
        ctx.fillText(obj.name.split(' (')[0], x + obj.sizePx + 5, y + 4);

        hits.push({ id: obj.id, x, y, hitR: Math.max(14, obj.sizePx + 8) });
      });

      projectedRef.current = hits;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [subTab, visibleObjects, selectedObj.id, zoom, orbitSpeed, orbitPlaying]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    let closest: { id: string; dist: number } | null = null;
    for (const item of projectedRef.current) {
      const d = Math.hypot(item.x - clickX, item.y - clickY);
      if (d <= item.hitR && (!closest || d < closest.dist)) {
        closest = { id: item.id, dist: d };
      }
    }
    if (closest) {
      setSelectedId(closest.id);
    }
  };

  const handleExplainCosmos = async () => {
    setCosmosLoading(true);
    setCosmosError(null);
    try {
      const resp = await fetch('/api/explain-cosmos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectName: selectedObj.name,
          category: selectedObj.layer,
          question: cosmosQuestion.trim() || undefined,
          targetLanguage: language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.headline) {
        throw new Error(data?.error || 'Could not load AI cosmic briefing.');
      }
      setCosmosReply(data);
    } catch (err) {
      setCosmosError(err instanceof Error ? err.message : 'Unable to reach Cosmic AI.');
    } finally {
      setCosmosLoading(false);
    }
  };

  const handleRunSandbox = () => {
    setCodeError(null);
    const logs: string[] = [];
    const sandboxConsole = {
      log: (...args: unknown[]) => {
        logs.push(
          args
            .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
            .join(' ')
        );
      },
    };
    try {
      const fn = new Function('console', `"use strict";\n${codeInput}`);
      fn(sandboxConsole);
      setCodeLogs(logs.length > 0 ? logs : ['(Program finished with no console output)']);
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : 'Syntax or runtime error');
    }
  };

  const handlePublishInvention = async (e: FormEvent) => {
    e.preventDefault();
    if (!invTitle.trim() || !invSummary.trim()) return;
    setInvBusy(true);
    setInvErr(null);
    try {
      await createInnovationPost({
        category: 'invention',
        title: invTitle.trim(),
        summary: invSummary.trim(),
        subject: invSubject,
      });
      setInvTitle('');
      setInvSummary('');
    } catch (err) {
      setInvErr(err instanceof Error ? err.message : 'Unable to submit invention.');
    } finally {
      setInvBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Universe and Future India Tabs"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {(
            [
              { id: 'observatory', label: 'Universe, Solar System & Satellites', Icon: Orbit },
              { id: 'future-india', label: 'Future India & ISRO Hub', Icon: Rocket },
              { id: 'coding', label: 'Coding, Robotics & Careers', Icon: Code2 },
              { id: 'innovation', label: 'Innovation Corner', Icon: Lightbulb },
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

        {onOpenStudyFlowAi && (
          <button
            type="button"
            onClick={onOpenStudyFlowAi}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 dark:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask StudyFlow AI</span>
          </button>
        )}
      </div>

      {/* TAB 1: UNIVERSE, SOLAR SYSTEM & ALL SATELLITES OBSERVATORY */}
      {subTab === 'observatory' && (
        <div className="space-y-6">
          {/* Layer Filters + Telemetry Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Layers', Icon: Globe2 },
                  { id: 'solar', label: 'Solar System', Icon: Orbit },
                  { id: 'isro', label: 'ISRO & Indian Satellites', Icon: Rocket },
                  { id: 'global-sat', label: 'Global Satellites & Telescopes', Icon: Satellite },
                  { id: 'universe', label: 'Universe & Deep Space', Icon: Atom },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayer(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    layer === id
                      ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <label className="inline-flex items-center gap-2">
                <ZoomIn className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>Zoom {zoom.toFixed(1)}x</span>
                <input
                  type="range"
                  min={0.6}
                  max={2.2}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-20 accent-blue-600"
                />
              </label>

              <label className="inline-flex items-center gap-2">
                <span>Speed {orbitSpeed.toFixed(1)}x</span>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.2}
                  value={orbitSpeed}
                  onChange={(e) => setOrbitSpeed(Number(e.target.value))}
                  className="w-20 accent-blue-600"
                />
              </label>

              <button
                type="button"
                onClick={() => setOrbitPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium whitespace-nowrap shrink-0"
              >
                {orbitPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{orbitPlaying ? 'Pause' : 'Resume'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: Interactive 3D Space Explorer or Satellite Radar + Quick Selector */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setViewMode3D(true)}
                    className={`px-3 py-1.5 rounded-md font-semibold ${
                      viewMode3D
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    3D Space Mode (Three.js)
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode3D(false)}
                    className={`px-3 py-1.5 rounded-md font-semibold ${
                      !viewMode3D
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Satellite & Telemetry Radar
                  </button>
                </div>

                {viewMode3D && (
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'solar-system', label: '3D Solar System' },
                        { id: 'black-hole', label: 'Black Hole' },
                        { id: 'space-station', label: 'Space Station' },
                        { id: 'earth-layers', label: 'Earth Core' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setThreeSpaceModel(m.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                          threeSpaceModel === m.id
                            ? 'bg-slate-900 text-sky-400 border-sky-500'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {viewMode3D ? (
                <ThreeModelViewport
                  modelId={threeSpaceModel}
                  heightClass="h-[440px]"
                  language={language}
                  isSaved={gameState.savedModels.includes(threeSpaceModel)}
                  onToggleSave={toggleSavedModel}
                  onEarnXp={(xp, meta) => awardPoints(xp, meta)}
                  onAskStudyFlowAi={onOpenStudyFlowAi}
                />
              ) : (
                <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-lg">
                  <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
                    <span>Click any planet, galaxy, ISRO probe, or satellite to inspect telemetry</span>
                    <span className="font-mono-tabular text-sky-400">{visibleObjects.length} Objects Tracked</span>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={760}
                    height={480}
                    onClick={handleCanvasClick}
                    className="w-full h-auto cursor-pointer block"
                  />
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Quick Catalog Selector ({visibleObjects.length})
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {visibleObjects.map((obj) => (
                    <button
                      key={obj.id}
                      type="button"
                      onClick={() => setSelectedId(obj.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition-colors whitespace-nowrap ${
                        selectedObj.id === obj.id
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                      }`}
                    >
                      {obj.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Telemetry Inspector + Live AI Cosmic & Satellite Explainer */}
            <div className="lg:col-span-5 space-y-4">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono-tabular uppercase tracking-wide text-blue-700 dark:text-sky-400">
                      {selectedObj.orbitType}
                    </p>
                    <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedObj.name}
                    </h2>
                  </div>
                  <span
                    className="w-4 h-4 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: selectedObj.color }}
                  />
                </div>

                <dl className="grid grid-cols-1 gap-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Altitude / Distance</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      {selectedObj.altitudeOrDistance}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Agency / Classification</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedObj.agencyOrEpoch}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Launch Vehicle / Observation</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedObj.launchVehicle}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedObj.missionSummary}
                </p>

                {/* AI Cosmic & Satellite Explainer */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                    <span>AI Cosmic & Satellite Deep-Dive</span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cosmosQuestion}
                      onChange={(e) => setCosmosQuestion(e.target.value)}
                      placeholder={`Ask anything about ${selectedObj.name.split(' (')[0]}...`}
                      className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      disabled={cosmosLoading}
                      onClick={handleExplainCosmos}
                      className="px-3.5 h-9 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {cosmosLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>Explain</span>
                    </button>
                  </div>

                  {cosmosError && <p className="text-xs text-red-600">{cosmosError}</p>}

                  {cosmosReply && (
                    <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800/60 space-y-2 text-xs">
                      <h3 className="font-semibold text-blue-900 dark:text-sky-300">
                        {cosmosReply.headline}
                      </h3>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                        {cosmosReply.overview}
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                        {cosmosReply.orbitalOrPhysicalFacts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                      <p className="text-emerald-800 dark:text-emerald-300 font-medium">
                        ISRO & India Connection: {cosmosReply.indianMissionConnection}
                      </p>
                      <p className="text-amber-800 dark:text-amber-300">
                        Fun Fact: {cosmosReply.funFact}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FUTURE INDIA HUB & ISRO SPACE CENTER */}
      {subTab === 'future-india' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FUTURE_INDIA_PILLARS.map((pillar) => (
              <article
                key={pillar.title}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2"
              >
                <p className="text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                  Future India Vision 2047 · {pillar.badge}
                </p>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  {pillar.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pillar.desc}
                </p>
              </article>
            ))}
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Rocket className="w-4 h-4 text-orange-600" />
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                ISRO Launch Vehicles & Indian Science Icons
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">PSLV (Workhorse)</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                  4-stage solid+liquid launcher behind Chandrayaan-1, MOM, Aditya-L1, and 104-satellite record.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">LVM3 (GSLV Mk-III)</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                  Cryogenic heavy lifter (CE-20) powering Chandrayaan-3, OneWeb & Human-Rated Gaganyaan.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">SSLV (Small Satellite)</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                  Launch-on-demand 3-stage solid vehicle for rapid 500 kg commercial & university LEO payloads.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {INDIAN_SCIENTISTS.map((sci) => (
                <div
                  key={sci.name}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{sci.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{sci.role}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: CODING, ROBOTICS & AI ACADEMY + CAREER EXPLORER */}
      {subTab === 'coding' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Interactive JavaScript Algorithm & Physics Sandbox
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleRunSandbox}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Code</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CODING_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCodeInput(preset.code);
                      setCodeLogs([]);
                      setCodeError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-sky-900/40"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={10}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                spellCheck={false}
                className="w-full p-3.5 rounded-xl bg-slate-950 text-sky-100 font-mono text-xs border border-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />

              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-1 min-h-[84px]">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">Console Output</p>
                {codeError ? (
                  <p className="text-rose-400">Error: {codeError}</p>
                ) : codeLogs.length === 0 ? (
                  <p className="text-slate-500">Click "Run Code" to execute safely in browser sandbox.</p>
                ) : (
                  codeLogs.map((line, idx) => (
                    <p key={idx} className="text-emerald-300">
                      {line}
                    </p>
                  ))
                )}
              </div>
            </section>

            {/* Robotics & Career Roadmaps */}
            <div className="lg:col-span-5 space-y-5">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Robotics & Embedded AI Path
                  </h2>
                </div>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <strong>1. Sensors & Microcontrollers:</strong> Ultrasonic distance, IMU gyroscopes, PWM servo control with Arduino & ESP32.
                  </li>
                  <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <strong>2. PID Control Loops:</strong> Keep line-follower rovers and quadcopters balanced in real time.
                  </li>
                  <li className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <strong>3. Edge Computer Vision:</strong> Run TinyML object detection directly on Raspberry Pi / Jetson boards.
                  </li>
                </ul>
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Career Explorer & Entrance Roadmaps
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {CAREER_TRACKS.map((track) => (
                    <div
                      key={track.title}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{track.title}</p>
                      <p className="text-blue-700 dark:text-sky-400 font-medium mt-0.5">
                        Path: {track.exams}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{track.skills}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INNOVATION CORNER & YOUNG INVENTORS CLUB */}
      {subTab === 'innovation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePublishInvention}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Young Inventors Club · Submit Idea
              </h2>
            </div>

            <input
              type="text"
              required
              value={invTitle}
              onChange={(e) => setInvTitle(e.target.value)}
              placeholder="Invention / Project Title"
              className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />

            <select
              value={invSubject}
              onChange={(e) => setInvSubject(e.target.value)}
              className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="Space & Robotics">Space & Robotics</option>
              <option value="Clean Energy & Climate">Clean Energy & Climate</option>
              <option value="AI & Rural Healthcare">AI & Rural Healthcare</option>
              <option value="Smart Agriculture">Smart Agriculture</option>
            </select>

            <textarea
              rows={4}
              required
              value={invSummary}
              onChange={(e) => setInvSummary(e.target.value)}
              placeholder="Describe the problem you solve, prototype parts, and impact..."
              className="w-full p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />

            {invErr && <p className="text-xs text-red-600">{invErr}</p>}

            <button
              type="submit"
              disabled={invBusy}
              className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{invBusy ? 'Publishing...' : 'Publish to Inventors Showcase (+20 XP)'}</span>
            </button>
          </form>

          <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-100 dark:border-slate-800">
              Student Inventions & STEM Prototypes ({innovationPosts.filter((p) => p.category === 'invention').length})
            </h2>

            {innovationPosts.filter((p) => p.category === 'invention').length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                No inventions posted yet. Be the first Young Inventor to showcase your STEM idea!
              </p>
            ) : (
              <div className="space-y-3">
                {innovationPosts
                  .filter((p) => p.category === 'invention')
                  .map((post) => (
                    <article
                      key={post.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{post.authorName}</span> ·{' '}
                          {post.subject} · {formatTimeAgo(post.createdAtMs)}
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleUpvoteInnovationPost(post.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:border-blue-500"
                        >
                          <ThumbsUp className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                          <span className="font-mono-tabular">{post.upvotesCount}</span>
                        </button>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {post.title}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {post.summary}
                      </p>
                    </article>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
