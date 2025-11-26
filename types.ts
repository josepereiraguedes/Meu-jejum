export enum FastingMode {
  BEGINNER_12 = 12,
  BEGINNER_14 = 14,
  BEGINNER_16 = 16,
  INTERMEDIATE_18 = 18,
  INTERMEDIATE_20 = 20,
  ADVANCED_24 = 24,
  ADVANCED_36 = 36,
  ADVANCED_48 = 48,
  CUSTOM = 0
}

export interface FastSession {
  id: string;
  startTime: number; // Timestamp
  endTime?: number; // Timestamp, undefined if ongoing
  targetDurationHours: number;
  actualDurationHours?: number;
  mood?: 'great' | 'good' | 'neutral' | 'hard' | 'terrible';
  notes?: string;
}

export interface UserProfile {
  name: string;
  avatarImage?: string; // Base64 string for custom photo
  level: number; // 1 to 5
  xp: number;
  currentStreak: number;
  totalFasts: number;
  totalHours: number;
  weightHistory: { date: string; weight: number }[];
  badges: string[]; // Array of badge IDs
}

export interface FastingStage {
  startHour: number;
  endHour: number | null;
  name: string;
  description: string;
  emoji: string;
  color: string;
}

export interface LevelConfig {
  level: number;
  name: string;
  minXp: number;
  avatar: string; // Emoji for simplicity in this demo
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string; // Emoji or Icon name
  condition: (user: UserProfile, lastFast?: FastSession) => boolean;
}

export interface FastResult {
  duration: number;
  target: number;
  xpEarned: number;
  newBadges: string[];
}