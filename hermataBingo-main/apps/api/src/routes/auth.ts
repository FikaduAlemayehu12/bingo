import { Router, Response } from 'express';
import { z } from 'zod';
import * as userService from '../services/userService.js';
import { authenticate, AuthRequest } from '../lib/auth.js';
import { validate } from '../middleware/validation.js';
import { rateLimitLogin } from '../middleware/rate-limit.js';
import { createAuditLog, getClientInfo } from '../services/audit/auditLogger.js';
import { query } from '../lib/db.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});



router.post('/login', rateLimitLogin, validate(loginSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.login(req.body, req);

  if ('error' in result) {
    return res.status(401).json({ error: result.error });
  }

  res.cookie('accessToken', result.accessToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    user: result.user,
  });
}));

router.post('/refresh', asyncHandler(async (req: AuthRequest, res: Response) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token missing' });
  }

  const result = await userService.refresh(refreshToken);

  if ('error' in result) {
    return res.status(401).json({ error: result.error });
  }

  res.cookie('accessToken', result.accessToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ success: true });
}));

router.post('/logout', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const token = req.cookies.refreshToken;

  if (token) {
    await query(
      `DELETE FROM refresh_tokens WHERE token = $1`,
      [token]
    );
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'user.logout',
    resourceType: 'session',
    ...clientInfo,
  });

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out successfully' });
}));

router.get('/me', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.findUserById(req.user!.userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    role: user.role_name,
    permissions: user.permissions,
    isSuperAdmin: user.is_super_admin,
    lastLoginAt: user.last_login_at,
    createdAt: user.created_at,
  });
}));

export { router as authRouter };