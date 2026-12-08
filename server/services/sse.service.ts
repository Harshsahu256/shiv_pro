/**
 * Server-Sent Events (SSE) Real-time Synchronization Service
 * Broadcasts instant updates to all connected browser sessions for User 1, User 2, and User 3.
 */
import { Response } from 'express';

interface SSEClient {
  id: string;
  userId?: string;
  res: Response;
}

export class SSEService {
  private static clients: Map<string, SSEClient> = new Map();
  private static heartbeatTimer: NodeJS.Timeout | null = null;

  /**
   * Register a new SSE connection
   */
  static addClient(id: string, res: Response, userId?: string): void {
    this.clients.set(id, { id, userId, res });

    // Send initial connected event
    this.sendToClient(res, 'connected', {
      clientId: id,
      connectedClients: this.clients.size,
      timestamp: Date.now(),
    });

    if (!this.heartbeatTimer) {
      this.startHeartbeat();
    }
  }

  /**
   * Remove disconnected SSE client
   */
  static removeClient(id: string): void {
    this.clients.delete(id);
    if (this.clients.size === 0 && this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * Broadcast an event and payload to all connected clients
   */
  static broadcast(event: string, data: any): void {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.write(payload);
      } catch (err) {
        console.warn(`[SSE] Failed to write to client ${id}, removing:`, err);
        this.clients.delete(id);
      }
    }
  }

  /**
   * Send an event directly to a single response stream
   */
  private static sendToClient(res: Response, event: string, data: any): void {
    try {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch (err) {
      // client may already have closed
    }
  }

  /**
   * Heartbeat ping to keep HTTP connections active through proxies
   */
  private static startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.broadcast('ping', { timestamp: Date.now() });
    }, 15000);
  }

  /**
   * Get active connection count
   */
  static getActiveCount(): number {
    return this.clients.size;
  }
}
