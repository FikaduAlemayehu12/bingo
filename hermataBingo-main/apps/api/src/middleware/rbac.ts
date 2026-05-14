import { Response, NextFunction } from 'express';
import { AuthRequest } from '../lib/auth.js';

export type Permission = 
  | 'users.manage'
  | 'users.read'
  | 'roles.manage'
  | 'roles.read'
  | 'games.create'
  | 'games.manage'
  | 'games.control'
  | 'games.read'
  | 'games.read_scoped'
  | 'payouts.create'
  | 'payouts.process'
  | 'payouts.read'
  | 'audit.read_all'
  | 'audit.export';

export const PERMISSIONS: Record<Permission, string> = {
  'users.manage': 'users.manage',
  'users.read': 'users.read',
  'roles.manage': 'roles.manage',
  'roles.read': 'roles.read',
  'games.create': 'games.create',
  'games.manage': 'games.manage',
  'games.control': 'games.control',
  'games.read': 'games.read',
  'games.read_scoped': 'games.read_scoped',
  'payouts.create': 'payouts.create',
  'payouts.process': 'payouts.process',
  'payouts.read': 'payouts.read',
  'audit.read_all': 'audit.read_all',
  'audit.export': 'audit.export',
};

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

export function requirePermission(...permissions: Permission[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (req.user.isSuperAdmin) {
      return next();
    }

    const hasPermission = permissions.some(p => req.user!.permissions.includes(p));
    
    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'Permission denied', 
        required: permissions 
      });
    }

    next();
  };
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (req.user.isSuperAdmin) {
      return next();
    }

    const hasRole = roles.some(role => req.user!.roleId === role);

    if (!hasRole) {
      return res.status(403).json({
        error: 'Role requirement not met',
        required: roles
      });
    }

    next();
  };
}