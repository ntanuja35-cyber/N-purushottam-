import React, { useMemo, useState } from 'react';
import { Check, Grid2X2, Search, Sparkles, X } from 'lucide-react';
import {
  CARTOON_CHARACTERS,
  CartoonTeacherCharacter,
} from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';

interface CartoonCharacterPickerProps {
  selectedId: string;
  onSelect: (character: CartoonTeacherCharacter) => void;
  compact?: boolean;
  label?: string;
}

export const CartoonCharacterPicker: React.FC<CartoonCharacterPickerProps> = ({
  selectedId,
  onSelect,
  compact = false,
  label = 'Cartoon Lesson Teachers (All 25)',
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedChar = useMemo(
    () => CARTOON_CHARACTERS.find((c) => c.id === selectedId) || CARTOON_CHARACTERS[0],
    [selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CARTOON_CHARACTERS;
    return CARTOON_CHARACTERS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.teluguName.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.specialty.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{label}</span>
          </span>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-semibold transition-colors"
          >
            <Grid2X2 className="w-3 h-3" />
            <span>View All {CARTOON_CHARACTERS.length}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CARTOON_CHARACTERS.map((char) => {
            const active = char.id === selectedChar.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelect(char)}
                title={`${char.name} — ${char.specialty}`}
                className={`shrink-0 flex items-center gap-2 px-2 py-1.5 rounded-xl border transition-all text-left ${
                  active
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 ring-2 ring-amber-400/40 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-300 dark:hover:border-amber-700'
                }`}
              >
                <CartoonCharacterAvatar character={char} mode="portrait" size={compact ? 'xs' : 'sm'} />
                <div className="min-w-0 max-w-[105px]">
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                    {char.name}
                  </p>
                  {!compact && (
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                      {char.specialty}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Cartoon Lesson Teacher"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <div className="w-full max-w-4xl max-h-[88vh] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Choose Any Cartoon Character to Explain Lessons ({CARTOON_CHARACTERS.length} Heroes)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your chosen character teaches across Live AI, AI Classroom, Tutor Studio, and StudyFlow AI Chat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close character gallery"
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200/70 dark:border-slate-800/70">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search characters by name or subject (e.g. Chhota Bheem, Baljeet, Physics, Maths, Telugu)..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((char) => {
                const active = char.id === selectedChar.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      onSelect(char);
                      setModalOpen(false);
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      active
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-400/40 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 hover:border-amber-400 dark:hover:border-amber-600'
                    }`}
                  >
                    <CartoonCharacterAvatar character={char} mode="full" size="md" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {char.name}
                        </p>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 truncate">
                        {char.teluguName}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {char.role}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        {char.specialty}
                      </p>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="col-span-full text-center py-8 text-xs text-slate-500">
                  No matching cartoon character found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
