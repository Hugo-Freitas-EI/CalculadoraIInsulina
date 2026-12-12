// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';
import { prisma } from '../lib/prisma';

// Extende o tipo Request do Express para incluir o utilizador autenticado
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      // Donos dos dados que este pedido pode ver e alterar
      visibleUserIds?: string[];
    }
  }
}

// Utilizador partilhado: dono de tudo o que é criado sem login
const SHARED_EMAIL = 'local@calculadorhc.pt';
let sharedUser: JwtPayload | null = null;

async function getSharedUser(): Promise<JwtPayload> {
  if (!sharedUser) {
    const user = await prisma.user.upsert({
      where: { email: SHARED_EMAIL },
      update: {},
      create: { email: SHARED_EMAIL, name: 'Local', password: '!', role: 'USER' },
    });
    sharedUser = { userId: user.id, email: user.email, role: user.role };
  }
  return sharedUser;
}

function verifyToken(req: Request): JwtPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET!) as JwtPayload;
  } catch {
    return null;
  }
}

// Login opcional: sem token usa o utilizador partilhado; com token vê também o que é seu
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const payload = verifyToken(req);
  if (!payload && req.headers.authorization) {
    res.status(401).json({ error: 'Token inválido ou expirado.' });
    return;
  }

  try {
    const shared = await getSharedUser();
    req.user = payload ?? shared;
    req.visibleUserIds = [...new Set([req.user.userId, shared.userId])];
    next();
  } catch (err) {
    next(err);
  }
}

// Login obrigatório
export function requireLogin(req: Request, res: Response, next: NextFunction): void {
  const payload = verifyToken(req);
  if (!payload) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }
  req.user = payload;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Acesso reservado a administradores.' });
    return;
  }
  next();
}
