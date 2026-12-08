/**
 * Frontend API Service Client
 * Provides async REST client methods to communicate with the Node.js / Express backend.
 * Seamlessly integrates authentication, shared WhatsApp group chat, digit board sync, and SSE streaming.
 */
import { SavedRecord, DigitData, AuthUser, ChatMessage, ChatMessageLineDetail, ClientLedgerEntry, ClientMetaInfo, WeekDayKey } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_URL || '/api';
const TOKEN_KEY = 'digitledger_auth_token';
const USER_KEY = 'digitledger_user';

export interface RecordsResponse {
  success: boolean;
  data: SavedRecord[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface SingleRecordResponse {
  success: boolean;
  data: SavedRecord;
  message?: string;
}

export interface StatsResponse {
  success: boolean;
  data: {
    totalRecords: number;
    totalTurnover: number;
    totalProfit: number;
    totalLose: number;
    digitFrequency: Record<number, number>;
    averageTurnover: number;
  };
}

export interface DraftStateResponse {
  success: boolean;
  data: {
    digits: DigitData[];
    selectedResultDigit?: number | null;
    quickMessages?: any[];
    updatedAt: number;
  };
}

export interface SSEEventHandlers {
  onChatMessage?: (message: ChatMessage, draft?: any) => void;
  onChatUndo?: (data: { undoneBy: string; removedMessageId?: string; draft?: any }) => void;
  onChatDelete?: (data: { removedMessageId: string; deletedBy: string; draft?: any }) => void;
  onChatClear?: (data: { reason: string }) => void;
  onBoardUpdate?: (draft: any) => void;
  onBoardReset?: (draft: any) => void;
  onRecordCreated?: (record: SavedRecord) => void;
  onRecordDeleted?: (data: { id: string }) => void;
  onRecordCleared?: () => void;
  onClientsUpdate?: (clients: ClientLedgerEntry[], meta?: ClientMetaInfo) => void;
  onStatusChange?: (online: boolean) => void;
}


function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // localStorage might be blocked
  }
}

function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredUser(user: AuthUser): void {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

function getAuthHeaders(): HeadersInit {
  const token = getStoredToken();
  const user = getStoredUser();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (user && user.id) {
    headers['X-User-ID'] = user.id;
  }
  return headers;
}

export const api = {
  // Auth Helpers
  getStoredToken,
  setStoredToken,
  clearStoredToken,
  getStoredUser,
  setStoredUser,

  /**
   * User login with username and password
   */
  async login(username: string, password: string): Promise<{ success: boolean; user?: AuthUser; token?: string; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.token && data.user) {
        setStoredToken(data.token);
        setStoredUser(data.user);
        return { success: true, user: data.user, token: data.token };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (err: any) {
      console.error('[API] Login error:', err);
      return { success: false, message: err.message || 'Network error during login' };
    }
  },

  /**
   * Check currently authenticated user session
   */
  async getMe(): Promise<AuthUser | null> {
    const token = getStoredToken();
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        clearStoredToken();
        return null;
      }
      const data = await res.json();
      if (data.success && data.user) {
        setStoredUser(data.user);
        return data.user;
      }
      return null;
    } catch {
      // Offline fallback: return cached user if exists
      return getStoredUser();
    }
  },

  /**
   * Logout current user session
   */
  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
    } catch {
      // ignore
    } finally {
      clearStoredToken();
    }
  },

  /**
   * Get public list of the 3 authorized users
   */
  async getUsers(): Promise<AuthUser[]> {
    try {
      const res = await fetch(`${API_BASE}/auth/users`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch {
      return [
        { id: 'user-1', username: 'user1', name: 'User 1', color: 'indigo', avatar: 'U1' },
        { id: 'user-2', username: 'user2', name: 'User 2', color: 'emerald', avatar: 'U2' },
        { id: 'user-3', username: 'user3', name: 'User 3', color: 'amber', avatar: 'U3' },
      ];
    }
  },

  /**
   * Fetch all shared chat messages
   */
  async getChatMessages(): Promise<ChatMessage[]> {
    try {
      const res = await fetch(`${API_BASE}/chat/messages`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('[API] Failed to fetch chat messages:', err);
      return [];
    }
  },

  /**
   * Send a shared WhatsApp group chat message or calculation entry
   */
  async sendChatMessage(payload: {
    id?: string;
    rawText: string;
    type?: 'calculation' | 'chat';
    digits?: number[];
    amountPerDigit?: number;
    totalAmount?: number;
    lineDetails?: ChatMessageLineDetail[];
    previousTotals?: Record<number, number>;
  }): Promise<{ success: boolean; data?: ChatMessage; draft?: any }> {

    try {
      const res = await fetch(`${API_BASE}/chat/messages`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json = await res.json();
      return { success: true, data: json.data, draft: json.draft };
    } catch (err) {
      console.error('[API] Failed to send chat message:', err);
      return { success: false };
    }
  },

  /**
   * Undo last entry from the shared chat
   */
  async undoLastChatMessage(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/chat/undo`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      return res.ok;
    } catch (err) {
      console.error('[API] Failed to undo chat message:', err);
      return false;
    }
  },

  /**
   * Clear chat messages on backend
   */
  async clearChatMessages(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/chat/clear`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  /**
   * Delete a specific chat message by ID
   */
  async deleteChatMessage(messageId: string): Promise<{ success: boolean; data?: any; draft?: any; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/chat/messages/${messageId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to delete message' };
      }
      return { success: true, data: json.data, draft: json.data?.draft };
    } catch (err: any) {
      console.error('[API] Failed to delete chat message:', err);
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Subscribe to real-time events via Server-Sent Events (SSE)
   */
  subscribeToEvents(handlers: SSEEventHandlers): () => void {
    let eventSource: EventSource | null = null;
    let isClosed = false;
    let reconnectTimeout: any = null;

    const connect = () => {
      if (isClosed) return;
      const token = getStoredToken();
      const streamUrl = `${API_BASE}/chat/stream${token ? `?token=${encodeURIComponent(token)}` : ''}`;

      try {
        eventSource = new EventSource(streamUrl);

        eventSource.onopen = () => {
          handlers.onStatusChange?.(true);
        };

        eventSource.addEventListener('chat:message', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onChatMessage?.(parsed.message, parsed.draft);
          } catch (e) {
            console.error('[SSE] Failed to parse chat:message', e);
          }
        });

        eventSource.addEventListener('chat:undo', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onChatUndo?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse chat:undo', e);
          }
        });

        eventSource.addEventListener('chat:delete', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onChatDelete?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse chat:delete', e);
          }
        });

        eventSource.addEventListener('chat:clear', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onChatClear?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse chat:clear', e);
          }
        });

        eventSource.addEventListener('board:update', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onBoardUpdate?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse board:update', e);
          }
        });

        eventSource.addEventListener('board:reset', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onBoardReset?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse board:reset', e);
          }
        });

        eventSource.addEventListener('record:created', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onRecordCreated?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse record:created', e);
          }
        });

        eventSource.addEventListener('record:deleted', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            handlers.onRecordDeleted?.(parsed);
          } catch (e) {
            console.error('[SSE] Failed to parse record:deleted', e);
          }
        });

        eventSource.addEventListener('record:cleared', () => {
          handlers.onRecordCleared?.();
        });

        eventSource.addEventListener('clients:updated', (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (Array.isArray(parsed.clients)) {
              handlers.onClientsUpdate?.(parsed.clients, parsed.meta);
            }
          } catch (e) {
            console.error('[SSE] Failed to parse clients:updated', e);
          }
        });

        eventSource.onerror = () => {
          handlers.onStatusChange?.(false);
          eventSource?.close();
          if (!isClosed) {
            reconnectTimeout = setTimeout(connect, 3000);
          }
        };
      } catch (err) {
        handlers.onStatusChange?.(false);
        if (!isClosed) {
          reconnectTimeout = setTimeout(connect, 4000);
        }
      }
    };

    connect();

    // Return cleanup function to unsubscribe
    return () => {
      isClosed = true;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      handlers.onStatusChange?.(false);
    };
  },

  /**
   * Fetch all saved records with optional search/filter params
   */
  async getRecords(params?: { search?: string; date?: string; digit?: number }): Promise<SavedRecord[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.search) searchParams.set('search', params.search);
      if (params?.date) searchParams.set('date', params.date);
      if (params?.digit !== undefined) searchParams.set('digit', params.digit.toString());

      const url = `${API_BASE}/records${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json: RecordsResponse = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('[API] Failed to fetch records from backend, using fallback:', err);
      return [];
    }
  },

  /**
   * Create a new saved record on the backend
   */
  async createRecord(payload: {
    title: string;
    resultDigit: number;
    digitTotals: Record<number, number>;
    grandTotal?: number;
    profit?: number;
    lose?: number;
    dateFormatted?: string;
    timeFormatted?: string;
    dateISO?: string;
    timestamp?: number;
  }): Promise<SavedRecord | null> {
    try {
      const res = await fetch(`${API_BASE}/records`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json: SingleRecordResponse = await res.json();
      return json.data;
    } catch (err) {
      console.warn('[API] Failed to create record on backend:', err);
      return null;
    }
  },

  /**
   * Delete a record by ID
   */
  async deleteRecord(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/records/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      return res.ok;
    } catch (err) {
      console.warn('[API] Failed to delete record on backend:', err);
      return false;
    }
  },

  /**
   * Clear all records
   */
  async clearAllRecords(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/records`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      return res.ok;
    } catch (err) {
      console.warn('[API] Failed to clear all records on backend:', err);
      return false;
    }
  },

  /**
   * Fetch active draft board from server
   */
  async getDraft(): Promise<DraftStateResponse['data'] | null> {
    try {
      const res = await fetch(`${API_BASE}/draft`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json: DraftStateResponse = await res.json();
      return json.data;
    } catch (err) {
      console.warn('[API] Failed to fetch draft:', err);
      return null;
    }
  },

  /**
   * Save draft state to server
   */
  async saveDraft(data: { digits: DigitData[]; selectedResultDigit?: number | null; quickMessages?: any[] }): Promise<void> {
    try {
      await fetch(`${API_BASE}/draft`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
    } catch (err) {
      // non-critical error
    }
  },

  /**
   * Reset draft state on server
   */
  async resetDraft(): Promise<void> {
    try {
      await fetch(`${API_BASE}/draft`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
    } catch (err) {
      // non-critical error
    }
  },

  /**
   * Fetch summary cards statistics: GRAND TOTAL, LOSE, HISAB
   */
  async getSummary(date?: string): Promise<{
    grandTotal: number;
    lose: number;
    hisab: number;
    totalRecords: number;
    digitFrequency: Record<number, number>;
  } | null> {
    try {
      const url = `${API_BASE}/summary${date ? `?date=${encodeURIComponent(date)}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json = await res.json();
      return json.data;
    } catch (err) {
      console.warn('[API] Failed to fetch summary:', err);
      return null;
    }
  },

  /**
   * Fetch statistics
   */
  async getStats(): Promise<StatsResponse['data'] | null> {
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json: StatsResponse = await res.json();
      return json.data;
    } catch (err) {
      console.warn('[API] Failed to fetch stats:', err);
      return null;
    }
  },

  /**
   * Fetch all client weekly ledger entries and lock metadata
   */
  async getClients(): Promise<{ clients: ClientLedgerEntry[]; meta: ClientMetaInfo }> {
    try {
      const res = await fetch(`${API_BASE}/clients`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json = await res.json();
      return {
        clients: Array.isArray(json.data) ? json.data : [],
        meta: json.meta && Array.isArray(json.meta.lockedDays)
          ? json.meta
          : { lockedDays: [], hasEditPassword: false },
      };
    } catch (err) {
      console.warn('[API] Failed to fetch clients:', err);
      return { clients: [], meta: { lockedDays: [], hasEditPassword: false } };
    }
  },

  /**
   * Add a new client (Name only)
   */
  async addClient(name: string): Promise<{ success: boolean; data?: ClientLedgerEntry; clients?: ClientLedgerEntry[]; meta?: ClientMetaInfo; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to add client' };
      }
      return { success: true, data: json.data, clients: json.clients, meta: json.meta };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Rename a client
   */
  async updateClientName(clientId: string, name: string): Promise<{ success: boolean; data?: ClientLedgerEntry; clients?: ClientLedgerEntry[]; meta?: ClientMetaInfo; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/${encodeURIComponent(clientId)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to update client' };
      }
      return { success: true, data: json.data, clients: json.clients, meta: json.meta };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Save & Lock a day (autofills blank cells with 0 and locks further edits without password)
   */
  async lockClientDay(
    day: WeekDayKey,
    editPassword?: string
  ): Promise<{ success: boolean; clients?: ClientLedgerEntry[]; meta?: ClientMetaInfo; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/lock-day`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ day, editPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to save & lock day' };
      }
      return { success: true, clients: json.clients, meta: json.meta };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Verify edit password to receive a temporary unlock token for a locked day cell edit
   */
  async unlockClientDay(
    day: WeekDayKey,
    password: string
  ): Promise<{ success: boolean; unlockToken?: string; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/unlock-day`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ day, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Incorrect password' };
      }
      return { success: true, unlockToken: json.unlockToken };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Update a specific day (mon-sat) amount for a client
   */
  async updateClientDay(
    clientId: string,
    day: WeekDayKey,
    amount: number | null,
    unlockToken?: string
  ): Promise<{ success: boolean; locked?: boolean; data?: ClientLedgerEntry; clients?: ClientLedgerEntry[]; meta?: ClientMetaInfo; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/${encodeURIComponent(clientId)}/day`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ day, amount, unlockToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          success: false,
          locked: Boolean(json.locked),
          message: json.message || 'Failed to update amount',
        };
      }
      return { success: true, data: json.data, clients: json.clients, meta: json.meta };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Delete a client row
   */
  async deleteClient(clientId: string): Promise<{ success: boolean; clients?: ClientLedgerEntry[]; meta?: ClientMetaInfo; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/${encodeURIComponent(clientId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to delete client' };
      }
      return { success: true, clients: json.clients, meta: json.meta };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },

  /**
   * Upload generated client settlement PDF/PNG briefly to get an HTTPS Content-Disposition download URL
   */
  async uploadClientPrintFile(payload: {
    fileName: string;
    mimeType: 'application/pdf' | 'image/png';
    base64: string;
  }): Promise<{ success: boolean; downloadUrl?: string; viewUrl?: string; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/clients/print-file`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || 'Failed to prepare download' };
      }
      return {
        success: true,
        downloadUrl: json.downloadUrl,
        viewUrl: json.viewUrl,
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  },
};
