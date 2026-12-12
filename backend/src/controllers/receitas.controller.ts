// src/controllers/receitas.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ReceitaCreateSchema, ReceitaUpdateSchema, PaginationSchema } from '../types';

const HC_POR_EQ = 15;

// GET /api/receitas
export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit, search } = PaginationSchema.parse(req.query);

  const where = {
    userId: { in: req.visibleUserIds! },
    ...(search ? { nome: { contains: search, mode: 'insensitive' as const } } : {}),
  };

  const [total, receitas] = await prisma.$transaction([
    prisma.receita.count({ where }),
    prisma.receita.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        ingredientes: {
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
    data: receitas,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

// GET /api/receitas/:id
export async function obter(req: Request, res: Response): Promise<void> {
  const receita = await prisma.receita.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { ingredientes: true },
  });

  if (!req.visibleUserIds!.includes(receita.userId)) {
    res.status(403).json({ error: 'Sem permissão para aceder a esta receita.' });
    return;
  }

  res.json(receita);
}

// POST /api/receitas
export async function criar(req: Request, res: Response): Promise<void> {
  const { nome, descricao, quantidadeTotal, quantidadeDose, ingredientes } =
    ReceitaCreateSchema.parse(req.body);
  const userId = req.user!.userId;

  // Calcular HC total da receita
  const hcTotal = ingredientes.reduce((sum, ing) => {
    return sum + (ing.hcPor100 * ing.quantidade) / 100;
  }, 0);

  // HC por dose = (hcTotal / quantidadeTotal) * quantidadeDose
  const hcPorDose =
    quantidadeTotal > 0 ? (hcTotal / quantidadeTotal) * quantidadeDose : 0;

  const equivalencias = hcPorDose / HC_POR_EQ;

  const receita = await prisma.receita.create({
    data: {
      nome,
      descricao,
      quantidadeTotal,
      quantidadeDose,
      hcTotal,
      hcPorDose,
      equivalencias,
      userId,
      ingredientes: {
        create: ingredientes.map((ing) => ({
          nomeAlimento: ing.nomeAlimento,
          hcPor100: ing.hcPor100,
          quantidade: ing.quantidade,
          hcTotal: (ing.hcPor100 * ing.quantidade) / 100,
          isCatalogado: ing.isCatalogado,
          fonte: ing.fonte,
          alimentoNcId: ing.alimentoNcId,
        })),
      },
    },
    include: { ingredientes: true },
  });

  res.status(201).json(receita);
}

// PUT /api/receitas/:id
export async function actualizar(req: Request, res: Response): Promise<void> {
  const data = ReceitaUpdateSchema.parse(req.body);

  const existente = await prisma.receita.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { ingredientes: true },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para editar esta receita.' });
    return;
  }

  // Recalcular HC se quantidades mudaram
  const quantidadeTotal = data.quantidadeTotal ?? existente.quantidadeTotal;
  const quantidadeDose  = data.quantidadeDose  ?? existente.quantidadeDose;
  const hcTotal         = existente.hcTotal;
  const hcPorDose =
    quantidadeTotal > 0 ? (hcTotal / quantidadeTotal) * quantidadeDose : 0;
  const equivalencias = hcPorDose / HC_POR_EQ;

  const receita = await prisma.receita.update({
    where: { id: req.params.id },
    data: {
      ...data,
      hcPorDose,
      equivalencias,
    },
    include: { ingredientes: true },
  });

  res.json(receita);
}

// DELETE /api/receitas/:id
export async function eliminar(req: Request, res: Response): Promise<void> {
  const existente = await prisma.receita.findUniqueOrThrow({
    where: { id: req.params.id },
  });

  if (!req.visibleUserIds!.includes(existente.userId)) {
    res.status(403).json({ error: 'Sem permissão para eliminar esta receita.' });
    return;
  }

  await prisma.receita.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
