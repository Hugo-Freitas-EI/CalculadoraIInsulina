// src/controllers/refeicoes.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { RefeicaoCreateSchema, RefeicaoUpdateSchema, PaginationSchema } from '../types';

const HC_POR_EQ = 15;

// GET /api/refeicoes
export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit, search } = PaginationSchema.parse(req.query);

  const where = {
    userId: { in: req.visibleUserIds! },
    ...(search ? { nome: { contains: search, mode: 'insensitive' as const } } : {}),
  };

  const [total, refeicoes] = await prisma.$transaction([
    prisma.refeicao.count({ where }),
    prisma.refeicao.findMany({
      where,
      orderBy: { data: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        itens: {
          select: {
            id: true,
            nomeAlimento: true,
            quantidade: true,
            hcPor100: true,
            hcTotal: true,
            isCatalogado: true,
            fonte: true,
          },
        },
      },
    }),
  ]);

  res.json({
    data: refeicoes,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

// GET /api/refeicoes/:id
export async function obter(req: Request, res: Response): Promise<void> {
  const refeicao = await prisma.refeicao.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { itens: true },
  });

  if (!req.visibleUserIds!.includes(refeicao.userId)) {
    res.status(403).json({ error: 'Sem permissão para aceder a esta refeição.' });
    return;
  }

  res.json(refeicao);
}

// POST /api/refeicoes
export async function criar(req: Request, res: Response): Promise<void> {
  const { nome, data, itens } = RefeicaoCreateSchema.parse(req.body);
  const userId = req.user!.userId;

  // Calcular totais
  const hcTotal = itens.reduce((sum, item) => {
    return sum + (item.hcPor100 * item.quantidade) / 100;
  }, 0);
  const equivalencias = hcTotal / HC_POR_EQ;

  const refeicao = await prisma.refeicao.create({
    data: {
      nome,
      data: data ? new Date(data) : undefined,
      hcTotal,
      equivalencias,
      userId,
      itens: {
        create: itens.map((item) => ({
          nomeAlimento: item.nomeAlimento,
          hcPor100: item.hcPor100,
          quantidade: item.quantidade,
          hcTotal: (item.hcPor100 * item.quantidade) / 100,
          isCatalogado: item.isCatalogado,
          fonte: item.fonte,
          alimentoNcId: item.alimentoNcId,
        })),
      },
    },
    include: { itens: true },
  });

  res.status(201).json(refeicao);
}

// PUT /api/refeicoes/:id  (actualiza só metadados; itens geridos à parte)
export async function actualizar(req: Request, res: Response): Promise<void> {
  const data = RefeicaoUpdateSchema.parse(req.body);

  const existente = await prisma.refeicao.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para editar esta refeição.' });
    return;
  }

  const refeicao = await prisma.refeicao.update({
    where: { id: req.params.id },
    data: {
      ...(data.nome !== undefined && { nome: data.nome }),
      ...(data.data !== undefined && { data: new Date(data.data) }),
    },
    include: { itens: true },
  });

  res.json(refeicao);
}

// DELETE /api/refeicoes/:id
export async function eliminar(req: Request, res: Response): Promise<void> {
  const existente = await prisma.refeicao.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para eliminar esta refeição.' });
    return;
  }

  await prisma.refeicao.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
