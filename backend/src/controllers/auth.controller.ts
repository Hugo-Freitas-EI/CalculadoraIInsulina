// src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { RegisterSchema, LoginSchema } from '../types';

// POST /api/auth/register
export async function register(req: Request, res: Response): Promise<void> {
  const data = RegisterSchema.parse(req.body);

  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) {
    res.status(409).json({ error: 'Este email já está registado.' });
    return;
  }

  const hash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: { email: data.email, name: data.name, password: hash },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });

  const token = signToken(user.id, user.email, user.role);
  res.status(201).json({ user, token });
}

// POST /api/auth/login
export async function login(req: Request, res: Response): Promise<void> {
  const data = LoginSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user) {
    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const valid = await bcrypt.compare(data.password, user.password);
  if (!valid) {
    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const token = signToken(user.id, user.email, user.role);
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    token,
  });
}

// GET /api/auth/me
export async function me(req: Request, res: Response): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  res.json(user);
}

// ─── Helper ─────────────────────────────────────────────
function signToken(userId: string, email: string, role: string): string {
  return jwt.sign(
    { userId, email, role },
    process.env.JWT_SECRET!,
    { expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'] }
  );
}
