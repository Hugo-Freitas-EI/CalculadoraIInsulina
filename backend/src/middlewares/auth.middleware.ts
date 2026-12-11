// src/middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../types';
import { prisma } from '../lib/prisma';

// Extende o tipo Request do Express para incluir o utilizador autenticado
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// Login removido: todos os pedidos usam um utilizador local partilhado.
const DEFAULT_EMAIL = 'local@calculadorhc.pt';
let defaultUser: JwtPayload | null = null;

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!defaultUser) {
      const user = await prisma.user.upsert({
        where: { email: DEFAULT_EMAIL },
        update: {},
        create: { email: DEFAULT_EMAIL, name: 'Local', password: '!', role: 'USER' },
      });
      defaultUser = { userId: user.id, email: user.email, role: user.role } as JwtPayload;
    }
    req.user = defaultUser;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Acesso reservado a administradores.' });
    return;
  }
  next();
}
