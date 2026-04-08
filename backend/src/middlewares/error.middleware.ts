// src/middlewares/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Erros de validação Zod
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Dados inválidos.',
      details: err.errors.map((e) => ({
        campo: e.path.join('.'),
        mensagem: e.message,
      })),
    });
    return;
  }

  // Erros do Prisma
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        res.status(409).json({ error: 'Já existe um registo com esses dados únicos.' });
        return;
      case 'P2025':
        res.status(404).json({ error: 'Registo não encontrado.' });
        return;
      case 'P2003':
        res.status(400).json({ error: 'Referência inválida (chave estrangeira).' });
        return;
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({ error: 'Dados inválidos para a base de dados.' });
    return;
  }

  // Erro genérico
  const message = err instanceof Error ? err.message : 'Erro interno do servidor.';
  console.error('[ERROR]', err);
  res.status(500).json({ error: message });
}

// Wrapper para async route handlers — elimina try/catch repetitivo
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
