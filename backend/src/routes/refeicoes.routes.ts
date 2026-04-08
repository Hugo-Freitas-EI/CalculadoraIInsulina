// src/routes/refeicoes.routes.ts
import { Router } from 'express';
import * as refeicoes from '../controllers/refeicoes.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

router.use(authenticate);

// GET  /api/refeicoes       — lista refeições do utilizador (paginado)
// POST /api/refeicoes       — cria refeição com itens
router
  .route('/')
  .get(asyncHandler(refeicoes.listar))
  .post(asyncHandler(refeicoes.criar));

// GET    /api/refeicoes/:id — obtém refeição com itens
// PUT    /api/refeicoes/:id — actualiza nome/data
// DELETE /api/refeicoes/:id — elimina refeição e itens (cascade)
router
  .route('/:id')
  .get(asyncHandler(refeicoes.obter))
  .put(asyncHandler(refeicoes.actualizar))
  .delete(asyncHandler(refeicoes.eliminar));

export default router;
