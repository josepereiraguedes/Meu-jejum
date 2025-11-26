import { FastingStage, LevelConfig, FastingMode, BadgeDefinition } from './types';

export const FASTING_STAGES: FastingStage[] = [
  {
    startHour: 0,
    endHour: 4,
    name: 'Digestão',
    description: 'Seu corpo está digerindo a última refeição. A insulina está alta.',
    emoji: '🍽️',
    color: 'text-blue-400'
  },
  {
    startHour: 4,
    endHour: 12,
    name: 'Queda de Glicose',
    description: 'Os níveis de insulina caem. O corpo começa a usar energia armazenada.',
    emoji: '📉',
    color: 'text-emerald-400'
  },
  {
    startHour: 12,
    endHour: 16,
    name: 'Queima de Gordura',
    description: 'O corpo começa a queimar gordura para obter energia. O HGH começa a subir.',
    emoji: '🔥',
    color: 'text-amber-400'
  },
  {
    startHour: 16,
    endHour: 24,
    name: 'Cetose Leve',
    description: 'Você entrou no modo de queima de gordura acelerada.',
    emoji: '⚡',
    color: 'text-yellow-400'
  },
  {
    startHour: 24,
    endHour: 48,
    name: 'Autofagia',
    description: 'Reciclagem celular. O corpo limpa células danificadas.',
    emoji: '🧬',
    color: 'text-purple-400'
  },
  {
    startHour: 48,
    endHour: null,
    name: 'Regeneração Profunda',
    description: 'Pico de HGH e sensibilidade à insulina. Apenas com supervisão médica.',
    emoji: '🛡️',
    color: 'text-rose-400'
  }
];

export const LEVELS: LevelConfig[] = [
  { level: 1, name: 'Aprendiz', minXp: 0, avatar: '🌱' },
  { level: 2, name: 'Determinado', minXp: 100, avatar: '🏃' },
  { level: 3, name: 'Guerreiro', minXp: 500, avatar: '⚔️' },
  { level: 4, name: 'Imparável', minXp: 1500, avatar: '🚀' },
  { level: 5, name: 'Mestre do Jejum', minXp: 3000, avatar: '🧘‍♂️' },
];

export const DEFAULT_MODES = [
  { label: 'Iniciante 12h', value: FastingMode.BEGINNER_12, color: 'from-blue-600 to-blue-400' },
  { label: 'Circadiano 14h', value: FastingMode.BEGINNER_14, color: 'from-cyan-600 to-cyan-400' },
  { label: 'Clássico 16h', value: FastingMode.BEGINNER_16, color: 'from-emerald-600 to-emerald-400' },
  { label: 'Guerreiro 20h', value: FastingMode.INTERMEDIATE_20, color: 'from-amber-600 to-amber-400' },
  { label: 'OMAD 24h', value: FastingMode.ADVANCED_24, color: 'from-purple-600 to-purple-400' },
  { label: 'Personalizado', value: 0, color: 'from-slate-600 to-slate-400' },
];

export const INITIAL_USER: import('./types').UserProfile = {
  name: 'Viajante do Jejum',
  avatarImage: undefined,
  level: 1,
  xp: 0,
  currentStreak: 0,
  totalFasts: 0,
  totalHours: 0,
  weightHistory: [],
  badges: []
};

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first_steps',
    name: 'Primeiros Passos',
    description: 'Complete seu primeiro jejum.',
    icon: '🏁',
    condition: (u) => u.totalFasts >= 1
  },
  {
    id: 'streak_3',
    name: 'Foco Total',
    description: 'Alcance um streak de 3 dias seguidos.',
    icon: '🔥',
    condition: (u) => u.currentStreak >= 3
  },
  {
    id: 'streak_7',
    name: 'Hábito de Ferro',
    description: 'Mantenha o jejum por 7 dias consecutivos.',
    icon: '🗓️',
    condition: (u) => u.currentStreak >= 7
  },
  {
    id: 'hours_50',
    name: 'Iniciado',
    description: 'Acumule 50 horas totais de jejum.',
    icon: '⏳',
    condition: (u) => u.totalHours >= 50
  },
  {
    id: 'hours_100',
    name: 'Centenário',
    description: 'Acumule 100 horas totais de jejum.',
    icon: '💯',
    condition: (u) => u.totalHours >= 100
  },
  {
    id: 'warrior_fast',
    name: 'Guerreiro',
    description: 'Complete um jejum de pelo menos 20 horas.',
    icon: '⚔️',
    condition: (u, lastFast) => (lastFast?.actualDurationHours || 0) >= 20
  },
  {
    id: 'omad_master',
    name: 'Mestre OMAD',
    description: 'Complete um jejum de 24 horas.',
    icon: '🧘',
    condition: (u, lastFast) => (lastFast?.actualDurationHours || 0) >= 24
  },
  {
    id: 'early_bird',
    name: 'Madrugador',
    description: 'Termine um jejum antes das 10 da manhã.',
    icon: '🌅',
    condition: (u, lastFast) => {
      if (!lastFast?.endTime) return false;
      const hour = new Date(lastFast.endTime).getHours();
      return hour < 10 && hour > 5;
    }
  }
];