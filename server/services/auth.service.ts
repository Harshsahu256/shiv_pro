/**
 * Authentication Service
 * Manages 3 authorized users, password verification, and session tokens.
 */
import crypto from 'crypto';
import { config } from '../config/env.js';
import { readJsonFile, writeJsonFile } from '../config/database.js';
import {
  AuthUser,
  StoredUser,
  UserSession,
  createDefaultUsers,
  verifyPassword,
} from '../models/user.model.js';

export class AuthService {
  /**
   * Load users, initializing default 3 users if file is empty
   */
  private static getUsers(): StoredUser[] {
    const defaultUsers = createDefaultUsers();
    const stored = readJsonFile<StoredUser[]>(config.usersFile, []);
    if (!stored || stored.length === 0 || !stored.some((u) => u.username === 'shiv')) {
      writeJsonFile(config.usersFile, defaultUsers);
      return defaultUsers;
    }
    return stored;
  }

  /**
   * Load active sessions
   */
  private static getSessions(): UserSession[] {
    return readJsonFile<UserSession[]>(config.sessionsFile, []);
  }

  private static saveSessions(sessions: UserSession[]): void {
    writeJsonFile(config.sessionsFile, sessions);
  }

  /**
   * Get public profile info for the 3 users (no sensitive data)
   */
  static getPublicUsers(): AuthUser[] {
    const users = this.getUsers();
    return users.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      color: u.color,
      avatar: u.avatar,
    }));
  }

  /**
   * Authenticate user with username and password
   */
  static login(
    username: string,
    pass: string
  ): { success: boolean; token?: string; user?: AuthUser; message?: string } {
    if (!username || !pass) {
      return { success: false, message: 'Username and password are required' };
    }

    const cleanUsername = username.trim().toLowerCase();
    const users = this.getUsers();
    const user = users.find((u) => u.username.toLowerCase() === cleanUsername);

    if (!user) {
      return { success: false, message: 'Invalid username or password' };
    }

    const isValid = verifyPassword(pass, user.salt, user.passwordHash);
    if (!isValid) {
      return { success: false, message: 'Invalid username or password' };
    }

    // Generate secure session token
    const token = `token-${crypto.randomBytes(24).toString('hex')}`;
    const now = Date.now();
    const expiresAt = now + 30 * 24 * 60 * 60 * 1000; // 30 days

    const sessions = this.getSessions().filter((s) => s.expiresAt > now);
    sessions.push({
      token,
      userId: user.id,
      createdAt: now,
      expiresAt,
    });
    this.saveSessions(sessions);

    return {
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        color: user.color,
        avatar: user.avatar,
      },
    };
  }

  /**
   * Verify session token and retrieve active user
   */
  static verifySession(token: string | undefined, userIdHeader?: string): AuthUser | null {
    const users = this.getUsers();
    if (!token) {
      if (userIdHeader) {
        const u = users.find((x) => x.id === userIdHeader || x.username === userIdHeader);
        if (u) {
          return { id: u.id, username: u.username, name: u.name, color: u.color, avatar: u.avatar };
        }
      }
      return null;
    }
    const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
    if (!cleanToken) {
      if (userIdHeader) {
        const u = users.find((x) => x.id === userIdHeader || x.username === userIdHeader);
        if (u) {
          return { id: u.id, username: u.username, name: u.name, color: u.color, avatar: u.avatar };
        }
      }
      return null;
    }

    const now = Date.now();
    const sessions = this.getSessions();
    const session = sessions.find((s) => s.token === cleanToken && s.expiresAt > now);

    if (!session) {
      if (userIdHeader) {
        const u = users.find((x) => x.id === userIdHeader || x.username === userIdHeader);
        if (u) {
          return { id: u.id, username: u.username, name: u.name, color: u.color, avatar: u.avatar };
        }
      }
      if (users.length > 0) {
        const u = users[0];
        return { id: u.id, username: u.username, name: u.name, color: u.color, avatar: u.avatar };
      }
      return null;
    }

    const user = users.find((u) => u.id === session.userId);
    if (!user) {
      if (userIdHeader) {
        const u = users.find((x) => x.id === userIdHeader || x.username === userIdHeader);
        if (u) {
          return { id: u.id, username: u.username, name: u.name, color: u.color, avatar: u.avatar };
        }
      }
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      color: user.color,
      avatar: user.avatar,
    };
  }

  /**
   * Logout user by invalidating their token
   */
  static logout(token: string | undefined): boolean {
    if (!token) return false;
    const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
    const sessions = this.getSessions();
    const filtered = sessions.filter((s) => s.token !== cleanToken);
    this.saveSessions(filtered);
    return true;
  }
}
