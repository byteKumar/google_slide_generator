import type { Request, Response, NextFunction } from 'express';
import { getSession } from '../lib/session';

// Extend Request interface to include user property
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        accessToken?: string;
        refreshToken?: string;
        expiry?: Date;
      };
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getSession(req);
  
  if (!user) {
    return res.status(401).json({ 
      error: 'Authentication required',
      redirectTo: '/login'
    });
  }

  req.user = user;
  next();
}

export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const user = getSession(req);
  
  if (user) {
    req.user = user;
  }
  
  next();
}
