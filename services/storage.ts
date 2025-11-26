import { FastSession, UserProfile } from '../types';
import { INITIAL_USER } from '../constants';

const KEYS = {
  CURRENT_FAST: 'fastinghero_current',
  HISTORY: 'fastinghero_history',
  USER: 'fastinghero_user',
  WATER: 'fastinghero_water'
};

export interface DailyWater {
  date: string; // YYYY-MM-DD
  amount: number; // in ml
  lastUpdated?: number; // timestamp of last add action
}

// Helper for safe parsing to avoid app crashes
const safeParse = <T>(key: string, fallback: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (error) {
    console.error(`Error parsing ${key} from localStorage`, error);
    return fallback;
  }
};

export const StorageService = {
  saveCurrentFast: (fast: FastSession | null) => {
    try {
      if (fast) {
        localStorage.setItem(KEYS.CURRENT_FAST, JSON.stringify(fast));
      } else {
        localStorage.removeItem(KEYS.CURRENT_FAST);
      }
    } catch (e) { console.error("Storage save error", e); }
  },

  loadCurrentFast: (): FastSession | null => {
    return safeParse<FastSession | null>(KEYS.CURRENT_FAST, null);
  },

  saveHistory: (history: FastSession[]) => {
    try {
      localStorage.setItem(KEYS.HISTORY, JSON.stringify(history));
    } catch (e) { console.error("Storage save error", e); }
  },

  loadHistory: (): FastSession[] => {
    return safeParse<FastSession[]>(KEYS.HISTORY, []);
  },

  saveUser: (user: UserProfile) => {
    try {
      localStorage.setItem(KEYS.USER, JSON.stringify(user));
    } catch (e) { console.error("Storage save error", e); }
  },

  loadUser: (): UserProfile => {
    return safeParse<UserProfile>(KEYS.USER, INITIAL_USER);
  },

  saveWater: (data: DailyWater) => {
    try {
      localStorage.setItem(KEYS.WATER, JSON.stringify(data));
    } catch (e) { console.error("Storage save error", e); }
  },

  loadWater: (): DailyWater => {
    try {
      const data = localStorage.getItem(KEYS.WATER);
      const today = new Date().toISOString().split('T')[0];
      
      if (data) {
        const parsed = JSON.parse(data);
        // Reset if different day
        if (parsed.date !== today) {
          return { date: today, amount: 0, lastUpdated: Date.now() };
        }
        return parsed;
      }
      return { date: today, amount: 0, lastUpdated: Date.now() };
    } catch (e) {
      console.error("Storage load error", e);
      return { date: new Date().toISOString().split('T')[0], amount: 0, lastUpdated: Date.now() };
    }
  }
};