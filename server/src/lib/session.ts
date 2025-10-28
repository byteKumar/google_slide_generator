import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  accessToken?: string;
  refreshToken?: string;
  expiry?: Date;
}

export function createSession(res: Response, user: SessionUser) {
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      name: user.name,
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
      expiry: user.expiry,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.cookie('auth-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
    sameSite: 'lax',
  });

  return token;
}

export function getSession(req: Request): SessionUser | null {
  try {
    const token = req.cookies['auth-token'];
    if (!token) return null;

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      id: decoded.userId,
      email: decoded.email,
      name: decoded.name,
      accessToken: decoded.accessToken,
      refreshToken: decoded.refreshToken,
      expiry: decoded.expiry ? new Date(decoded.expiry) : undefined,
    };
  } catch (error) {
    console.error('Session error:', error);
    return null;
  }
}

export function clearSession(res: Response) {
  res.cookie('auth-token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
    path: '/',
    sameSite: 'lax',
  });
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      id: decoded.userId,
      email: decoded.email,
      name: decoded.name,
      accessToken: decoded.accessToken,
      refreshToken: decoded.refreshToken,
      expiry: decoded.expiry ? new Date(decoded.expiry) : undefined,
    };
  } catch (error) {
    return null;
  }
}
