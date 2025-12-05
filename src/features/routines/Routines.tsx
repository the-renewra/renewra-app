// src/features/routines/Routines.tsx
import React, { useState } from 'react';
import { Routine } from '@/lib/db';
import { useApp } from '@/contexts/AppContext';

export default function Routines() {
  const { routines, completeRoutine, isLoading, refreshData } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('health');

  const handleComplete = async (routineId: string) => {
    try {
      await completeRoutine(routineId);
      await refreshData();
    } catch (e: any) {
      setError(e.message || 'Failed to complete routine');
    }
  };

  // Add routine logic would need to be updated to use backend API, not IndexedDB

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Your Routines</h1>
      {error && <div className="text-red-500 mb-2">{error}</div>}
      {loading ? (
        <div>Loading routines...</div>
      ) : (
        <>
          <button className="mb-4 px-4 py-2 bg-primary text-white rounded" onClick={() => setAdding(a => !a)}>
            {adding ? 'Cancel' : 'Add Routine'}
          </button>
          {adding && (
            <div className="mb-4 flex gap-2">
              <input
                className="border rounded px-2 py-1"
                placeholder="Routine title"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
              />
              <select className="border rounded px-2 py-1" value={newCategory} onChange={e => setNewCategory(e.target.value)}>
                <option value="health">Health</option>
                <option value="career">Career</option>
                <option value="learning">Learning</option>
                <option value="habits">Habits</option>
              </select>
              <button className="bg-green-600 text-white px-3 py-1 rounded" onClick={handleAdd}>Save</button>
            </div>
          )}
          <ul>
            {routines.length === 0 && <li>No routines found.</li>}
            {routines.map(routine => (
              <li key={routine.id} className="mb-2 flex items-center gap-2">
                <span className="font-semibold">{routine.title}</span>
                <span className="text-xs text-muted-foreground">[{routine.category}]</span>
                {routine.completed ? (
                  <span className="text-green-600 ml-2">Completed</span>
                ) : (
                  <button className="ml-2 px-2 py-1 bg-blue-600 text-white rounded" onClick={() => handleComplete(routine.id)}>
                    Mark Complete
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
