// Unified runtime validation for all atomic user data contracts
// Uses zod for schema validation (install if not present)
import { z } from 'zod';

export const ProfileSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  email: z.string().email(),
  avatarUrl: z.string().url().optional(),
  onboardingComplete: z.boolean(),
});

export const RoutineSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completed: z.boolean(),
});

export const RewardSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  points: z.number().int().nonnegative(),
  redeemed: z.boolean(),
  createdAt: z.string(),
});

export const ProgressSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string(),
  completedRoutines: z.array(z.string()),
  pointsEarned: z.number().int().nonnegative(),
});

export const UserDataSchema = z.object({
  profile: ProfileSchema,
  routines: z.array(RoutineSchema),
  rewards: z.array(RewardSchema),
  progress: z.array(ProgressSchema),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type Routine = z.infer<typeof RoutineSchema>;
export type Reward = z.infer<typeof RewardSchema>;
export type Progress = z.infer<typeof ProgressSchema>;
export type UserData = z.infer<typeof UserDataSchema>;

export function validateUserData(data: unknown): UserData {
  return UserDataSchema.parse(data);
}

export function validateProfile(data: unknown): Profile {
  return ProfileSchema.parse(data);
}

export function validateRoutine(data: unknown): Routine {
  return RoutineSchema.parse(data);
}

export function validateReward(data: unknown): Reward {
  return RewardSchema.parse(data);
}

export function validateProgress(data: unknown): Progress {
  return ProgressSchema.parse(data);
}
