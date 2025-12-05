import React, { useEffect } from 'react';
import { render, waitFor, cleanup } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';
import { useClerkReady } from '@/hooks/useClerkReady';

jest.mock('@/hooks/useClerkReady', () => ({
  useClerkReady: jest.fn(),
}));

jest.mock('@/components/ui/sonner', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/lib/tracking', () => ({
  track: jest.fn(),
}));

jest.mock('@/lib/db', () => ({
  clearAllData: jest.fn(),
  dbCompleteRoutine: jest.fn(async (_routineId: string, user: any) => user),
  dbUnlockReward: jest.fn(async (_rewardId: string, user: any) => ({ user, reward: { id: _rewardId } })),
  getCurrentSeason: () => 'autumn',
  getSeasonalThemeClass: () => 'theme-autumn',
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const useClerkReadyMock = useClerkReady as unknown as jest.Mock;

const TriggerRefresh = () => {
  const { refreshData } = useApp();
  useEffect(() => {
    refreshData();
  }, [refreshData]);
  return null;
};

const renderProvider = () =>
  render(
    <AppProvider>
      <TriggerRefresh />
    </AppProvider>
  );

describe('AppContext refreshData', () => {
  it('does not fetch when Clerk is not loaded', async () => {
    const fetchSpy = jest.fn();
    (global as any).fetch = fetchSpy;
    useClerkReadyMock.mockReturnValue({
      isLoaded: false,
      isSignedIn: false,
      isReady: false,
      user: null,
    });

    renderProvider();

    await waitFor(() => {
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  it('calls /api/user/sync before fetching profile', async () => {
    const makeResponse = (data: any) => ({
      ok: true,
      status: 200,
      json: async () => data,
    });

    const fetchSpy = jest.fn((url: string) => {
      if (url === '/api/user/sync') {
        return Promise.resolve(makeResponse({}));
      }
      if (url === '/api/user/profile') {
        return Promise.resolve(makeResponse({ user: { id: 'user_1' } }));
      }
      if (url === '/api/routine') {
        return Promise.resolve(makeResponse({ routines: [] }));
      }
      if (url === '/api/rewards') {
        return Promise.resolve(makeResponse({ rewards: [] }));
      }
      return Promise.resolve(makeResponse({}));
    });

    (global as any).fetch = fetchSpy;
    useClerkReadyMock.mockReturnValue({
      isLoaded: true,
      isSignedIn: true,
      isReady: true,
      user: { id: 'user_1', unsafeMetadata: {} },
    });

    renderProvider();

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    expect(fetchSpy.mock.calls[0][0]).toBe('/api/user/sync');
  });
});
