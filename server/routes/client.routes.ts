/**
 * Client Weekly Ledger Routes
 * Authenticated CRUD endpoints for Client Sheet (Mon-Sat).
 */
import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { AuthService } from '../services/auth.service.js';
import { ClientService } from '../services/client.service.js';
import {
  isValidWeekDay,
  validateClientName,
  validateDayAmount,
} from '../models/client.model.js';

const router = Router();

function requireAuthenticatedUser(req: Request, res: Response) {
  const authHeader = req.headers.authorization;
  const userIdHeader = req.headers['x-user-id'] as string | undefined;
  const user = AuthService.verifySession(authHeader, userIdHeader);
  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
    return null;
  }
  return user;
}

/**
 * GET /api/clients
 * Fetch all clients, Mon-Sat amounts, and locked day metadata
 */
router.get('/', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const clients = ClientService.listClients();
  res.json({
    success: true,
    data: clients,
    meta: ClientService.getPublicMeta(),
  });
});

/**
 * POST /api/clients
 * Add a new client (Name only)
 */
router.post('/', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const validation = validateClientName(req.body?.name);
  if (!validation.valid || !validation.cleanName) {
    res.status(400).json({
      success: false,
      message: validation.error || 'Invalid client name',
    });
    return;
  }

  const created = ClientService.addClient(validation.cleanName);
  res.status(201).json({
    success: true,
    data: created,
    clients: ClientService.listClients(),
    meta: ClientService.getPublicMeta(),
  });
});

/**
 * POST /api/clients/lock-day
 * Auto-fill empty cells for the printed day with 0, save edit password on first use, and lock the day
 */
router.post('/lock-day', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { day, editPassword } = req.body || {};
  if (!isValidWeekDay(day)) {
    res.status(400).json({
      success: false,
      message: 'Day must be one of mon, tue, wed, thu, fri, sat',
    });
    return;
  }

  const result = ClientService.lockDayAndAutofillZero(day, editPassword);
  if (!result.success) {
    res.status(400).json({
      success: false,
      message: result.error || 'Failed to save and lock day.',
    });
    return;
  }

  res.json({
    success: true,
    clients: result.clients,
    meta: result.meta,
  });
});

/**
 * POST /api/clients/unlock-day
 * Verify edit password to receive a temporary unlock token for editing a locked day
 */
router.post('/unlock-day', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { day, password } = req.body || {};
  if (!isValidWeekDay(day)) {
    res.status(400).json({
      success: false,
      message: 'Day must be one of mon, tue, wed, thu, fri, sat',
    });
    return;
  }

  const result = ClientService.issueUnlockToken(user.id, day, password);
  if (!result.success || !result.unlockToken) {
    res.status(403).json({
      success: false,
      message: result.error || 'Invalid password.',
    });
    return;
  }

  res.json({
    success: true,
    unlockToken: result.unlockToken,
  });
});

/**
 * PUT /api/clients/:id
 * Rename an existing client
 */
router.put('/:id', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const validation = validateClientName(req.body?.name);
  if (!validation.valid || !validation.cleanName) {
    res.status(400).json({
      success: false,
      message: validation.error || 'Invalid client name',
    });
    return;
  }

  const updated = ClientService.updateClientName(req.params.id, validation.cleanName);
  if (!updated) {
    res.status(404).json({
      success: false,
      message: 'Client not found',
    });
    return;
  }

  res.json({
    success: true,
    data: updated,
    clients: ClientService.listClients(),
    meta: ClientService.getPublicMeta(),
  });
});

/**
 * PATCH /api/clients/:id/day
 * Update a specific day's amount (mon-sat) for a client (enforces lock check + unlockToken)
 */
router.patch('/:id/day', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { day, amount, unlockToken } = req.body || {};

  if (!isValidWeekDay(day)) {
    res.status(400).json({
      success: false,
      message: 'Day must be one of mon, tue, wed, thu, fri, sat',
    });
    return;
  }

  if (ClientService.isDayLocked(day)) {
    const validToken = ClientService.verifyUnlockToken(unlockToken, user.id, day);
    if (!validToken) {
      res.status(403).json({
        success: false,
        locked: true,
        message: 'This day is locked after print. Enter edit password to modify.',
      });
      return;
    }
  }

  const amtValidation = validateDayAmount(amount);
  if (!amtValidation.valid) {
    res.status(400).json({
      success: false,
      message: amtValidation.error || 'Invalid amount',
    });
    return;
  }

  const updated = ClientService.updateClientDay(
    req.params.id,
    day,
    amtValidation.value ?? null
  );

  if (!updated) {
    res.status(404).json({
      success: false,
      message: 'Client not found',
    });
    return;
  }

  if (ClientService.isDayLocked(day) && unlockToken) {
    ClientService.consumeUnlockToken(unlockToken);
  }

  res.json({
    success: true,
    data: updated,
    clients: ClientService.listClients(),
    meta: ClientService.getPublicMeta(),
  });
});

/**
 * DELETE /api/clients/:id
 * Delete a client row
 */
router.delete('/:id', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const deleted = ClientService.deleteClient(req.params.id);
  if (!deleted) {
    res.status(404).json({
      success: false,
      message: 'Client not found',
    });
    return;
  }

  res.json({
    success: true,
    clients: ClientService.listClients(),
    meta: ClientService.getPublicMeta(),
  });
});

/**
 * Ephemeral in-memory print PDF/image store for real HTTPS Content-Disposition downloads
 * (Required on Android WebView / mobile File Manager where blob: URLs fail)
 */
interface EphemeralPrintFile {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  expiresAt: number;
}

const PRINT_FILE_TTL_MS = 5 * 60 * 1000;
const ephemeralPrintFiles = new Map<string, EphemeralPrintFile>();

function pruneExpiredPrintFiles() {
  const now = Date.now();
  for (const [key, entry] of ephemeralPrintFiles.entries()) {
    if (entry.expiresAt <= now) {
      ephemeralPrintFiles.delete(key);
    }
  }
  while (ephemeralPrintFiles.size > 50) {
    const oldestKey = ephemeralPrintFiles.keys().next().value;
    if (!oldestKey) break;
    ephemeralPrintFiles.delete(oldestKey);
  }
}

/**
 * POST /api/clients/print-file
 * Authenticated upload of rendered client settlement PDF for mobile download
 */
router.post('/print-file', (req: Request, res: Response) => {
  const user = requireAuthenticatedUser(req, res);
  if (!user) return;

  const { fileName, mimeType, base64 } = req.body || {};

  if (mimeType !== 'application/pdf' && mimeType !== 'image/png') {
    res.status(400).json({ success: false, message: 'Unsupported file type.' });
    return;
  }
  if (typeof base64 !== 'string' || base64.length === 0 || base64.length > 6_000_000) {
    res.status(400).json({ success: false, message: 'Invalid or oversized file payload.' });
    return;
  }

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length < 16 || buffer.length > 4_000_000) {
    res.status(400).json({ success: false, message: 'Invalid file size.' });
    return;
  }

  // Validate magic bytes
  if (mimeType === 'application/pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    res.status(400).json({ success: false, message: 'Invalid PDF header.' });
    return;
  }
  if (
    mimeType === 'image/png' &&
    !(buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)
  ) {
    res.status(400).json({ success: false, message: 'Invalid PNG header.' });
    return;
  }

  const ext = mimeType === 'application/pdf' ? '.pdf' : '.png';
  const rawName = typeof fileName === 'string' && fileName.trim() ? fileName.trim() : `Client_Sheet${ext}`;
  const safeBase = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.+$/, '');
  const cleanFileName = safeBase.toLowerCase().endsWith(ext) ? safeBase : `${safeBase}${ext}`;

  pruneExpiredPrintFiles();
  const token = crypto.randomBytes(24).toString('hex');
  ephemeralPrintFiles.set(token, {
    buffer,
    mimeType,
    fileName: cleanFileName,
    expiresAt: Date.now() + PRINT_FILE_TTL_MS,
  });

  res.status(201).json({
    success: true,
    token,
    downloadUrl: `/api/clients/print-file/${token}?dl=1`,
    viewUrl: `/api/clients/print-file/${token}`,
  });
});

/**
 * GET /api/clients/print-file/:token
 * Serves the ephemeral PDF/PNG with Content-Disposition: attachment for mobile File Manager downloads
 */
router.get('/print-file/:token', (req: Request, res: Response) => {
  const { token } = req.params;
  if (!/^[a-f0-9]{48}$/.test(token)) {
    res.status(400).json({ success: false, message: 'Invalid file token.' });
    return;
  }

  pruneExpiredPrintFiles();
  const entry = ephemeralPrintFiles.get(token);
  if (!entry) {
    res.status(404).json({ success: false, message: 'File expired or not found.' });
    return;
  }

  const isDownload = req.query.dl === '1' || req.query.dl === 'true';
  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('Content-Length', String(entry.buffer.length));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${entry.fileName}"`
  );
  res.send(entry.buffer);
});

export default router;
