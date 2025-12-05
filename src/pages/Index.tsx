import { useUser } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import Landing from './Landing';

const Index = () => {
  const { isSignedIn, isLoaded, user } = useUser();
  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-2xl text-primary">Loading...</div>
      </div>
    );
  }
  if (!isSignedIn) {
    return <Landing />;
  }
  const onboardingDone = !!(user && (user.onboardingComplete || user.unsafeMetadata?.onboardingComplete));
  const hasPreferences = !!(user && (user.preferences || user.unsafeMetadata?.preferences));
  if (!onboardingDone || !hasPreferences) {
    return <Navigate to="/onboarding" replace />;
  }
  return <Navigate to="/home" replace />;
};

export default Index;
