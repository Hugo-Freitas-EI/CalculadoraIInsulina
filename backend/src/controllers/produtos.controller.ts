// src/controllers/produtos.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { PaginationSchema } from '../types';
import { z } from 'zod';

const ProdutoCreateSchema = z.object({
  nome:         z.string().min(1, 'Nome obrigatório'),
  marca:        z.string().optional(),
  hcPor100:     z.number().min(0, 'HC não pode ser negativo'),
  porcaoPadrao: z.number().positive().optional(),
  notas:        z.string().optional(),
});

const ProdutoUpdateSchema = ProdutoCreateSchema.partial();

// GET /api/produtos
export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit, search } = PaginationSchema.parse(req.query);

  const where = {
    userId: { in: req.visibleUserIds! },
    ...(search ? {
      OR: [
        { nome:  { contains: search, mode: 'insensitive' as const } },
        { marca: { contains: search, mode: 'insensitive' as const } },
      ]
    } : {}),
  };

  const [total, produtos] = await prisma.$transaction([
    prisma.produto.count({ where }),
    prisma.produto.findMany({
      where,
      orderBy: [{ marca: 'asc' }, { nome: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.json({ data: produtos, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}

// GET /api/produtos/:id
export async function obter(req: Request, res: Response): Promise<void> {
  const produto = await prisma.produto.findUniqueOrThrow({ where: { id: req.params.id } });
  if (!req.visibleUserIds!.includes(produto.userId)) { res.status(403).json({ error: 'Sem permissão.' }); return; }
  res.json(produto);
}

// POST /api/produtos
export async function criar(req: Request, res: Response): Promise<void> {
  const data    = ProdutoCreateSchema.parse(req.body);
  const userId  = req.user!.userId;
  const produto = await prisma.produto.create({ data: { ...data, userId } });
  res.status(201).json(produto);
}

// PUT /api/produtos/:id
export async function actualizar(req: Request, res: Response): Promise<void> {
  const data      = ProdutoUpdateSchema.parse(req.body);
  const existente = await prisma.produto.findUniqueOrThrow({ where: { id: req.params.id } });
  if (!req.visibleUserIds!.includes(existente.userId)) { res.status(403).json({ error: 'Sem permissão.' }); return; }
  const produto = await prisma.produto.update({ where: { id: req.params.id }, data });
  res.json(produto);
}

// DELETE /api/produtos/:id
export async function eliminar(req: Request, res: Response): Promise<void> {
  const existente = await prisma.produto.findUniqueOrThrow({ where: { id: req.params.id } });
  if (!req.visibleUserIds!.includes(existente.userId)) { res.status(403).json({ error: 'Sem permissão.' }); return; }
  await prisma.produto.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
