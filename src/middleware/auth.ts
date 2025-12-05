import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { verifyToken } from '../auth/jwt';
import { getToken } from '../auth/oauth2';
import { createError } from './errorHandler';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    username: string;
    role: string;
  };
  oauthSessionId?: string;
}

export function apiKeyAuth(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    throw createError('API key is required in x-api-key header', 401);
  }

  if (apiKey !== env.API_KEY) {
    throw createError('Invalid API key', 401);
  }

  next();
}

export function jwtAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw createError('Authorization header with Bearer token is required', 401);
  }

  const token = authHeader.substring(7);

  try {
    const decoded = verifyToken(token);
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      role: decoded.role,
    };
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid token';
    throw createError(message, 401);
  }
}

export function oauth2Auth(req: AuthRequest, res: Response, next: NextFunction): void {
  // Get session ID from query parameter or cookie
  const sessionId = (req.query.sessionId as string) || req.cookies?.oauthSessionId;

  if (!sessionId) {
    throw createError('OAuth session not found. Please login first.', 401);
  }

  const accessToken = getToken(sessionId);

  if (!accessToken) {
    throw createError('OAuth token expired or invalid. Please login again.', 401);
  }

  req.oauthSessionId = sessionId;
  next();
}

