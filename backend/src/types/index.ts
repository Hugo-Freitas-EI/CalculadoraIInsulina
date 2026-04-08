// src/types/index.ts
import { z } from 'zod';

// ─── Auth ────────────────────────────────────────────────
export const RegisterSchema = z.object({
  email: z.string().email('Email inválido'),
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  password: z.string().min(6, 'Password deve ter pelo menos 6 caracteres'),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// ─── Alimento Não Catalogado ─────────────────────────────
export const AlimentoNcCreateSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  hcPor100: z.number().min(0, 'HC não pode ser negativo'),
  fonte: z.string().optional(),
  notas: z.string().optional(),
});

export const AlimentoNcUpdateSchema = AlimentoNcCreateSchema.partial();

// ─── Item (partilhado por refeição e receita) ─────────────
export const ItemSchema = z.object({
  nomeAlimento: z.string().min(1),
  hcPor100: z.number().min(0),
  quantidade: z.number().positive('Quantidade deve ser positiva'),
  isCatalogado: z.boolean().default(true),
  fonte: z.string().optional(),
  alimentoNcId: z.string().uuid().optional(),
});

// ─── Refeição ────────────────────────────────────────────
export const RefeicaoCreateSchema = z.object({
  nome: z.string().optional(),
  data: z.string().datetime().optional(),
  itens: z.array(ItemSchema).min(1, 'Refeição deve ter pelo menos 1 item'),
});

export const RefeicaoUpdateSchema = z.object({
  nome: z.string().optional(),
  data: z.string().datetime().optional(),
});

// ─── Receita ─────────────────────────────────────────────
export const ReceitaCreateSchema = z.object({
  nome: z.string().min(1, 'Nome da receita obrigatório'),
  descricao: z.string().optional(),
  quantidadeTotal: z.number().positive('Quantidade total deve ser positiva'),
  quantidadeDose: z.number().positive('Quantidade da dose deve ser positiva'),
  ingredientes: z.array(ItemSchema).min(1, 'Receita deve ter pelo menos 1 ingrediente'),
});

export const ReceitaUpdateSchema = z.object({
  nome: z.string().optional(),
  descricao: z.string().optional(),
  quantidadeTotal: z.number().positive().optional(),
  quantidadeDose: z.number().positive().optional(),
});

// ─── Query params comuns ─────────────────────────────────
export const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
});

// ─── Tipos inferidos ─────────────────────────────────────
export type RegisterInput        = z.infer<typeof RegisterSchema>;
export type LoginInput           = z.infer<typeof LoginSchema>;
export type AlimentoNcCreate     = z.infer<typeof AlimentoNcCreateSchema>;
export type AlimentoNcUpdate     = z.infer<typeof AlimentoNcUpdateSchema>;
export type ItemInput            = z.infer<typeof ItemSchema>;
export type RefeicaoCreateInput  = z.infer<typeof RefeicaoCreateSchema>;
export type ReceitaCreateInput   = z.infer<typeof ReceitaCreateSchema>;
export type PaginationInput      = z.infer<typeof PaginationSchema>;

// ─── JWT Payload ─────────────────────────────────────────
export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}
