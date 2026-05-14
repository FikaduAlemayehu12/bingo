import { Router, Response } from 'express';
import { z } from 'zod';
import * as gameService from '../services/gameService.js';
import { authenticate, AuthRequest } from '../lib/auth.js';
import { validate } from '../middleware/validation.js';
import { requirePermission } from '../middleware/rbac.js';
import { createAuditLog, getClientInfo } from '../services/audit/auditLogger.js';
import { broadcastDraw } from '../server.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = Router();

const createGameSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  config: z.object({}).optional(),
  payoutPolicy: z.object({}).optional(),
});

const updateGameSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  config: z.object({}).optional(),
  payoutPolicy: z.object({}).optional(),
});

router.get('/', authenticate, requirePermission('games.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const games = await gameService.findGamesByUser(req.user!.userId, req.user!.isSuperAdmin);
  res.json({ games });
}));

router.post('/', authenticate, requirePermission('games.create'), validate(createGameSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.createGame(req.body, req.user!.userId);
  
  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.create',
    resourceType: 'game',
    resourceId: game.id,
    details: { name: game.name },
    ...clientInfo,
  });

  res.status(201).json(game);
}));

router.get('/last-config', authenticate, requirePermission('games.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const config = await gameService.getLastGameConfig(req.user!.userId);
  if (!config) {
    return res.status(404).json({ error: 'No previous game found' });
  }
  res.json(config);
}));

router.get('/:id', authenticate, requirePermission('games.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.findGameById(req.params.id);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }

  res.json(game);
}));

router.patch('/:id', authenticate, requirePermission('games.manage'), validate(updateGameSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.updateGame(req.params.id, req.body);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.update',
    resourceType: 'game',
    resourceId: req.params.id,
    details: { updated_fields: Object.keys(req.body) },
    ...clientInfo,
  });

  res.json(game);
}));

router.delete('/:id', authenticate, requirePermission('games.manage'), asyncHandler(async (req: AuthRequest, res: Response) => {
  await gameService.deleteGame(req.params.id);

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.delete',
    resourceType: 'game',
    resourceId: req.params.id,
    ...clientInfo,
  });

  res.status(204).send();
}));

router.post('/:id/start', authenticate, requirePermission('games.control'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.startGame(req.params.id);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found or already started' });
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.start',
    resourceType: 'game',
    resourceId: req.params.id,
    ...clientInfo,
  });

  res.json(game);
}));

router.post('/:id/pause', authenticate, requirePermission('games.control'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.pauseGame(req.params.id);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found or not active' });
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.pause',
    resourceType: 'game',
    resourceId: req.params.id,
    ...clientInfo,
  });

  res.json(game);
}));

router.post('/:id/close', authenticate, requirePermission('games.control'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const game = await gameService.closeGame(req.params.id);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found or already closed' });
  }

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: req.user!.userId,
    action: 'game.close',
    resourceType: 'game',
    resourceId: req.params.id,
    ...clientInfo,
  });

  res.json(game);
}));

router.get('/:id/rounds', authenticate, requirePermission('games.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const rounds = await gameService.getRounds(req.params.id);
  res.json({ rounds });
}));

router.post('/:id/rounds', authenticate, requirePermission('games.control'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const round = await gameService.createRound(req.params.id);
  res.status(201).json(round);
}));


router.post('/:id/draw', authenticate, requirePermission('games.control'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await gameService.drawNumber(req.params.id);
  
  if (!result) {
    return res.status(400).json({ error: 'Cannot draw number. Check if round is active and not full.' });
  }

  broadcastDraw(req.params.id, result.number, result.roundId);

  res.json(result);
}));

router.post('/:id/claim', authenticate, requirePermission('games.read'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const { cardIndex, pattern } = req.body;
  const result = await gameService.claimWin(req.params.id, req.user!.userId, cardIndex, pattern);
  res.json(result);
}));

router.get('/stats-detailed', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { from, to } = req.query;
  const userId = req.user!.isSuperAdmin ? undefined : req.user!.userId;
  const stats = await gameService.getGameStatsDetailed(from as string, to as string, userId);
  res.json(stats);
}));

export { router as gamesRouter };
