import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  UserData, 
  Routine, 
  Reward, 
  getUserData, 
  saveUserData, 
  getRoutines, 
  getRewards,
  initializeDefaultData,
  completeRoutine as dbCompleteRoutine,
  unlockReward as dbUnlockReward,
  getCurrentSeason,
  getSeasonalThemeClass,
  UserPreferences,
  initializeUser,
} from '@/lib/db';

interface AppContextType {
  user: UserData | null;
  routines: Routine[];
  rewards: Reward[];
  isLoading: boolean;
  currentSeason: string;
  seasonalTheme: string;
  completeRoutine: (routineId: string) => Promise<void>;
  unlockReward: (rewardId: string) => Promise<void>;
  initializeNewUser: (name: string, preferences: UserPreferences) => Promise<void>;
  refreshData: () => Promise<void>;
  addSparks: (amount: number) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentSeason] = useState(getCurrentSeason());
  const [seasonalTheme] = useState(getSeasonalThemeClass());

  const refreshData = useCallback(async () => {
    try {
      await initializeDefaultData();
      const [userData, routineData, rewardData] = await Promise.all([
        getUserData(),
        getRoutines(),
        getRewards(),
      ]);
      
      setUser(userData || null);
      setRoutines(routineData);
      setRewards(rewardData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const completeRoutine = async (routineId: string) => {
    if (!user) return;
    
    try {
      const updatedUser = await dbCompleteRoutine(routineId, user);
      setUser(updatedUser);
      await refreshData();
    } catch (error) {
      console.error('Failed to complete routine:', error);
    }
  };

  const unlockReward = async (rewardId: string) => {
    if (!user) return;
    
    try {
      const { user: updatedUser, reward } = await dbUnlockReward(rewardId, user);
      setUser(updatedUser);
      setRewards(prev => prev.map(r => r.id === reward.id ? reward : r));
    } catch (error) {
      console.error('Failed to unlock reward:', error);
      throw error;
    }
  };

  const initializeNewUser = async (name: string, preferences: UserPreferences) => {
    try {
      const newUser = await initializeUser(name, preferences);
      setUser(newUser);
    } catch (error) {
      console.error('Failed to initialize user:', error);
      throw error;
    }
  };

  const addSparks = async (amount: number) => {
    if (!user) return;
    
    const updatedUser = { ...user, sparks: user.sparks + amount };
    await saveUserData(updatedUser);
    setUser(updatedUser);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        routines,
        rewards,
        isLoading,
        currentSeason,
        seasonalTheme,
        completeRoutine,
        unlockReward,
        initializeNewUser,
        refreshData,
        addSparks,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
