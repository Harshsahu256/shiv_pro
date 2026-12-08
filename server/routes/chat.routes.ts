/**
 * Chat & Real-Time Sync Routes
 * Handles group chat messages, calculation entries, undo, and Server-Sent Events (SSE).
 */
import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { ChatService } from '../services/chat.service.js';
import { AuthService } from '../services/auth.service.js';
import { SSEService } from '../services/sse.service.js';

const router = Router();

/**
 * GET /api/chat/messages
 * Retrieve all chat messages
 */
router.get('/messages', (_req: Request, res: Response) => {
  const messages = ChatService.getMessages();
  res.json({
    success: true,
    data: messages,
  });
});

/**
 * POST /api/chat/messages
 * Send a new chat message or amount calculation entry
 */
router.post('/messages', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const user = AuthService.verifySession(authHeader);

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required to post entries',
    });
    return;
  }

  const { id, rawText, type, digits, amountPerDigit, totalAmount, lineDetails, previousTotals } = req.body || {};

  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    res.status(400).json({
      success: false,
      message: 'Input cannot be empty. Please enter an entry (e.g. 1.2.3=100).',
    });
    return;
  }

  // Validate that entries strictly follow the supported digit=amount format
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    res.status(400).json({
      success: false,
      message: 'Please enter a valid entry.',
    });
    return;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineLabel = lines.length > 1 ? ` (Line ${i + 1})` : '';

    if (!line.includes('=')) {
      res.status(400).json({
        success: false,
        message: `Missing "=" in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
      });
      return;
    }

    const parts = line.split('=');
    if (parts.length > 2) {
      res.status(400).json({
        success: false,
        message: `Only one "=" allowed per entry in "${line}"${lineLabel}.`,
      });
      return;
    }
    if (parts.length < 2) {
      res.status(400).json({
        success: false,
        message: `Incomplete entry in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
      });
      return;
    }

    const leftPart = parts[0].trim();
    const rightPart = parts[1].trim();

    if (!leftPart) {
      res.status(400).json({
        success: false,
        message: `Missing digits before "=" in "${line}"${lineLabel}.`,
      });
      return;
    }
    if (!rightPart) {
      res.status(400).json({
        success: false,
        message: `Missing amount after "=" in "${line}"${lineLabel}.`,
      });
      return;
    }

    if (/[^0-9.,+\s]/.test(leftPart)) {
      res.status(400).json({
        success: false,
        message: `Invalid character in digits "${leftPart}"${lineLabel}. Only digits 0-9 are allowed.`,
      });
      return;
    }

    const cleanAmt = rightPart.replace(/[₹,\s]/g, '').trim();
    if (!/^-?\d+(\.\d+)?$/.test(cleanAmt) || parseFloat(cleanAmt) === 0) {
      res.status(400).json({
        success: false,
        message: `Invalid amount "${rightPart}" in "${line}"${lineLabel}.`,
      });
      return;
    }
  }

  const result = ChatService.sendMessage(user, {
    id: typeof id === 'string' && id.trim() ? id.trim() : undefined,
    rawText: rawText.trim(),
    type,
    digits,
    amountPerDigit,
    totalAmount,
    lineDetails,
    previousTotals,
  });


  res.status(201).json({
    success: true,
    data: result.message,
    draft: result.draft,
  });
});

/**
 * DELETE /api/chat/messages/:id
 * Delete a specific chat message (only by its sender) and reverse its calculation
 */
router.delete('/messages/:id', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const userIdHeader = req.headers['x-user-id'] as string;
  const user = AuthService.verifySession(authHeader, userIdHeader);

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required to delete messages',
    });
    return;
  }

  const messageId = req.params.id;
  const result = ChatService.deleteMessage(user, messageId);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: result.error || 'Failed to delete message',
    });
    return;
  }

  res.json({
    success: true,
    data: result,
  });
});

/**
 * POST /api/chat/clear
 * Clear all chat messages for a fresh session
 */
router.post('/clear', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const userIdHeader = req.headers['x-user-id'] as string;
  const user = AuthService.verifySession(authHeader, userIdHeader);

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required to clear chat',
    });
    return;
  }

  ChatService.clearChat('Cleared on record save for fresh session');
  res.json({ success: true });
});



/**
 * GET /api/chat/stream
 * Server-Sent Events (SSE) endpoint for real-time synchronization across all 3 users
 */
router.get('/stream', (req: Request, res: Response) => {
  const clientId = `client-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const authHeader = req.headers.authorization || (req.query.token ? `Bearer ${req.query.token}` : undefined);
  const user = AuthService.verifySession(authHeader as string | undefined);

  // Set SSE Headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Disable proxy buffering (e.g. Nginx)
  });

  res.flushHeaders?.();

  // Register client
  SSEService.addClient(clientId, res, user?.id);

  // Cleanup on connection close
  req.on('close', () => {
    SSEService.removeClient(clientId);
  });
});

export default router;
