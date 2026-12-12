// src/controllers/alimentos.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import {
  AlimentoNcCreateSchema,
  AlimentoNcUpdateSchema,
  PaginationSchema,
} from '../types';

// GET /api/alimentos
// Lista todos os alimentos não catalogados do utilizador autenticado
export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit, search } = PaginationSchema.parse(req.query);

  const where = {
    userId: { in: req.visibleUserIds! },
    ...(search
      ? { nome: { contains: search, mode: 'insensitive' as const } }
      : {}),
  };

  const [total, alimentos] = await prisma.$transaction([
    prisma.alimentoNaoCatalogado.count({ where }),
    prisma.alimentoNaoCatalogado.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.json({
    data: alimentos,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

// GET /api/alimentos/:id
export async function obter(req: Request, res: Response): Promise<void> {
  const alimento = await prisma.alimentoNaoCatalogado.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(alimento.userId)) {
    res.status(403).json({ error: 'Sem permissão para aceder a este alimento.' });
    return;
  }

  res.json(alimento);
}

// POST /api/alimentos
export async function criar(req: Request, res: Response): Promise<void> {
  const data = AlimentoNcCreateSchema.parse(req.body);
  const userId = req.user!.userId;

  const alimento = await prisma.alimentoNaoCatalogado.create({
    data: { ...data, userId },
  });

  res.status(201).json(alimento);
}

// PUT /api/alimentos/:id
export async function actualizar(req: Request, res: Response): Promise<void> {
  const data = AlimentoNcUpdateSchema.parse(req.body);

  const existente = await prisma.alimentoNaoCatalogado.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para editar este alimento.' });
    return;
  }

  const alimento = await prisma.alimentoNaoCatalogado.update({
    where: { id: req.params.id },
    data,
  });

  res.json(alimento);
}

// DELETE /api/alimentos/:id
export async function eliminar(req: Request, res: Response): Promise<void> {
  const existente = await prisma.alimentoNaoCatalogado.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para eliminar este alimento.' });
    return;
  }

  await prisma.alimentoNaoCatalogado.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
