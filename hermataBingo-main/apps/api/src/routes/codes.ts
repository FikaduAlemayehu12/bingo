import { Router, Response } from 'express';
import { z } from 'zod';
import * as codeService from '../services/codeService.js';
import { authenticate, AuthRequest } from '../lib/auth.js';
import { validate } from '../middleware/validation.js';
import { requirePermission } from '../middleware/rbac.js';
import { rateLimitPayout } from '../middleware/rate-limit.js';
import { createAuditLog, getClientInfo } from '../services/audit/auditLogger.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = Router();

const createCodesSchema = z.object({
  gameId: z.string().uuid(),
  count: z.number().int().min(1).max(1000),
  amount: z.number().positive(),
  expiresAt: z.string().datetime().optional(),
});

const redeemSchema = z.object({
  code: z.string().length(14),
});

const createRefillCodesSchema = z.object({
  count: z.number().int().min(1).max(1000),
  amount: z.number().positive(),
});

router.post('/refill/generate', authenticate, requirePermission('users.manage'), validate(createRefillCodesSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const codes = await codeService.createRefillCodes(
      req.body.count,
      req.body.amount,
      req.user!.userId
    );

    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: req.user!.userId,
      action: 'refill_code.create',
      resourceType: 'refill_code',
      resourceId: codes[0]?.id,
      details: { count: req.body.count, amount: req.body.amount },
      ...clientInfo,
    });

    res.status(201).json({ codes: codes.map((c: any) => ({ code: c.code, amount: c.amount })) });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}));

router.post('/generate', authenticate, requirePermission('payouts.create'), validate(createCodesSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const { gameId, count, amount, expiresAt } = req.body;
  
  const codes = await codeService.createPayoutCodes(
    gameId,
    count,
    amount,
    req.user!.userId,
    expiresAt ? new Date(expiresAt) : undefined
  );

  res.status(201).json({ codes: codes.map((c: { code: string; amount: number }) => ({ code: c.code, amount: c.amount })) });
}));

router.post('/redeem', authenticate, requirePermission('payouts.process'), rateLimitPayout, validate(redeemSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await codeService.redeemPayoutCode(req.body.code, req.user!.userId, req);

  if ('error' in result) {
    return res.status(400).json(result);
  }

  res.json(result);
}));

router.get('/validate/:code', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await codeService.validateCode(req.params.code);
  res.json(result);
}));

router.get('/game/:gameId', authenticate, requirePermission('payouts.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const codes = await codeService.getPayoutCodes(req.params.gameId, req.query.status as string | undefined);
  res.json({ codes });
}));

export { router as codesRouter };