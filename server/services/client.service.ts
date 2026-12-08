/**
 * Client Weekly Ledger Service
 * Manages client rows, Monday-Saturday amounts, post-print day locks,
 * server-side edit password verification, and SSE broadcasting.
 */
import crypto from 'crypto';
import { config } from '../config/env.js';
import { readJsonFile, writeJsonFile } from '../config/database.js';
import {
  ClientLedgerEntry,
  ClientMetaPublic,
  ClientMetaStored,
  WEEK_DAYS,
  WeekDayKey,
  createEmptyDays,
} from '../models/client.model.js';
import { SSEService } from './sse.service.js';

interface UnlockGrant {
  userId: string;
  day: WeekDayKey;
  expiresAt: number;
}

const UNLOCK_TOKEN_TTL_MS = 10 * 60 * 1000;
const activeUnlockTokens = new Map<string, UnlockGrant>();

function pruneUnlockTokens(): void {
  const now = Date.now();
  for (const [token, grant] of activeUnlockTokens.entries()) {
    if (grant.expiresAt <= now) {
      activeUnlockTokens.delete(token);
    }
  }
}

function hashSecretScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

const PERMANENT_PIN_SALT = '0c53fd48ef88af268a61468ae89c6b4a';
const PERMANENT_PIN_HASH =
  '0d4176026243a6c9f7ebb8891b3d13ad44a751f7569614c93384d5ee882dd713fdd820deb09065a51cc991c198374c575d3b496aa0c306ca7bd6b7511d3d6bb6';

export class ClientService {
  static listClients(): ClientLedgerEntry[] {
    const clients = readJsonFile<ClientLedgerEntry[]>(config.clientsFile, []);
    return Array.isArray(clients) ? clients : [];
  }

  private static saveClients(clients: ClientLedgerEntry[]): void {
    writeJsonFile(config.clientsFile, clients);
  }

  private static getStoredMeta(): ClientMetaStored {
    const raw = readJsonFile<ClientMetaStored | null>(config.clientMetaFile, null);
    if (!raw || typeof raw !== 'object') {
      return { lockedDays: [], updatedAt: Date.now() };
    }
    const lockedDays = Array.isArray(raw.lockedDays)
      ? raw.lockedDays.filter((d): d is WeekDayKey => (WEEK_DAYS as string[]).includes(d))
      : [];
    return {
      lockedDays,
      editPasswordSalt: typeof raw.editPasswordSalt === 'string' ? raw.editPasswordSalt : undefined,
      editPasswordHash: typeof raw.editPasswordHash === 'string' ? raw.editPasswordHash : undefined,
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    };
  }

  private static saveStoredMeta(meta: ClientMetaStored): void {
    writeJsonFile(config.clientMetaFile, meta);
  }

  private static getEnvEditPassword(): string | null {
    const envVal = process.env.CLIENT_EDIT_PASSWORD;
    if (typeof envVal === 'string' && envVal.trim().length > 0) {
      return envVal.trim();
    }
    return null;
  }

  static hasConfiguredEditPassword(): boolean {
    return true;
  }

  static getPublicMeta(): ClientMetaPublic {
    const meta = this.getStoredMeta();
    return {
      lockedDays: meta.lockedDays,
      hasEditPassword: true,
    };
  }

  static isDayLocked(day: WeekDayKey): boolean {
    return this.getStoredMeta().lockedDays.includes(day);
  }

  private static broadcastState(clients: ClientLedgerEntry[]): void {
    SSEService.broadcast('clients:updated', {
      clients,
      meta: this.getPublicMeta(),
    });
  }

  static verifyEditPassword(candidate: string): boolean {
    if (!candidate || typeof candidate !== 'string') return false;
    const trimmed = candidate.trim();
    if (!trimmed) return false;

    const envPassword = this.getEnvEditPassword();
    if (envPassword) {
      return timingSafeCompareStrings(trimmed, envPassword);
    }

    const meta = this.getStoredMeta();
    const salt = meta.editPasswordSalt || PERMANENT_PIN_SALT;
    const targetHash = meta.editPasswordHash || PERMANENT_PIN_HASH;

    const computed = hashSecretScrypt(trimmed, salt);
    try {
      return crypto.timingSafeEqual(
        Buffer.from(computed, 'hex'),
        Buffer.from(targetHash, 'hex')
      );
    } catch {
      return false;
    }
  }

  static lockDayAndAutofillZero(
    day: WeekDayKey,
    _initialEditPassword?: string
  ): {
    success: boolean;
    error?: string;
    clients?: ClientLedgerEntry[];
    meta?: ClientMetaPublic;
  } {

    const clients = this.listClients();
    const now = Date.now();
    let changedClients = false;

    const updatedClients = clients.map((client) => {
      const existing = client.days[day];
      if (existing === null || existing === undefined) {
        changedClients = true;
        return {
          ...client,
          days: {
            ...client.days,
            [day]: 0,
          },
          updatedAt: now,
        };
      }
      return client;
    });

    if (changedClients) {
      this.saveClients(updatedClients);
    }

    const meta = this.getStoredMeta();
    if (!meta.lockedDays.includes(day)) {
      this.saveStoredMeta({
        ...meta,
        lockedDays: [...meta.lockedDays, day],
        updatedAt: now,
      });
    }

    const finalClients = changedClients ? updatedClients : clients;
    this.broadcastState(finalClients);

    return {
      success: true,
      clients: finalClients,
      meta: this.getPublicMeta(),
    };
  }

  static issueUnlockToken(
    userId: string,
    day: WeekDayKey,
    password: string
  ): { success: boolean; unlockToken?: string; error?: string } {
    if (!this.hasConfiguredEditPassword()) {
      return { success: false, error: 'No edit password configured yet.' };
    }
    if (!this.verifyEditPassword(password)) {
      return { success: false, error: 'Incorrect password.' };
    }

    pruneUnlockTokens();
    const unlockToken = crypto.randomBytes(32).toString('hex');
    activeUnlockTokens.set(unlockToken, {
      userId,
      day,
      expiresAt: Date.now() + UNLOCK_TOKEN_TTL_MS,
    });

    return { success: true, unlockToken };
  }

  static verifyUnlockToken(token: unknown, userId: string, day: WeekDayKey): boolean {
    if (typeof token !== 'string' || !token) return false;
    pruneUnlockTokens();
    const grant = activeUnlockTokens.get(token);
    if (!grant) return false;
    return grant.userId === userId && grant.day === day && grant.expiresAt > Date.now();
  }

  static consumeUnlockToken(token: unknown): void {
    if (typeof token === 'string' && token) {
      activeUnlockTokens.delete(token);
    }
  }

  static addClient(name: string): ClientLedgerEntry {
    const clients = this.listClients();
    const meta = this.getStoredMeta();
    const now = Date.now();
    const days = createEmptyDays();

    // Auto-initialize already locked past days to 0 so new rows keep locked day integrity
    meta.lockedDays.forEach((lockedDay) => {
      days[lockedDay] = 0;
    });

    const newClient: ClientLedgerEntry = {
      id: `client-${now}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      days,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [...clients, newClient];
    this.saveClients(updated);
    this.broadcastState(updated);
    return newClient;
  }

  static updateClientName(id: string, name: string): ClientLedgerEntry | null {
    const clients = this.listClients();
    const idx = clients.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const updatedClient: ClientLedgerEntry = {
      ...clients[idx],
      name,
      updatedAt: Date.now(),
    };
    const updated = [...clients];
    updated[idx] = updatedClient;
    this.saveClients(updated);
    this.broadcastState(updated);
    return updatedClient;
  }

  static updateClientDay(id: string, day: WeekDayKey, amount: number | null): ClientLedgerEntry | null {
    const clients = this.listClients();
    const idx = clients.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const existing = clients[idx];
    const updatedClient: ClientLedgerEntry = {
      ...existing,
      days: {
        ...existing.days,
        [day]: amount,
      },
      updatedAt: Date.now(),
    };
    const updated = [...clients];
    updated[idx] = updatedClient;
    this.saveClients(updated);
    this.broadcastState(updated);
    return updatedClient;
  }

  static deleteClient(id: string): boolean {
    const clients = this.listClients();
    const filtered = clients.filter((c) => c.id !== id);
    if (filtered.length === clients.length) return false;

    this.saveClients(filtered);
    this.broadcastState(filtered);
    return true;
  }
}
