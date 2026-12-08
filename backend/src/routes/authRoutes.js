import { Router } from 'express';
import crypto from 'crypto';
import User from '../models/User.js';

const router = Router();

// In-memory active tokens map
const activeSessions = new Map();

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex');
}

function verifyPassword(password, salt, storedHash) {
  const hash = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

// Seed default users in MongoDB if not already present
async function ensureDefaultUsers() {
  const defaultCredentials = [
    { userId: 'user-1', username: 'user1', name: 'User 1', color: 'indigo', avatar: 'U1', pass: '12345' },
    { userId: 'user-2', username: 'user2', name: 'User 2', color: 'emerald', avatar: 'U2', pass: '12345' },
    { userId: 'user-3', username: 'user3', name: 'User 3', color: 'amber', avatar: 'U3', pass: '12345' },
  ];

  for (const cred of defaultCredentials) {
    const exists = await User.findOne({ username: cred.username });
    if (!exists) {
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(cred.pass, salt);
      await User.create({
        userId: cred.userId,
        username: cred.username,
        name: cred.name,
        color: cred.color,
        avatar: cred.avatar,
        salt,
        passwordHash,
      });
    }
  }
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password required' });
    }

    await ensureDefaultUsers();

    const user = await User.findOne({ username: username.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const isValid = verifyPassword(password, user.salt, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const token = `tok_${crypto.randomBytes(24).toString('hex')}`;
    const userPayload = {
      id: user.userId,
      username: user.username,
      name: user.name,
      color: user.color,
      avatar: user.avatar,
    };

    activeSessions.set(token, { user: userPayload, createdAt: Date.now() });

    return res.status(200).json({
      success: true,
      token,
      user: userPayload,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/me', (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token || !activeSessions.has(token)) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const session = activeSessions.get(token);
  return res.status(200).json({ success: true, user: session.user });
});

router.post('/logout', (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token) {
    activeSessions.delete(token);
  }
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export default router;
