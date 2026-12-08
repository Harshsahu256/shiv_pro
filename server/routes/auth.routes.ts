/**
 * Authentication Routes
 * Handles user login, profile retrieval, logout, and member directory.
 */
import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';

const router = Router();

/**
 * POST /api/auth/login
 * Body: { username, password }
 */
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body || {};
  const result = AuthService.login(username, password);

  if (!result.success) {
    res.status(401).json({
      success: false,
      message: result.message || 'Authentication failed',
    });
    return;
  }

  res.json({
    success: true,
    token: result.token,
    user: result.user,
    message: `Logged in successfully as ${result.user?.name}`,
  });
});

/**
 * GET /api/auth/me
 * Header: Authorization: Bearer <token>
 */
router.get('/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const user = AuthService.verifySession(authHeader);

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Unauthorized or session expired',
    });
    return;
  }

  res.json({
    success: true,
    user,
  });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  AuthService.logout(authHeader);
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * GET /api/auth/users
 * Returns public directory of authorized users
 */
router.get('/users', (_req: Request, res: Response) => {
  const users = AuthService.getPublicUsers();
  res.json({
    success: true,
    data: users,
  });
});

export default router;
