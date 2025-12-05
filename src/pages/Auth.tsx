import { SignIn, SignUp } from '@clerk/clerk-react';
import { useState } from 'react';

export default function Auth() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background">
      <div className="mb-6 flex gap-4">
        <button
          className={`px-4 py-2 rounded ${mode === 'sign-in' ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}
          onClick={() => setMode('sign-in')}
        >
          Sign In
        </button>
        <button
          className={`px-4 py-2 rounded ${mode === 'sign-up' ? 'bg-primary text-white' : 'bg-muted text-foreground'}`}
          onClick={() => setMode('sign-up')}
        >
          Sign Up
        </button>
      </div>
      {mode === 'sign-in' ? <SignIn routing="hash" /> : <SignUp routing="hash" />}
    </div>
  );
}
