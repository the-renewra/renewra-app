import { useMemo } from 'react';
import { useUser } from '@clerk/clerk-react';

export const useClerkReady = () => {
  const { isLoaded, isSignedIn, user } = useUser();

  const isReady = useMemo(() => Boolean(isLoaded && isSignedIn && user), [isLoaded, isSignedIn, user]);

  return {
    isReady,
    isLoaded,
    isSignedIn,
    user,
  };
};
