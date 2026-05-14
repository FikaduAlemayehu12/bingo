import { Router, Response } from 'express';
import { query } from '../lib/db.js';
import { authenticate, AuthRequest } from '../lib/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = Router();

router.get('/', authenticate, asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const offset = (page - 1) * limit;

  let sql = `
    SELECT al.*, u.username 
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  let paramIndex = 1;

  if (!req.user!.isSuperAdmin) {
    sql += ` AND al.user_id = $${paramIndex++}`;
    params.push(req.user!.userId);
  }

  if (req.query.action) {
    sql += ` AND al.action LIKE $${paramIndex++}`;
    params.push(`%${req.query.action}%`);
  }

  if (req.query.resourceType) {
    sql += ` AND al.resource_type = $${paramIndex++}`;
    params.push(req.query.resourceType);
  }

  if (req.query.from) {
    sql += ` AND al.created_at >= $${paramIndex++}`;
    params.push(req.query.from);
  }

  if (req.query.to) {
    sql += ` AND al.created_at <= $${paramIndex++}`;
    params.push(req.query.to);
  }

  sql += ` ORDER BY al.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, offset);

  const result = await query(sql, params);
  
  const countResult = await query(
    `SELECT COUNT(*) as total FROM audit_logs WHERE user_id = $1`,
    [req.user!.userId]
  );

  res.json({
    logs: result.rows,
    pagination: {
      page,
      limit,
      total: parseInt(countResult.rows[0].total),
    },
  });
}));

router.get('/export', authenticate, requirePermission('audit.export'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const { from, to, format } = req.query;

  let sql = `
    SELECT al.*, u.username 
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  let paramIndex = 1;

  if (from) {
    sql += ` AND al.created_at >= $${paramIndex++}`;
    params.push(from);
  }

  if (to) {
    sql += ` AND al.created_at <= $${paramIndex++}`;
    params.push(to);
  }

  sql += ` ORDER BY al.created_at DESC LIMIT 10000`;
  params.push(10000);

  const result = await query(sql, params);

  if (format === 'csv') {
    const headers = ['Timestamp', 'User', 'Action', 'Resource Type', 'Resource ID', 'IP Address'];
    const rows = result.rows.map((log: Record<string, unknown>) => [
      log.created_at,
      log.username,
      log.action,
      log.resource_type,
      log.resource_id,
      log.ip_address,
    ].join(','));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=audit_logs.csv');
    return res.send([headers.join(','), ...rows].join('\n'));
  }

  res.json({ logs: result.rows });
}));

export { router as auditRouter };