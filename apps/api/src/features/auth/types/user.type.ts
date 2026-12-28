import { User } from '@/features/users/entities/user.entity';

export type UserType = Omit<
  User,
  'passwordHash' | 'blockedAt' | 'mustChangePassword' | 'sessionsValidFrom'
>;
