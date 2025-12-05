import type { UserResource } from '@clerk/clerk-react';

declare module '@clerk/clerk-react' {
  interface UserResource {
    onboardingComplete?: boolean;
    preferences?: Record<string, unknown>;
  }
}
