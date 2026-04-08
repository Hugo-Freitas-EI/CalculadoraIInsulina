// src/controllers/catalogo.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { PaginationSchema } from '../types';

// Normaliza texto removendo acentos para comparação
function normalizar(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// GET /api/catalogo
export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit, search } = PaginationSchema.parse(req.query);
  const grupoParam = req.query.grupo as string | undefined;

  // Se há pesquisa, usa SQL raw com unaccent para ignorar acentos
  if (search) {
    const searchNorm  = normalizar(search);
    const grupoClause = grupoParam ? `AND unaccent(lower(grupo)) LIKE unaccent(lower('%${grupoParam}%'))` : '';
    const offset      = (page - 1) * limit;

    try {
      // Activar extensão se ainda não estiver activa
      await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS unaccent`);

      const alimentos = await prisma.$queryRawUnsafe<any[]>(`
        SELECT id, nome, grupo, hc100, fonte
        FROM alimentos
        WHERE unaccent(lower(nome)) LIKE unaccent(lower('%${searchNorm}%'))
        ${grupoClause}
        ORDER BY grupo ASC, nome ASC
        LIMIT ${limit} OFFSET ${offset}
      `);

      const countResult = await prisma.$queryRawUnsafe<any[]>(`
        SELECT COUNT(*) as total
        FROM alimentos
        WHERE unaccent(lower(nome)) LIKE unaccent(lower('%${searchNorm}%'))
        ${grupoClause}
      `);

      const total = parseInt(countResult[0]?.total ?? '0');

      res.json({
        data: alimentos,
        meta: { total, page, limit, pages: Math.ceil(total / limit) },
      });
      return;
    } catch {
      // fallback para contains se unaccent não estiver disponível
    }
  }

  // Sem pesquisa — query normal com Prisma
  const where = {
    ...(grupoParam ? { grupo: { contains: grupoParam, mode: 'insensitive' as const } } : {}),
  };

  const [total, alimentos] = await prisma.$transaction([
    prisma.alimento.count({ where }),
    prisma.alimento.findMany({
      where,
      orderBy: [{ grupo: 'asc' }, { nome: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, nome: true, grupo: true, hc100: true, fonte: true },
    }),
  ]);

  res.json({
    data: alimentos,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

// GET /api/catalogo/grupos
export async function grupos(req: Request, res: Response): Promise<void> {
  const grupos = await prisma.alimento.findMany({
    distinct: ['grupo'],
    orderBy: { grupo: 'asc' },
    select: { grupo: true },
  });
  res.json(grupos.map(g => g.grupo));
}

// GET /api/catalogo/:id
export async function obter(req: Request, res: Response): Promise<void> {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: 'ID inválido.' }); return; }
  const alimento = await prisma.alimento.findUniqueOrThrow({ where: { id } });
  res.json(alimento);
}

// GET /api/catalogo/grupo/:grupo
export async function porGrupo(req: Request, res: Response): Promise<void> {
  const grupo = decodeURIComponent(req.params.grupo);
  const alimentos = await prisma.alimento.findMany({
    where: { grupo: { equals: grupo, mode: 'insensitive' } },
    orderBy: { nome: 'asc' },
    select: { id: true, nome: true, grupo: true, hc100: true, fonte: true },
  });
  res.json(alimentos);
}
