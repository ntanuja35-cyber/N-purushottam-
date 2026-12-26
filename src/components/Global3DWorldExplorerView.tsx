import React, { useState, useMemo } from 'react';
import {
  Globe,
  Compass,
  Search,
  BookOpen,
  Award,
  Coins,
  Sparkles,
  Bot,
  Send,
  MapPin,
  Flag,
  Users,
  DollarSign,
  Building2,
  TreePine,
  Volume2,
  ChevronRight,
  Star,
  CheckCircle2,
  RotateCw
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';

interface Global3DWorldExplorerViewProps {
  language: LanguageCode;
  onAwardXpAndCoins: (xp: number, coins: number) => void;
}

interface CountryData {
  id: string;
  name: string;
  continent: 'Asia' | 'Europe' | 'Africa' | 'North America' | 'South America' | 'Oceania';
  capital: string;
  population: string;
  languages: string;
  currency: string;
  area: string;
  animal: string;
  flower: string;
  anthem: string;
  flagEmoji: string;
  touristSpots: string[];
  facts: string[];
  lat: number;
  lng: number;
}

const COUNTRIES_DATABASE: CountryData[] = [
  {
    id: 'india',
    name: 'India',
    continent: 'Asia',
    capital: 'New Delhi',
    population: '1.43 Billion',
    languages: 'Hindi, English, 22 Scheduled Languages',
    currency: 'Indian Rupee (INR)',
    area: '3.287 million km²',
    animal: 'Bengal Tiger',
    flower: 'Lotus',
    anthem: 'Jana Gana Mana',
    flagEmoji: '🇮🇳',
    touristSpots: ['Taj Mahal', 'Jaipur Pink City', 'Kerala Backwaters', 'Varanasi Ghats', 'Himalayas'],
    facts: ['Origin of Chess (Chaturanga)', 'Invented the number zero (Aryabhatta)', 'Largest democracy in the world'],
    lat: 20.5937,
    lng: 78.9629,
  },
  {
    id: 'usa',
    name: 'United States',
    continent: 'North America',
    capital: 'Washington, D.C.',
    population: '333 Million',
    languages: 'English (De facto)',
    currency: 'US Dollar (USD)',
    area: '9.834 million km²',
    animal: 'Bald Eagle',
    flower: 'Rose',
    anthem: 'The Star-Spangled Banner',
    flagEmoji: '🇺🇸',
    touristSpots: ['Statue of Liberty', 'Grand Canyon', 'Yellowstone', 'Yellowstone', 'Disney World'],
    facts: ['First country to land a man on the Moon', 'Home to Silicon Valley', '50 states'],
    lat: 37.0902,
    lng: -95.7129,
  },
  {
    id: 'japan',
    name: 'Japan',
    continent: 'Asia',
    capital: 'Tokyo',
    population: '125 Million',
    languages: 'Japanese',
    currency: 'Japanese Yen (JPY)',
    area: '377,975 km²',
    animal: 'Green Pheasant',
    flower: 'Cherry Blossom (Sakura)',
    anthem: 'Kimigayo',
    flagEmoji: '🇯🇵',
    touristSpots: ['Mount Fuji', 'Kyoto Temples', 'Tokyo Skytree', 'Osaka Castle'],
    facts: ['Made of over 6,800 islands', 'World leader in robotics & bullet trains', 'Famous for cherry blossoms'],
    lat: 36.2048,
    lng: 138.2529,
  },
  {
    id: 'france',
    name: 'France',
    continent: 'Europe',
    capital: 'Paris',
    population: '68 Million',
    languages: 'French',
    currency: 'Euro (EUR)',
    area: '551,695 km²',
    animal: 'Gallic Rooster',
    flower: 'Iris',
    anthem: 'La Marseillaise',
    flagEmoji: '🇫🇷',
    touristSpots: ['Eiffel Tower', 'Louvre Museum', 'Palace of Versailles', 'Nice Riviera'],
    facts: ['Most visited country in the world', 'Famous for fine cuisine and wines', 'Birthplace of cinema'],
    lat: 46.6034,
    lng: 1.8883,
  },
  {
    id: 'brazil',
    name: 'Brazil',
    continent: 'South America',
    capital: 'Brasília',
    population: '215 Million',
    languages: 'Portuguese',
    currency: 'Brazilian Real (BRL)',
    area: '8.515 million km²',
    animal: 'Jaguar',
    flower: 'Ipê-amarelo',
    anthem: 'Hino Nacional Brasileiro',
    flagEmoji: '🇧🇷',
    touristSpots: ['Christ the Redeemer', 'Amazon Rainforest', 'Iguazu Falls', 'Copacabana Beach'],
    facts: ['Home to the Amazon Rainforest (lungs of Earth)', 'Won 5 FIFA World Cups', 'Largest country in South America'],
    lat: -14.2350,
    lng: -51.9253,
  },
  {
    id: 'australia',
    name: 'Australia',
    continent: 'Oceania',
    capital: 'Canberra',
    population: '26 Million',
    languages: 'English',
    currency: 'Australian Dollar (AUD)',
    area: '7.692 million km²',
    animal: 'Red Kangaroo',
    flower: 'Golden Wattle',
    anthem: 'Advance Australia Fair',
    flagEmoji: '🇦🇺',
    touristSpots: ['Sydney Opera House', 'Great Barrier Reef', 'Uluru', 'Great Ocean Road'],
    facts: ['Both a country and a continent', 'Home to unique marsupials like koalas & kangaroos', 'Great Barrier Reef is visible from space'],
    lat: -25.2744,
    lng: 133.7751,
  },
  {
    id: 'egypt',
    name: 'Egypt',
    continent: 'Africa',
    capital: 'Cairo',
    population: '110 Million',
    languages: 'Arabic',
    currency: 'Egyptian Pound (EGP)',
    area: '1.01 million km²',
    animal: 'Steppe Eagle',
    flower: 'Egyptian Lotus',
    anthem: 'Bilady, Bilady, Bilady',
    flagEmoji: '🇪🇬',
    touristSpots: ['Giza Pyramids & Sphinx', 'Valley of the Kings', 'Nile River Cruise', 'Luxor Temple'],
    facts: ['Home to one of the oldest ancient civilizations', 'Built the Great Pyramids over 4,500 years ago', 'Connected Africa and Asia via Sinai'],
    lat: 26.8206,
    lng: 30.8025,
  }
];

export const Global3DWorldExplorerView: React.FC<Global3DWorldExplorerViewProps> = ({
  language,
  onAwardXpAndCoins,
}) => {
  const [selectedContinent, setSelectedContinent] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCountry, setSelectedCountry] = useState<CountryData>(COUNTRIES_DATABASE[0]);
  const [activeTab, setActiveTab] = useState<'explore' | 'quiz' | 'ai'>('explore');

  // AI Chat state
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiChatLog, setAiChatLog] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    { sender: 'ai', text: `Namaste! I am your AI Geography Professor. Ask me anything about ${selectedCountry.name} or world geography!` }
  ]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(false);

  const filteredCountries = useMemo(() => {
    return COUNTRIES_DATABASE.filter((c) => {
      const matchCont = selectedContinent === 'All' || c.continent === selectedContinent;
      const matchSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.capital.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCont && matchSearch;
    });
  }, [selectedContinent, searchQuery]);

  const handleAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const q = aiPrompt.trim();
    setAiChatLog((prev) => [...prev, { sender: 'user', text: q }]);
    setAiPrompt('');
    setIsAiLoading(true);

    setTimeout(() => {
      let reply = `That is a fascinating question about ${selectedCountry.name}! With a population of ${selectedCountry.population} and capital at ${selectedCountry.capital}, its geography and culture play a pivotal role in ${selectedCountry.continent}.`;
      if (q.toLowerCase().includes('compare') || q.toLowerCase().includes('vs')) {
        reply = `Comparing ${selectedCountry.name} with other nations reveals incredible diversity in climate, languages (${selectedCountry.languages}), and economic landscapes.`;
      } else if (q.toLowerCase().includes('food') || q.toLowerCase().includes('culture')) {
        reply = `The traditions and heritage of ${selectedCountry.name} are deeply rooted in centuries of history, renowned worldwide for landmarks like ${selectedCountry.touristSpots[0]}.`;
      }
      setAiChatLog((prev) => [...prev, { sender: 'ai', text: reply }]);
      setIsAiLoading(false);
    }, 800);
  };

  const quizQuestions = [
    { q: `What is the capital of ${selectedCountry.name}?`, options: [selectedCountry.capital, 'Paris', 'Tokyo', 'London'].sort(() => Math.random() - 0.5), correct: selectedCountry.capital },
    { q: `Which continent is ${selectedCountry.name} located in?`, options: [selectedCountry.continent, 'Antarctica', 'Europe', 'Asia'].sort(() => Math.random() - 0.5), correct: selectedCountry.continent },
    { q: `What is the national animal of ${selectedCountry.name}?`, options: [selectedCountry.animal, 'Lion', 'Elephant', 'Wolf'].sort(() => Math.random() - 0.5), correct: selectedCountry.animal },
  ];

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 flex flex-col min-h-screen font-sans">
      
      {/* Top Banner & Sub-nav */}
      <header className="px-6 py-4 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-900/40 text-white">
            <Globe className="w-6 h-6 animate-spin duration-10000" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-white tracking-wide">
              Global 3D World Explorer & AI Atlas
            </h1>
            <p className="text-xs text-slate-400">
              Explore 195+ countries, 3D flags, capitals, landmarks & AI geography masterclasses
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          {[
            { id: 'explore', label: '3D Globe & Atlas', icon: Globe },
            { id: 'quiz', label: 'Geography Quizzes', icon: Award },
            { id: 'ai', label: 'AI Geography Professor', icon: Bot },
          ].map((tab) => {
            const IconComp = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content View */}
      <div className="flex-1 max-w-[1400px] w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {activeTab === 'explore' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
            
            {/* Left Column: 3D Globe Mock & Continent Filters */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 rounded-3xl border border-slate-800 p-6 shadow-2xl relative overflow-hidden flex flex-col items-center justify-center min-h-[380px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(16,185,129,0.15),rgba(0,0,0,0))] pointer-events-none" />
                
                {/* 3D Rotating Globe Visual Simulation */}
                <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-gradient-to-tr from-blue-900 via-emerald-900 to-slate-950 border-4 border-emerald-500/40 shadow-2xl flex items-center justify-center overflow-hidden animate-[spin_30s_linear_infinite]">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.2),transparent_60%)]" />
                  <div className="text-center text-white/90 z-10 p-4">
                    <span className="text-6xl">{selectedCountry.flagEmoji}</span>
                    <p className="text-sm font-display font-bold mt-2">{selectedCountry.name}</p>
                    <p className="text-[10px] text-emerald-300 font-mono-tabular">LAT {selectedCountry.lat} · LNG {selectedCountry.lng}</p>
                  </div>
                </div>

                <div className="mt-4 text-center z-10">
                  <p className="text-xs text-slate-400">Click any country below to inspect 3D maps & data</p>
                </div>
              </div>

              {/* Continent Filter & Search */}
              <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl space-y-3">
                <div className="flex items-center gap-2 bg-slate-950 h-10 px-3 rounded-xl border border-slate-800">
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 195+ countries..."
                    className="w-full bg-transparent text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'].map((cont) => (
                    <button
                      key={cont}
                      type="button"
                      onClick={() => setSelectedContinent(cont)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        selectedContinent === cont
                          ? 'bg-emerald-600 text-white shadow'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {cont}
                    </button>
                  ))}
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {filteredCountries.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCountry(c)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        selectedCountry.id === c.id
                          ? 'bg-emerald-600/20 border-emerald-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-base">{c.flagEmoji}</span>
                        {c.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-tabular">{c.continent}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Detailed Country Information Card */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-2xl flex flex-col gap-6">
                
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-4">
                    <span className="text-5xl sm:text-6xl">{selectedCountry.flagEmoji}</span>
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
                        {selectedCountry.name}
                      </h2>
                      <p className="text-xs text-emerald-400 font-medium">
                        Continent: {selectedCountry.continent} · Capital: {selectedCountry.capital}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAwardXpAndCoins(50, 20);
                      alert(`Successfully mastered ${selectedCountry.name}! +50 XP & +20 Coins awarded.`);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg flex items-center gap-2"
                  >
                    <Award className="w-4 h-4" /> Master Country
                  </button>
                </div>

                {/* Grid Details */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Population', val: selectedCountry.population, icon: Users },
                    { label: 'Capital', val: selectedCountry.capital, icon: Building2 },
                    { label: 'Official Language', val: selectedCountry.languages, icon: BookOpen },
                    { label: 'Currency', val: selectedCountry.currency, icon: DollarSign },
                    { label: 'Total Area', val: selectedCountry.area, icon: Globe },
                    { label: 'National Animal', val: selectedCountry.animal, icon: TreePine },
                  ].map((item, idx) => {
                    const IconComp = item.icon;
                    return (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                        <span className="text-slate-400 text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                          <IconComp className="w-3.5 h-3.5 text-emerald-400" /> {item.label}
                        </span>
                        <p className="text-xs font-bold text-white truncate">{item.val}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Tourist Attractions & Facts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-rose-500" /> Famous Tourist Attractions
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {selectedCountry.touristSpots.map((spot, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {spot}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" /> Interesting Facts
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {selectedCountry.facts.map((fact, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {fact}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="max-w-2xl mx-auto w-full bg-slate-900/90 rounded-3xl border border-slate-800 p-8 shadow-2xl flex flex-col gap-6 text-center">
            <h2 className="text-xl font-display font-bold text-white">Global Geography & Flag Quiz</h2>
            <p className="text-xs text-slate-400">Test your knowledge across 195 countries to earn XP & Coins!</p>

            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">Question {quizIdx + 1} of 3</span>
              <h3 className="text-lg font-display font-bold text-white mt-2">
                {quizQuestions[quizIdx % quizQuestions.length].q}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quizQuestions[quizIdx % quizQuestions.length].options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const isCorrect = opt === quizQuestions[quizIdx % quizQuestions.length].correct;
                    if (isCorrect) setQuizScore((s) => s + 25);
                    if (quizIdx < 2) {
                      setQuizIdx((idx) => idx + 1);
                    } else {
                      setQuizAnswered(true);
                      onAwardXpAndCoins(100, 40);
                    }
                  }}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500 hover:bg-emerald-600/10 text-white text-sm font-semibold transition-all shadow"
                >
                  {opt}
                </button>
              ))}
            </div>
            {quizAnswered && (
              <div className="p-4 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/40">
                Quiz completed! Score: {quizScore} pts · +100 XP & +40 Coins awarded!
              </div>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="max-w-3xl mx-auto w-full bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-2xl flex flex-col h-[520px]">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">AI Geography Professor</h3>
                <p className="text-[10px] text-slate-400">Ask any question about world cultures, borders, and history</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-2">
              {aiChatLog.map((msg, i) => (
                <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-xs'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-xs'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="text-xs text-slate-400 italic">Professor is consulting world maps...</div>
              )}
            </div>

            <form onSubmit={handleAskAi} className="flex gap-2 pt-3 border-t border-slate-800">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={`Ask about ${selectedCountry.name} or world geography...`}
                className="flex-1 h-11 px-4 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="submit"
                className="px-5 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow flex items-center gap-2"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
