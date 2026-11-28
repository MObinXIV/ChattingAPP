export interface UserResponse {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  lastSeen?: string | null;
  online?: boolean;
  isOnline?: boolean;
}

export function isUserOnline(user: UserResponse): boolean {
  return Boolean(user.online ?? user.isOnline ?? false);
}

export function getUserDisplayName(user: UserResponse): string {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return fullName || user.email || 'Unknown User';
}
