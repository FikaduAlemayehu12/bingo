import { Request } from 'express';
import { query } from '../../lib/db.js';
import { randomUUID } from 'crypto';

export type AuditAction = 
  | 'user.login'
  | 'user.logout'
  | 'user.create'
  | 'user.update'
  | 'user.delete'
  | 'user.password_change'
  | 'user.refill'
  | 'user.add_balance'
  | 'user.password_reset'
  | 'role.create'
  | 'role.update'
  | 'role.assign'
  | 'game.create'
  | 'game.start'
  | 'game.pause'
  | 'game.close'
  | 'game.update'
  | 'game.delete'
  | 'payout_code.create'
  | 'payout_code.redeem'
  | 'payout_code.expire'
  | 'refill_code.create';

export type AuditResourceType = 
  | 'user'
  | 'role'
  | 'game'
  | 'payout_code'
  | 'refill_code'
  | 'session'
  | 'system';

export interface AuditLogParams {
  userId?: string;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuditLog(params: AuditLogParams) {
  const { userId, action, resourceType, resourceId, details, ipAddress, userAgent } = params;

  try {
    const id = randomUUID();
    await query(
      `INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, userId, action, resourceType, resourceId, JSON.stringify(details || {}), ipAddress, userAgent]
    );
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

export function getClientInfo(req: Request) {
  return {
    ipAddress: (req.headers['x-forwarded-for'] as string)?.split(',')[0] 
      || req.socket?.remoteAddress 
      || 'unknown',
    userAgent: req.headers['user-agent'] || 'unknown',
  };
}

export async function logSecurityEvent(
  userId: string | undefined,
  event: string,
  details: Record<string, unknown>
) {
  await createAuditLog({
    userId,
    action: event as AuditAction,
    resourceType: 'system',
    details: { ...details, severity: 'security' },
  });
}