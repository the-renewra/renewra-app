import React from 'react';
import { Routine } from '@/lib/db';
import { useApp } from '@/contexts/AppContext';

export default function Progress() {
  const { user, routines, isLoading } = useApp();
  // Progress history would need to be fetched from backend if needed
  const totalXP = user?.xp || 0;
  const level = user?.level || 1;
  const streak = user?.currentStreak || 0;
  const bestStreak = user?.longestStreak || 0;
  const sparks = user?.sparks || 0;
  const completedRoutines = routines.filter(r => r.completed).length;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Progress</h1>
      {isLoading ? (
        <div>Loading progress...</div>
      ) : (
        <>
          <div className="mb-4">Level: <span className="font-bold">{level}</span> | XP: <span className="font-bold">{totalXP}</span> | Sparks: <span className="font-bold">{sparks}</span></div>
          <div className="mb-4">Current Streak: <span className="font-bold">{streak}</span> | Best Streak: <span className="font-bold">{bestStreak}</span></div>
          <div className="mb-4">Completed Routines: <span className="font-bold">{completedRoutines}</span></div>
        </>
      )}
    </div>
  );
}
