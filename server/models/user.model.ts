/**
 * User & Authentication Model
 * Preconfigures exactly 3 authorized users with secure cryptographic hashing.
 */
import crypto from 'crypto';

export type UserThemeColor = 'indigo' | 'emerald' | 'amber';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  color: UserThemeColor;
  avatar: string;
}

export interface StoredUser extends AuthUser {
  salt: string;
  passwordHash: string;
}

export interface UserSession {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

/**
 * Hash password with PBKDF2 using SHA-256 and unique salt
 */
export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex');
}

/**
 * Verify password against salt and stored hash
 */
export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const hash = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

/**
 * Default authorized 3 users
 */
export function createDefaultUsers(): StoredUser[] {
  const defaultCredentials = [
    { id: 'user-1', username: 'shiv', name: 'Shiv', color: 'indigo' as const, avatar: 'SH', pass: '12345' },
    { id: 'user-2', username: 'user2', name: 'User 2', color: 'emerald' as const, avatar: 'U2', pass: '12345' },
    { id: 'user-3', username: 'user3', name: 'User 3', color: 'amber' as const, avatar: 'U3', pass: '12345' },
  ];


  return defaultCredentials.map((u) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(u.pass, salt);
    return {
      id: u.id,
      username: u.username,
      name: u.name,
      color: u.color,
      avatar: u.avatar,
      salt,
      passwordHash,
    };
  });
}
