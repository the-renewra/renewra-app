import { useEffect } from 'react';
  // Runtime validation: log unexpected state or errors in dev
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (!user) {
        // Profile page should never render without user
        // eslint-disable-next-line no-console
        console.warn('Profile: user is null');
      }
      if (error) {
        // eslint-disable-next-line no-console
        console.error('Profile error surfaced:', error);
      }
    }
  }, [user, error]);
// src/features/profile/Profile.tsx
import React, { useState } from 'react';
import { EscapeActions } from '@/components/EscapeActions';
import { UserPreferences } from '@/lib/db';
import { useApp } from '@/contexts/AppContext';

export default function Profile() {
  const { user, isLoading, initializeNewUser, refreshData } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [preferences, setPreferences] = useState<UserPreferences | null>(user?.preferences || null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!user) return;
    try {
      await initializeNewUser(name, preferences || {});
      setEditing(false);
      await refreshData();
    } catch (e: any) {
      setError(e.message || 'Failed to save profile');
    }
  };

  if (loading) return <div className="max-w-2xl mx-auto p-6">Loading profile...</div>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Profile</h1>
      {error && (
        <div className="mb-2">
          <EscapeActions onRetry={handleSave} />
        </div>
      )}
      {user && (
        <div className="bg-card p-4 rounded shadow text-muted-foreground">
          <div className="mb-4">
            <label className="block font-semibold mb-1">Name:</label>
            {editing ? (
              <input
                className="border rounded px-2 py-1"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            ) : (
              <span>{user.name}</span>
            )}
          </div>
          <div className="mb-4">
            <label className="block font-semibold mb-1">Focus Areas:</label>
            {editing ? (
              <input
                className="border rounded px-2 py-1"
                value={preferences?.focusAreas?.join(', ') || ''}
                onChange={e => setPreferences(p => p ? { ...p, focusAreas: e.target.value.split(',').map(s => s.trim()) } : null)}
              />
            ) : (
              <span>{preferences?.focusAreas?.join(', ')}</span>
            )}
          </div>
          <div className="mb-4">
            <label className="block font-semibold mb-1">Reset Cycle:</label>
            {editing ? (
              <input
                className="border rounded px-2 py-1"
                value={preferences?.resetCycle || ''}
                onChange={e => setPreferences(p => p ? { ...p, resetCycle: e.target.value } : null)}
              />
            ) : (
              <span>{preferences?.resetCycle}</span>
            )}
          </div>
          <div className="mb-4">
            <label className="block font-semibold mb-1">Theme:</label>
            {editing ? (
              <input
                className="border rounded px-2 py-1"
                value={preferences?.theme || ''}
                onChange={e => setPreferences(p => p ? { ...p, theme: e.target.value } : null)}
              />
            ) : (
              <span>{preferences?.theme}</span>
            )}
          </div>
          <div className="mb-4">
            <label className="block font-semibold mb-1">Notifications:</label>
            {editing ? (
              <select
                className="border rounded px-2 py-1"
                value={preferences?.notificationsEnabled ? 'yes' : 'no'}
                onChange={e => setPreferences(p => p ? { ...p, notificationsEnabled: e.target.value === 'yes' } : null)}
              >
                <option value="yes">Enabled</option>
                <option value="no">Disabled</option>
              </select>
            ) : (
              <span>{preferences?.notificationsEnabled ? 'Enabled' : 'Disabled'}</span>
            )}
          </div>
          <div className="flex gap-2">
            {editing ? (
              <>
                <button className="bg-green-600 text-white px-3 py-1 rounded" onClick={handleSave}>Save</button>
                <button className="bg-gray-400 text-white px-3 py-1 rounded" onClick={() => setEditing(false)}>Cancel</button>
              </>
            ) : (
              <button className="bg-blue-600 text-white px-3 py-1 rounded" onClick={() => setEditing(true)}>Edit</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
