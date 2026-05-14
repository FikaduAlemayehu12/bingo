import { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';

const loginLimiter = new RateLimiterMemory({
  points: 3, // 1st attempt + 2 correction chances
  duration: 60 * 20,
  blockDuration: 60 * 20,
});

const apiLimiter = new RateLimiterMemory({
  points: 100,
  duration: 60,
  blockDuration: 60 * 5,
});

const payoutLimiter = new RateLimiterMemory({
  points: 10,
  duration: 60 * 60,
  blockDuration: 60 * 60 * 24,
});

async function getClientIp(req: Request): Promise<string> {
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0] 
    || req.socket?.remoteAddress 
    || 'unknown';
}

export async function rateLimitLogin(req: Request, res: Response, next: NextFunction) {
  const ip = await getClientIp(req);
  
  try {
    await loginLimiter.consume(ip);
    next();
  } catch {
    return res.status(429).json({ 
      error: 'Too many login attempts. Please try again later.',
      retryAfter: 1200
    });
  }
}

export async function rateLimitApi(req: Request, res: Response, next: NextFunction) {
  const ip = await getClientIp(req);
  
  try {
    await apiLimiter.consume(ip);
    next();
  } catch {
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }
}

export async function rateLimitPayout(req: Request, res: Response, next: NextFunction) {
  const ip = await getClientIp(req);
  
  try {
    await payoutLimiter.consume(ip);
    next();
  } catch {
    return res.status(429).json({ 
      error: 'Payout rate limit exceeded',
      retryAfter: 86400
    });
  }
}