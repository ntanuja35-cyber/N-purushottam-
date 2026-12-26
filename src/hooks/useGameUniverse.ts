import { useEffect, useState } from 'react';
import {
  ShopCosmeticItem,
  SKILL_TREE_NODES,
  ThreeModelId,
} from '../data/knowledgeUniverseData';
import { useFirebase } from '../contexts/FirebaseContext';

export type WeatherMode = 'clear' | 'night' | 'rain' | 'snow';

export interface GameUniverseState {
  coins: number;
  gems: number;
  completedMissions: string[];
  unlockedSkills: string[];
  ownedShopItems: string[];
  placedRoomItems: string[];
  equippedOutfitId: string;
  savedModels: ThreeModelId[];
  bestRaceScore: number;
  racesWon: number;
  weatherMode: WeatherMode;
}

const GAME_STORAGE_KEY = 'studyflow_universe_game_v1';

const DEFAULT_GAME_STATE: GameUniverseState = {
  coins: 150,
  gems: 5,
  completedMissions: [],
  unlockedSkills: ['phy-1', 'chem-1', 'bio-1', 'math-1', 'cs-1', 'space-1'],
  ownedShopItems: ['outfit-cosmic', 'room-desk', 'room-bookshelf'],
  placedRoomItems: ['room-desk', 'room-bookshelf'],
  equippedOutfitId: 'outfit-cosmic',
  savedModels: ['volcano', 'solar-system', 'dna-helix'],
  bestRaceScore: 0,
  racesWon: 0,
  weatherMode: 'clear',
};

function loadInitialGameState(): GameUniverseState {
  try {
    const raw = localStorage.getItem(GAME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameUniverseState>;
      return {
        ...DEFAULT_GAME_STATE,
        ...parsed,
        completedMissions: Array.isArray(parsed.completedMissions)
          ? parsed.completedMissions
          : DEFAULT_GAME_STATE.completedMissions,
        unlockedSkills: Array.isArray(parsed.unlockedSkills)
          ? parsed.unlockedSkills
          : DEFAULT_GAME_STATE.unlockedSkills,
        ownedShopItems: Array.isArray(parsed.ownedShopItems)
          ? parsed.ownedShopItems
          : DEFAULT_GAME_STATE.ownedShopItems,
        placedRoomItems: Array.isArray(parsed.placedRoomItems)
          ? parsed.placedRoomItems
          : DEFAULT_GAME_STATE.placedRoomItems,
        savedModels: Array.isArray(parsed.savedModels)
          ? parsed.savedModels
          : DEFAULT_GAME_STATE.savedModels,
      };
    }
  } catch {
    // ignore storage parse failure
  }
  return DEFAULT_GAME_STATE;
}

export function useGameUniverse() {
  const { awardPoints, activeXp } = useFirebase();
  const [state, setState] = useState<GameUniverseState>(loadInitialGameState);

  useEffect(() => {
    try {
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failure
    }
  }, [state]);

  const completeMission = (
    locationId: string,
    rewardXp: number,
    rewardCoins: number,
    rewardGems: number
  ) => {
    const alreadyDone = state.completedMissions.includes(locationId);
    const coinsToAdd = alreadyDone ? Math.round(rewardCoins * 0.35) : rewardCoins;
    const gemsToAdd = alreadyDone ? 0 : rewardGems;
    const xpToAdd = alreadyDone ? Math.round(rewardXp * 0.35) : rewardXp;

    setState((prev) => ({
      ...prev,
      coins: prev.coins + coinsToAdd,
      gems: prev.gems + gemsToAdd,
      completedMissions: alreadyDone
        ? prev.completedMissions
        : [...prev.completedMissions, locationId],
    }));

    awardPoints(xpToAdd, { quizzesPlayed: 1 });
    return { alreadyDone, xpToAdd, coinsToAdd, gemsToAdd };
  };

  const unlockSkill = (skillId: string): { ok: boolean; reason?: string } => {
    const node = SKILL_TREE_NODES.find((s) => s.id === skillId);
    if (!node) return { ok: false, reason: 'Skill not found.' };
    if (state.unlockedSkills.includes(skillId)) return { ok: false, reason: 'Already unlocked.' };
    if (node.prereqId && !state.unlockedSkills.includes(node.prereqId)) {
      return { ok: false, reason: 'Unlock prerequisite node first.' };
    }
    if (activeXp < node.xpCost && state.coins < 80) {
      return {
        ok: false,
        reason: `Requires ${node.xpCost} Total XP (or 80 Coins boost).`,
      };
    }
    const useCoinsFallback = activeXp < node.xpCost;
    setState((prev) => ({
      ...prev,
      coins: useCoinsFallback ? Math.max(0, prev.coins - 80) : prev.coins,
      gems: prev.gems + 1,
      unlockedSkills: [...prev.unlockedSkills, skillId],
    }));
    awardPoints(25);
    return { ok: true };
  };

  const buyShopItem = (item: ShopCosmeticItem): { ok: boolean; message: string } => {
    if (state.ownedShopItems.includes(item.id)) {
      if (item.category === 'outfit') {
        setState((prev) => ({ ...prev, equippedOutfitId: item.id }));
        return { ok: true, message: `Equipped ${item.name}!` };
      }
      return { ok: true, message: `${item.name} is already owned.` };
    }
    if (state.coins < item.priceCoins) {
      return {
        ok: false,
        message: `Need ${item.priceCoins - state.coins} more Coins. Complete 3D Quests or Racing laps!`,
      };
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - item.priceCoins,
      ownedShopItems: [...prev.ownedShopItems, item.id],
      equippedOutfitId: item.category === 'outfit' ? item.id : prev.equippedOutfitId,
      placedRoomItems:
        item.category === 'room-item' && !prev.placedRoomItems.includes(item.id)
          ? [...prev.placedRoomItems, item.id]
          : prev.placedRoomItems,
    }));
    return { ok: true, message: `Unlocked ${item.name}!` };
  };

  const toggleRoomItem = (itemId: string) => {
    if (!state.ownedShopItems.includes(itemId)) return;
    setState((prev) => ({
      ...prev,
      placedRoomItems: prev.placedRoomItems.includes(itemId)
        ? prev.placedRoomItems.filter((id) => id !== itemId)
        : [...prev.placedRoomItems, itemId],
    }));
  };

  const equipOutfit = (outfitId: string) => {
    if (!state.ownedShopItems.includes(outfitId)) return;
    setState((prev) => ({ ...prev, equippedOutfitId: outfitId }));
  };

  const toggleSavedModel = (modelId: ThreeModelId) => {
    setState((prev) => ({
      ...prev,
      savedModels: prev.savedModels.includes(modelId)
        ? prev.savedModels.filter((m) => m !== modelId)
        : [...prev.savedModels, modelId],
    }));
  };

  const recordRaceFinish = (score: number, bonusCoins: number, bonusGems: number) => {
    setState((prev) => ({
      ...prev,
      coins: prev.coins + bonusCoins,
      gems: prev.gems + bonusGems,
      racesWon: prev.racesWon + 1,
      bestRaceScore: Math.max(prev.bestRaceScore, score),
    }));
    awardPoints(55 + Math.round(score / 10), { quizzesPlayed: 1 });
  };

  const setWeatherMode = (weatherMode: WeatherMode) => {
    setState((prev) => ({ ...prev, weatherMode }));
  };

  return {
    gameState: state,
    activeXp,
    awardPoints,
    completeMission,
    unlockSkill,
    buyShopItem,
    toggleRoomItem,
    equipOutfit,
    toggleSavedModel,
    recordRaceFinish,
    setWeatherMode,
  };
}
