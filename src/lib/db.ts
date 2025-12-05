// Atomic clear of all IndexedDB stores for cache reset
export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['userData', 'routines', 'progress', 'rewards', 'seasonalPacks'], 'readwrite');
  await Promise.all([
    tx.objectStore('userData').clear(),
    tx.objectStore('routines').clear(),
    tx.objectStore('progress').clear(),
    tx.objectStore('rewards').clear(),
    tx.objectStore('seasonalPacks').clear(),
  ]);
  await tx.done;
}

import { openDB, DBSchema, IDBPDatabase } from 'idb';
import {
  UserDataSchema,
  validateUserData,
  validateProfile,
  validateRoutine,
  validateReward,
  validateProgress
} from './validation';
// Feature flag: enable atomic contract validation
const ATOMIC_CONTRACT_VALIDATION = true;

interface ResetDB extends DBSchema {
  userData: {
    key: string;
    value: UserData;
  };
  routines: {
    key: string;
    value: Routine;
    indexes: { 'by-category': string; 'by-date': string };
  };
  progress: {
    key: string;
    value: ProgressEntry;
    indexes: { 'by-date': string };
  };
  rewards: {
    key: string;
    value: Reward;
  };
  seasonalPacks: {
    key: string;
    value: SeasonalPack;
  };
}

export interface UserData {
  id: string;
  name: string;
  sparks: number;
  level: number;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  preferences: UserPreferences;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface UserPreferences {
  focusAreas: string[];
  resetCycle: string;
  intensity: number;
  notificationsEnabled: boolean;
  theme: string;
}

export interface Routine {
  id: string;
  title: string;
  description: string;
  category: 'health' | 'career' | 'learning' | 'habits';
  duration: number;
  xpReward: number;
  sparksReward: number;
  seasonal: boolean;
  seasonalTag?: string;
  steps: RoutineStep[];
  completed: boolean;
  completedAt?: string;
}

export interface RoutineStep {
  id: string;
  title: string;
  duration: number;
  completed: boolean;
}

export interface ProgressEntry {
  id: string;
  date: string;
  routinesCompleted: number;
  xpEarned: number;
  sparksEarned: number;
  streakDay: number;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  cost: number;
  type: 'theme' | 'pack' | 'badge' | 'avatar';
  unlocked: boolean;
  unlockedAt?: string;
  icon: string;
}

export interface SeasonalPack {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  routineIds: string[];
  rewards: string[];
  active: boolean;
}

let dbInstance: IDBPDatabase<ResetDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<ResetDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<ResetDB>('reset-app-db', 1, {
    upgrade(db) {
      // User data store
      if (!db.objectStoreNames.contains('userData')) {
        db.createObjectStore('userData');
      }

      // Routines store
      if (!db.objectStoreNames.contains('routines')) {
        const routineStore = db.createObjectStore('routines', { keyPath: 'id' });
        routineStore.createIndex('by-category', 'category');
        routineStore.createIndex('by-date', 'completedAt');
      }

      // Progress store
      if (!db.objectStoreNames.contains('progress')) {
        const progressStore = db.createObjectStore('progress', { keyPath: 'id' });
        progressStore.createIndex('by-date', 'date');
      }

      // Rewards store
      if (!db.objectStoreNames.contains('rewards')) {
        db.createObjectStore('rewards', { keyPath: 'id' });
      }

      // Seasonal packs store
      if (!db.objectStoreNames.contains('seasonalPacks')) {
        db.createObjectStore('seasonalPacks', { keyPath: 'id' });
      }
    },
  });

  return dbInstance;
}

// User Data Operations

export async function getUserData(): Promise<UserData | undefined> {
  const db = await getDB();
  const data = await db.get('userData', 'current');
  if (ATOMIC_CONTRACT_VALIDATION && data) {
    return validateUserData(data);
  }
  return data;
}


export async function saveUserData(data: UserData): Promise<void> {
  const db = await getDB();
  const toSave = ATOMIC_CONTRACT_VALIDATION ? validateUserData(data) : data;
  await db.put('userData', toSave, 'current');
}


export async function initializeUser(name: string, preferences: UserPreferences): Promise<UserData> {
  // Ensure routines, rewards, progress arrays, and profile object are present for contract validation
  const routines = await getRoutines();
  const rewards = await getRewards();
  const now = new Date().toISOString();
  const profile = {
    id: crypto.randomUUID(),
    name: name || 'Renewra Member',
    email: 'user@renewra.local', // valid placeholder email
    avatarUrl: 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name || 'Renewra'), // valid placeholder avatar
    onboardingComplete: true,
  };
  const userData: any = {
    profile,
    routines: Array.isArray(routines) ? routines : [],
    rewards: Array.isArray(rewards) ? rewards : [],
    progress: [],
  };
  await saveUserData(userData);
  return ATOMIC_CONTRACT_VALIDATION ? validateUserData(userData) : userData;
}

// Routine Operations
export async function getRoutines(): Promise<Routine[]> {
  const db = await getDB();
  return db.getAll('routines');
}

export async function getRoutinesByCategory(category: string): Promise<Routine[]> {
  const db = await getDB();
  return db.getAllFromIndex('routines', 'by-category', category);
}

export async function saveRoutine(routine: Routine): Promise<void> {
  const db = await getDB();
  await db.put('routines', routine);
}

export async function completeRoutine(routineId: string, userData: UserData): Promise<UserData> {
  const db = await getDB();
  const routine = await db.get('routines', routineId);
  
  if (!routine) throw new Error('Routine not found');

  // Update routine
  routine.completed = true;
  routine.completedAt = new Date().toISOString();
  await db.put('routines', routine);

  // Update user data
  const today = new Date().toISOString().split('T')[0];
  const isNewDay = userData.lastActiveDate !== today;
  
  const updatedUser: UserData = {
    ...userData,
    sparks: userData.sparks + routine.sparksReward,
    xp: userData.xp + routine.xpReward,
    currentStreak: isNewDay ? userData.currentStreak + 1 : userData.currentStreak,
    longestStreak: Math.max(userData.longestStreak, isNewDay ? userData.currentStreak + 1 : userData.currentStreak),
    lastActiveDate: today,
  };

  // Check for level up (every 500 XP)
  const newLevel = Math.floor(updatedUser.xp / 500) + 1;
  if (newLevel > updatedUser.level) {
    updatedUser.level = newLevel;
    updatedUser.sparks += 100; // Bonus sparks for leveling up
  }

  await saveUserData(updatedUser);

  // Haptic feedback
  if (navigator.vibrate) {
    navigator.vibrate([50]);
  }

  return updatedUser;
}

// Progress Operations
export async function saveProgress(entry: ProgressEntry): Promise<void> {
  const db = await getDB();
  await db.put('progress', entry);
}

export async function getProgressHistory(days: number = 30): Promise<ProgressEntry[]> {
  const db = await getDB();
  const all = await db.getAll('progress');
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return all.filter(p => new Date(p.date) >= cutoff).sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}

// Rewards Operations
export async function getRewards(): Promise<Reward[]> {
  const db = await getDB();
  return db.getAll('rewards');
}

export async function unlockReward(rewardId: string, userData: UserData): Promise<{ user: UserData; reward: Reward }> {
  const db = await getDB();
  const reward = await db.get('rewards', rewardId);
  
  if (!reward) throw new Error('Reward not found');
  if (reward.unlocked) throw new Error('Reward already unlocked');
  if (userData.sparks < reward.cost) throw new Error('Not enough sparks');

  // Update reward
  reward.unlocked = true;
  reward.unlockedAt = new Date().toISOString();
  await db.put('rewards', reward);

  // Update user sparks
  const updatedUser: UserData = {
    ...userData,
    sparks: userData.sparks - reward.cost,
  };
  await saveUserData(updatedUser);

  return { user: updatedUser, reward };
}

// Initialize default data
export async function initializeDefaultData(): Promise<void> {
  const db = await getDB();
  
  // Check if already initialized
  const existingRoutines = await db.getAll('routines');
  if (existingRoutines.length > 0) return;

  // Default routines
  const defaultRoutines: Routine[] = [
    {
      id: 'morning-energy',
      title: 'Morning Energy Boost',
      description: 'Start your day with intention and energy',
      category: 'health',
      duration: 10,
      xpReward: 50,
      sparksReward: 25,
      seasonal: false,
      steps: [
        { id: '1', title: 'Deep breathing (2 min)', duration: 2, completed: false },
        { id: '2', title: 'Light stretching (4 min)', duration: 4, completed: false },
        { id: '3', title: 'Set daily intention (2 min)', duration: 2, completed: false },
        { id: '4', title: 'Hydrate & energize (2 min)', duration: 2, completed: false },
      ],
      completed: false,
    },
    {
      id: 'focus-sprint',
      title: 'Focus Sprint',
      description: 'Deep work session for maximum productivity',
      category: 'career',
      duration: 10,
      xpReward: 60,
      sparksReward: 30,
      seasonal: false,
      steps: [
        { id: '1', title: 'Clear workspace (1 min)', duration: 1, completed: false },
        { id: '2', title: 'Define task outcome (2 min)', duration: 2, completed: false },
        { id: '3', title: 'Focused work block (6 min)', duration: 6, completed: false },
        { id: '4', title: 'Quick review (1 min)', duration: 1, completed: false },
      ],
      completed: false,
    },
    {
      id: 'micro-learning',
      title: 'Micro-Learning Burst',
      description: 'Learn something new every day',
      category: 'learning',
      duration: 10,
      xpReward: 55,
      sparksReward: 28,
      seasonal: false,
      steps: [
        { id: '1', title: 'Pick topic of interest (1 min)', duration: 1, completed: false },
        { id: '2', title: 'Watch/read content (6 min)', duration: 6, completed: false },
        { id: '3', title: 'Take key notes (2 min)', duration: 2, completed: false },
        { id: '4', title: 'Apply one insight (1 min)', duration: 1, completed: false },
      ],
      completed: false,
    },
    {
      id: 'habit-stack',
      title: 'Habit Stacking',
      description: 'Build powerful habit chains',
      category: 'habits',
      duration: 10,
      xpReward: 45,
      sparksReward: 22,
      seasonal: false,
      steps: [
        { id: '1', title: 'Review habit triggers (2 min)', duration: 2, completed: false },
        { id: '2', title: 'Execute mini-habit (3 min)', duration: 3, completed: false },
        { id: '3', title: 'Stack next habit (3 min)', duration: 3, completed: false },
        { id: '4', title: 'Celebrate win (2 min)', duration: 2, completed: false },
      ],
      completed: false,
    },
    {
      id: 'post-holiday-detox',
      title: 'Post-Holiday Detox',
      description: 'Reset after the holiday season',
      category: 'health',
      duration: 10,
      xpReward: 70,
      sparksReward: 35,
      seasonal: true,
      seasonalTag: 'autumn',
      steps: [
        { id: '1', title: 'Mindful breathing (2 min)', duration: 2, completed: false },
        { id: '2', title: 'Body scan meditation (3 min)', duration: 3, completed: false },
        { id: '3', title: 'Hydration ritual (2 min)', duration: 2, completed: false },
        { id: '4', title: 'Set detox intention (3 min)', duration: 3, completed: false },
      ],
      completed: false,
    },
  ];

  for (const routine of defaultRoutines) {
    await db.put('routines', routine);
  }

  // Default rewards
  const defaultRewards: Reward[] = [
    {
      id: 'theme-ocean',
      title: 'Ocean Calm Theme',
      description: 'Serene blue color scheme',
      cost: 200,
      type: 'theme',
      unlocked: false,
      icon: '🌊',
    },
    {
      id: 'theme-forest',
      title: 'Forest Zen Theme',
      description: 'Natural green color scheme',
      cost: 200,
      type: 'theme',
      unlocked: false,
      icon: '🌲',
    },
    {
      id: 'badge-early-bird',
      title: 'Early Bird Badge',
      description: 'Complete 7 morning routines',
      cost: 150,
      type: 'badge',
      unlocked: false,
      icon: '🐦',
    },
    {
      id: 'pack-productivity',
      title: 'Productivity Master Pack',
      description: '10 advanced career routines',
      cost: 500,
      type: 'pack',
      unlocked: false,
      icon: '🚀',
    },
    {
      id: 'avatar-phoenix',
      title: 'Golden Phoenix Avatar',
      description: 'Legendary mascot variant',
      cost: 1000,
      type: 'avatar',
      unlocked: false,
      icon: '🔥',
    },
  ];

  for (const reward of defaultRewards) {
    await db.put('rewards', reward);
  }
}

// Seasonal detection
export function getCurrentSeason(): string {
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();

  // Check for specific events first
  if (month === 11 && day >= 20 && day <= 31) return 'winter'; // Late December
  if (month === 0) return 'winter'; // January - New Year
  if (month === 2 || month === 3) return 'spring'; // March-April - Ramadan period
  if (month >= 5 && month <= 7) return 'summer'; // June-August
  if (month >= 8 && month <= 10) return 'autumn'; // September-November

  return 'autumn'; // Default
}

export function getSeasonalThemeClass(): string {
  const season = getCurrentSeason();
  const themeMap: Record<string, string> = {
    winter: 'theme-winter',
    spring: 'theme-spring',
    summer: 'theme-summer',
    autumn: '',
    ramadan: 'theme-ramadan',
  };
  return themeMap[season] || '';
}
