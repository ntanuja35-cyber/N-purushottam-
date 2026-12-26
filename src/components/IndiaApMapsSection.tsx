import React, { useMemo, useState } from 'react';
import { ExternalLink, Landmark, MapPin, Navigation, Search, Sparkles } from 'lucide-react';
import {
  ALL_AP_26_DISTRICTS,
  ApDistrictInfo,
  INDIA_STATES_UTS_MAP_DATA,
  IndiaStateMapItem,
} from '../data/indiaGovtData';

interface IndiaApMapsSectionProps {
  lang: 'en' | 'te';
  initialMode?: 'india' | 'ap';
  onAskAi?: (prompt: string) => void;
}

const REGION_COLORS: Record<ApDistrictInfo['region'], { fill: string; text: string }> = {
  'North Coastal Andhra': {
    fill: '#0D9488',
    text: 'text-teal-700 dark:text-teal-300',
  },
  'Coastal Andhra': {
    fill: '#1D4ED8',
    text: 'text-blue-700 dark:text-blue-300',
  },
  Rayalaseema: {
    fill: '#D97706',
    text: 'text-amber-700 dark:text-amber-300',
  },
};

export const IndiaApMapsSection: React.FC<IndiaApMapsSectionProps> = ({
  lang,
  initialMode = 'india',
  onAskAi,
}) => {
  const [mapMode, setMapMode] = useState<'india' | 'ap'>(initialMode);
  const [indiaFilter, setIndiaFilter] = useState<'all' | 'state' | 'ut'>('all');
  const [indiaQuery, setIndiaQuery] = useState('');
  const [selectedState, setSelectedState] = useState<IndiaStateMapItem>(
    () => INDIA_STATES_UTS_MAP_DATA.find((s) => s.code === 'AP') || INDIA_STATES_UTS_MAP_DATA[0]
  );

  const [apRegion, setApRegion] = useState<'all' | ApDistrictInfo['region']>('all');
  const [apQuery, setApQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<ApDistrictInfo>(
    () => ALL_AP_26_DISTRICTS.find((d) => d.id === 'guntur') || ALL_AP_26_DISTRICTS[0]
  );

  const filteredStates = useMemo(() => {
    const q = indiaQuery.trim().toLowerCase();
    return INDIA_STATES_UTS_MAP_DATA.filter((item) => {
      if (indiaFilter !== 'all' && item.type !== indiaFilter) return false;
      if (!q) return true;
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameTe.toLowerCase().includes(q) ||
        item.capital.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }, [indiaFilter, indiaQuery]);

  const filteredDistricts = useMemo(() => {
    const q = apQuery.trim().toLowerCase();
    return ALL_AP_26_DISTRICTS.filter((d) => {
      if (apRegion !== 'all' && d.region !== apRegion) return false;
      if (!q) return true;
      return (
        d.nameEn.toLowerCase().includes(q) ||
        d.nameTe.toLowerCase().includes(q) ||
        d.hqEn.toLowerCase().includes(q)
      );
    });
  }, [apRegion, apQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-slate-700 pb-3">
        <div>
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {lang === 'te'
              ? 'ఇంటరాక్టివ్ భారతదేశం & ఆంధ్రప్రదేశ్ మ్యాప్‌లు'
              : 'Interactive India & Andhra Pradesh Administrative Maps'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {lang === 'te'
              ? 'ఏదైనా రాష్ట్రం లేదా ఆంధ్రప్రదేశ్ జిల్లాపై క్లిక్ చేసి రాజధాని, శాసనసభ & పరిపాలన వివరాలు చూడండి.'
              : 'Select any State, Union Territory, or AP District to inspect its administrative headquarters and constitutional details.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-100/80 dark:bg-slate-800/80 p-1">
          <button
            type="button"
            onClick={() => setMapMode('india')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mapMode === 'india'
                ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'te' ? 'భారతదేశం (28 రాష్ట్రాలు · 8 UT)' : 'India Map (28 States · 8 UTs)'}
          </button>
          <button
            type="button"
            onClick={() => setMapMode('ap')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              mapMode === 'ap'
                ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'te' ? 'ఆంధ్రప్రదేశ్ (26 జిల్లాలు)' : 'Andhra Pradesh (26 Districts)'}
          </button>
        </div>
      </div>

      {mapMode === 'india' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive India SVG Canvas */}
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-700 bg-gradient-to-br from-amber-50/60 via-white to-emerald-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-600 inline-block" />
                  {lang === 'te' ? 'రాష్ట్రం (28)' : 'States (28)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block" />
                  {lang === 'te' ? 'కేంద్రపాలిత ప్రాంతం (8)' : 'Union Territories (8)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-700 inline-block" />
                  {lang === 'te' ? 'ఎంచుకున్నది' : 'Selected'}
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px]">
                {(['all', 'state', 'ut'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setIndiaFilter(mode)}
                    className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors ${
                      indiaFilter === mode
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {mode === 'all'
                      ? lang === 'te'
                        ? 'అన్నీ'
                        : 'All'
                      : mode === 'state'
                      ? lang === 'te'
                        ? 'రాష్ట్రాలు'
                        : 'States'
                      : 'UTs'}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full overflow-hidden rounded-xl bg-sky-50/60 dark:bg-slate-950/60 border border-stone-200/80 dark:border-slate-800">
              <svg
                viewBox="0 0 540 500"
                className="w-full h-auto max-h-[430px] select-none"
                role="img"
                aria-label="Interactive Administrative Map of India"
              >
                {/* Stylized India Mainland Silhouette */}
                <path
                  d="M 195 36 L 245 48 L 266 78 L 244 102 L 268 128 L 300 156 L 368 164 L 392 146 L 442 132 L 494 148 L 492 194 L 466 248 L 434 242 L 414 214 L 388 228 L 366 266 L 326 306 L 278 346 L 254 398 L 222 468 L 194 474 L 166 426 L 146 356 L 128 292 L 90 258 L 116 226 L 112 184 L 154 142 L 166 96 L 166 56 Z"
                  fill="currentColor"
                  className="text-amber-100/70 dark:text-slate-800/90 stroke-amber-700/40 dark:stroke-slate-600"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Sri Vijaya Puram (Andaman & Nicobar) & Lakshadweep guide outlines */}
                <ellipse
                  cx="434"
                  cy="416"
                  rx="16"
                  ry="32"
                  className="fill-emerald-100/50 dark:fill-slate-800/60 stroke-emerald-700/40"
                  strokeDasharray="3 3"
                />
                <ellipse
                  cx="108"
                  cy="438"
                  rx="16"
                  ry="20"
                  className="fill-emerald-100/50 dark:fill-slate-800/60 stroke-emerald-700/40"
                  strokeDasharray="3 3"
                />

                {filteredStates.map((st) => {
                  const isSelected = selectedState.code === st.code;
                  const fill = isSelected
                    ? '#1D4ED8'
                    : st.type === 'ut'
                    ? '#047857'
                    : '#D97706';
                  return (
                    <g
                      key={st.code}
                      className="cursor-pointer group"
                      onClick={() => setSelectedState(st)}
                    >
                      {isSelected && (
                        <circle
                          cx={st.svgX}
                          cy={st.svgY}
                          r={16}
                          fill={fill}
                          opacity={0.2}
                        />
                      )}
                      <circle
                        cx={st.svgX}
                        cy={st.svgY}
                        r={isSelected ? 10 : 7.5}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={isSelected ? 2.5 : 1.5}
                      />
                      <text
                        x={st.svgX}
                        y={st.svgY - 11}
                        textAnchor="middle"
                        className={`text-[9px] font-bold pointer-events-none ${
                          isSelected
                            ? 'fill-blue-900 dark:fill-amber-300'
                            : 'fill-slate-700 dark:fill-slate-300'
                        }`}
                      >
                        {st.code}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right Panel: Search + Selected State Card */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    {selectedState.type === 'ut'
                      ? lang === 'te'
                        ? 'కేంద్రపాలిత ప్రాంతం (UT)'
                        : 'Union Territory'
                      : lang === 'te'
                      ? 'భారతీయ రాష్ట్రం'
                      : 'State of India'}{' '}
                    · {selectedState.code}
                  </span>
                  <h4 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {lang === 'te' ? selectedState.nameTe : selectedState.nameEn}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? selectedState.nameEn : selectedState.nameTe}
                  </p>
                </div>
                <Landmark className="h-5 w-5 text-blue-700 dark:text-amber-400 shrink-0 mt-1" />
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs pt-2 border-t border-stone-100 dark:border-slate-800">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? 'రాజధాని:' : 'Capital:'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {selectedState.capital}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? 'శాసన వ్యవస్థ:' : 'Legislature:'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {selectedState.legislature}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? 'హైకోర్టు:' : 'High Court:'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {selectedState.highCourt}
                  </span>
                </div>
              </div>

              {onAskAi && (
                <button
                  type="button"
                  onClick={() =>
                    onAskAi(
                      lang === 'te'
                        ? `${selectedState.nameEn} రాష్ట్ర పరిపాలన, గవర్నర్/శాసనసభ విధానం గురించి వివరించండి.`
                        : `Explain the constitutional administration, legislature, and governance structure of ${selectedState.nameEn} (${selectedState.capital}).`
                    )
                  }
                  className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold py-2 px-3 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === 'te'
                    ? `${selectedState.nameTe} గురించి AIని అడగండి`
                    : `Ask AI Tutor about ${selectedState.nameEn}`}
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex-1 flex flex-col">
              <div className="relative mb-2">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={indiaQuery}
                  onChange={(e) => setIndiaQuery(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'రాష్ట్రం లేదా రాజధానిని వెతకండి...'
                      : 'Search 28 States & 8 UTs or capital...'
                  }
                  className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {filteredStates.map((st) => {
                  const active = selectedState.code === st.code;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => setSelectedState(st)}
                      className={`text-left px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 text-blue-900 dark:text-blue-100 font-semibold'
                          : 'border-stone-100 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="truncate">{lang === 'te' ? st.nameTe : st.nameEn}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {st.capital}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Andhra Pradesh 26-District Map */}
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-700 bg-gradient-to-br from-emerald-50/50 via-white to-amber-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600 inline-block" />
                  {lang === 'te' ? 'ఉత్తరాంధ్ర' : 'North Coastal'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-700 inline-block" />
                  {lang === 'te' ? 'కోస్తాంధ్ర' : 'Coastal Andhra'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-600 inline-block" />
                  {lang === 'te' ? 'రాయలసీమ' : 'Rayalaseema'}
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px]">
                {(['all', 'North Coastal Andhra', 'Coastal Andhra', 'Rayalaseema'] as const).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setApRegion(reg)}
                    className={`px-2 py-1 rounded-md font-medium transition-colors ${
                      apRegion === reg
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {reg === 'all'
                      ? lang === 'te'
                        ? 'అన్ని (26)'
                        : 'All (26)'
                      : reg === 'North Coastal Andhra'
                      ? lang === 'te'
                        ? 'ఉత్తరాంధ్ర'
                        : 'North'
                      : reg === 'Coastal Andhra'
                      ? lang === 'te'
                        ? 'కోస్తా'
                        : 'Coastal'
                      : lang === 'te'
                      ? 'సీమ'
                      : 'Seema'}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full overflow-hidden rounded-xl bg-teal-50/40 dark:bg-slate-950/60 border border-stone-200/80 dark:border-slate-800">
              <svg
                viewBox="0 0 530 475"
                className="w-full h-auto max-h-[430px] select-none"
                role="img"
                aria-label="Interactive 26 Districts Map of Andhra Pradesh"
              >
                {/* Stylized Andhra Pradesh Coastline + Rayalaseema Arc Silhouette */}
                <path
                  d="M 488 54 L 448 44 L 392 54 L 352 98 L 320 146 L 268 182 L 210 212 L 146 244 L 84 268 L 62 324 L 78 398 L 136 446 L 204 446 L 228 408 L 224 350 L 258 300 L 296 266 L 354 244 L 394 188 L 442 138 L 494 82 Z"
                  fill="currentColor"
                  className="text-emerald-100/70 dark:text-slate-800/90 stroke-emerald-700/40 dark:stroke-slate-600"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* Bay of Bengal Label */}
                <text
                  x="388"
                  y="328"
                  className="text-[11px] font-semibold italic fill-sky-700/70 dark:fill-sky-400/50 pointer-events-none"
                >
                  {lang === 'te' ? 'బంగాళాఖాతం' : 'Bay of Bengal'}
                </text>

                {filteredDistricts.map((dist, idx) => {
                  const isSelected = selectedDistrict.id === dist.id;
                  const fill = isSelected ? '#DC2626' : REGION_COLORS[dist.region].fill;
                  return (
                    <g
                      key={dist.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedDistrict(dist)}
                    >
                      {isSelected && (
                        <circle
                          cx={dist.svgX}
                          cy={dist.svgY}
                          r={16}
                          fill={fill}
                          opacity={0.22}
                        />
                      )}
                      <circle
                        cx={dist.svgX}
                        cy={dist.svgY}
                        r={isSelected ? 10 : 7.5}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={isSelected ? 2.5 : 1.5}
                      />
                      <text
                        x={dist.svgX}
                        y={dist.svgY - 10}
                        textAnchor="middle"
                        className={`text-[8.5px] font-bold pointer-events-none ${
                          isSelected
                            ? 'fill-rose-700 dark:fill-amber-300'
                            : 'fill-slate-700 dark:fill-slate-300'
                        }`}
                      >
                        {idx + 1}. {dist.nameEn.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right Panel: Selected AP District + 26 District Selector */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      REGION_COLORS[selectedDistrict.region].text
                    }`}
                  >
                    {selectedDistrict.region}
                  </span>
                  <h4 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {lang === 'te' ? selectedDistrict.nameTe : selectedDistrict.nameEn}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? selectedDistrict.nameEn : selectedDistrict.nameTe}
                  </p>
                </div>
                <MapPin className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-1" />
              </div>

              <div className="text-xs space-y-1.5 pt-2 border-t border-stone-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'te' ? 'జిల్లా కేంద్రం (HQ):' : 'District HQ:'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {lang === 'te' ? selectedDistrict.hqTe : selectedDistrict.hqEn}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                  {lang === 'te' ? selectedDistrict.factsTe : selectedDistrict.factsEn}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  {lang === 'te'
                    ? 'పరిపాలన: జిల్లా కలెక్టర్ & DM · జిల్లా ఎస్పీ · DEO & MEO విద్యా పర్యవేక్షణ · RDO & తహసీల్దార్ రెవెన్యూ డివిజన్లు.'
                    : 'Admin Structure: District Collector & DM · District SP · DEO & MEO Education Wing · RDO & Tahsildar Mandals.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={selectedDistrict.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {lang === 'te' ? 'అధికారిక జిల్లా పోర్టల్' : 'Official District Portal'}
                </a>
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskAi(
                        lang === 'te'
                          ? `${selectedDistrict.nameEn} జిల్లా పరిపాలన, ప్రధాన ప్రాంతాలు మరియు విద్యా/రెవెన్యూ వ్యవస్థ గురించి చెప్పండి.`
                          : `Tell me about the history, key landmarks, and district administration of ${selectedDistrict.nameEn} district in Andhra Pradesh.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {lang === 'te' ? 'AIని అడగండి' : 'Ask AI Tutor'}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex-1 flex flex-col">
              <div className="relative mb-2">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={apQuery}
                  onChange={(e) => setApQuery(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? '26 జిల్లాలలో వెతకండి...'
                      : 'Search all 26 Andhra Pradesh districts...'
                  }
                  className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {filteredDistricts.map((dist) => {
                  const active = selectedDistrict.id === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => setSelectedDistrict(dist)}
                      className={`text-left px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-semibold'
                          : 'border-stone-100 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="truncate">{lang === 'te' ? dist.nameTe : dist.nameEn}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        HQ: {lang === 'te' ? dist.hqTe : dist.hqEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
