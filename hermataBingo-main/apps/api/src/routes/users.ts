import { Router, Response } from 'express';
import { z } from 'zod';
import * as userService from '../services/userService.js';
import { authenticate, AuthRequest } from '../lib/auth.js';
import { validate } from '../middleware/validation.js';
import { requirePermission } from '../middleware/rbac.js';
import { createAuditLog, getClientInfo } from '../services/audit/auditLogger.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = Router();

const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
  roleId: z.string().uuid().optional(),
  initialBalance: z.number().optional(),
});

const updateUserSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  roleId: z.string().uuid().optional(),
  password: z.string().min(6).optional(),
  is_active: z.boolean().optional(),
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

const refillSchema = z.object({
  code: z.string().min(1),
});

const addBalanceSchema = z.object({
  amount: z.number().positive(),
});

router.get('/', authenticate, requirePermission('users.read'), asyncHandler(async (_req: AuthRequest, res: Response) => {
  const users = await userService.getAllUsers();
  res.json({ users });
}));

router.get('/roles', authenticate, asyncHandler(async (_req: AuthRequest, res: Response) => {
  const roles = await userService.getAllRoles();
  res.json({ roles });
}));

router.post('/', authenticate, requirePermission('users.manage'), validate(createUserSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.createUser(req.body);
  
  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'user.create',
    resourceType: 'user',
    resourceId: user.id,
    details: { username: user.username, email: user.email },
    ...clientInfo,
  });

  res.status(201).json(user);
}));

router.get('/:id', authenticate, requirePermission('users.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.findUserById(req.params.id);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
}));

router.patch('/me/password', authenticate, validate(changePasswordSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    await userService.changePassword(req.user!.userId, req.body.oldPassword, req.body.newPassword);
    
    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: req.user!.userId,
      action: 'user.password_change',
      resourceType: 'user',
      resourceId: req.user!.userId,
      ...clientInfo,
    });
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}));

router.patch('/:id/reset-password', authenticate, requirePermission('users.manage'), validate(z.object({ password: z.string().min(6) })), asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    await userService.resetPassword(req.params.id, req.body.password);
    
    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: req.user!.userId,
      action: 'user.password_reset',
      resourceType: 'user',
      resourceId: req.params.id,
      ...clientInfo,
    });
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}));

router.get('/:id/stats', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  if (req.user!.userId !== req.params.id && !req.user!.permissions.includes('users.read')) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  
  try {
    const stats = await userService.getUserStats(req.params.id);
    res.json(stats);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
}));

router.post('/:id/refill', authenticate, validate(refillSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (req.user!.userId !== req.params.id && !req.user!.permissions.includes('users.manage')) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  
  try {
    const result = await userService.applyRefillCode(req.params.id, req.body.code);
    
    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: req.user!.userId,
      action: 'user.refill',
      resourceType: 'user',
      resourceId: req.params.id,
      details: { amount: result.amount },
      ...clientInfo,
    });
    
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}));

router.post('/:id/add-balance', authenticate, requirePermission('users.manage'), validate(addBalanceSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const result = await userService.addBalance(req.params.id, req.body.amount);
    
    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: req.user!.userId,
      action: 'user.add_balance',
      resourceType: 'user',
      resourceId: req.params.id,
      details: { amount: req.body.amount, newBalance: result.newBalance },
      ...clientInfo,
    });
    
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}));

router.patch('/:id', authenticate, requirePermission('users.manage'), validate(updateUserSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.updateUser(req.params.id, req.body);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'user.update',
    resourceType: 'user',
    resourceId: req.params.id,
    details: { updated_fields: Object.keys(req.body) },
    ...clientInfo,
  });

  res.json(user);
}));

router.delete('/:id', authenticate, requirePermission('users.manage'), asyncHandler(async (req: AuthRequest, res: Response) => {
  await userService.deleteUser(req.params.id);

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'user.delete',
    resourceType: 'user',
    resourceId: req.params.id,
    ...clientInfo,
  });

  res.status(204).send();
}));

export { router as usersRouter };