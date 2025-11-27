import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import Landing from './Landing';

const Index = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useApp();

  useEffect(() => {
    if (!isLoading && user?.onboardingComplete) {
      navigate('/home');
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-2xl text-primary">Loading...</div>
      </div>
    );
  }

  return <Landing />;
};

export default Index;
