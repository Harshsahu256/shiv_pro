import { Router } from 'express';
import ChatMessage from '../models/ChatMessage.js';
import Draft from '../models/Draft.js';

const router = Router();

// GET /api/chat/messages
router.get('/messages', async (_req, res) => {
  try {
    const messages = await ChatMessage.find().sort({ timestamp: 1 }).lean();
    return res.status(200).json({
      success: true,
      data: messages.map((m) => ({
        id: m.messageId || m._id?.toString(),
        userId: m.userId,
        userName: m.userName,
        userColor: m.userColor,
        userAvatar: m.userAvatar,
        rawText: m.rawText,
        type: m.type,
        digits: m.digits || [],
        amountPerDigit: m.amountPerDigit || 0,
        totalAmount: m.totalAmount || 0,
        timestamp: m.timestamp,
        lineDetails: m.lineDetails,
      })),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chat/messages
router.post('/messages', async (req, res) => {
  try {
    const { id, rawText, type, digits, amountPerDigit, totalAmount, lineDetails } = req.body || {};

    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return res.status(400).json({ success: false, message: 'Input cannot be empty. Please enter an entry (e.g. 1.2.3=100).' });
    }

    // Validate that entries strictly follow the supported digit=amount format
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      return res.status(400).json({ success: false, message: 'Please enter a valid entry.' });
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineLabel = lines.length > 1 ? ` (Line ${i + 1})` : '';

      if (!line.includes('=')) {
        return res.status(400).json({
          success: false,
          message: `Missing "=" in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
        });
      }

      const parts = line.split('=');
      if (parts.length > 2) {
        return res.status(400).json({
          success: false,
          message: `Only one "=" allowed per entry in "${line}"${lineLabel}.`,
        });
      }
      if (parts.length < 2) {
        return res.status(400).json({
          success: false,
          message: `Incomplete entry in "${line}"${lineLabel}. Format: digit=amount (e.g. 1.2.3=100)`,
        });
      }

      const leftPart = parts[0].trim();
      const rightPart = parts[1].trim();

      if (!leftPart) {
        return res.status(400).json({
          success: false,
          message: `Missing digits before "=" in "${line}"${lineLabel}.`,
        });
      }
      if (!rightPart) {
        return res.status(400).json({
          success: false,
          message: `Missing amount after "=" in "${line}"${lineLabel}.`,
        });
      }

      if (/[^0-9.,+\s]/.test(leftPart)) {
        return res.status(400).json({
          success: false,
          message: `Invalid character in digits "${leftPart}"${lineLabel}. Only digits 0-9 are allowed.`,
        });
      }

      const cleanAmt = rightPart.replace(/[₹,\s]/g, '').trim();
      if (!/^-?\d+(\.\d+)?$/.test(cleanAmt) || parseFloat(cleanAmt) === 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid amount "${rightPart}" in "${line}"${lineLabel}.`,
        });
      }
    }

    const now = Date.now();
    const msgId = id || `msg-${now}-${Math.random().toString(36).substring(2, 7)}`;

    const newMsg = await ChatMessage.create({
      messageId: msgId,
      userId: req.body.userId || 'user-1',
      userName: req.body.userName || 'User 1',
      userColor: req.body.userColor || 'indigo',
      userAvatar: req.body.userAvatar || 'U1',
      rawText: rawText.trim(),
      type: type || (digits && digits.length > 0 ? 'calculation' : 'chat'),
      digits: digits || [],
      amountPerDigit: amountPerDigit || 0,
      totalAmount: totalAmount || 0,
      timestamp: now,
      lineDetails: lineDetails || [],
    });

    const draft = await Draft.findOne({ key: 'active_draft' }).lean();

    return res.status(201).json({
      success: true,
      data: newMsg.toJSON(),
      draft,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
