import jwt, { SignOptions } from 'jsonwebtoken';
import { Request as ExpressRequest, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
  throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET and JWT_REFRESH_SECRET environment variables are required');
}

export interface TokenPayload {
  userId: string;
  username: string;
  roleId: string;
  permissions: string[];
  isSuperAdmin: boolean;
}

export interface AuthRequest extends ExpressRequest {
  user?: TokenPayload;
}

const accessTokenOptions: SignOptions = { expiresIn: '15m' };
const refreshTokenOptions: SignOptions = { expiresIn: '7d' };

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET!, accessTokenOptions);
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET!, refreshTokenOptions);
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET!) as unknown as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET!) as unknown as TokenPayload;
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.accessToken || req.headers.authorization?.substring(7);

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function requirePermission(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (req.user.isSuperAdmin || req.user.permissions.includes(permission)) {
      next();
    } else {
      return res.status(403).json({ error: 'Permission denied', required: permission });
    }
  };
}