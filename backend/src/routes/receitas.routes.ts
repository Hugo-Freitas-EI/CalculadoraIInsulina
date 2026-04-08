// src/routes/receitas.routes.ts
import { Router } from 'express';
import * as receitas from '../controllers/receitas.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

router.use(authenticate);

// GET  /api/receitas       — lista receitas do utilizador (paginado)
// POST /api/receitas       — cria receita com ingredientes
router
  .route('/')
  .get(asyncHandler(receitas.listar))
  .post(asyncHandler(receitas.criar));

// GET    /api/receitas/:id — obtém receita com ingredientes
// PUT    /api/receitas/:id — actualiza metadados + recalcula HC/dose
// DELETE /api/receitas/:id — elimina receita e ingredientes (cascade)
router
  .route('/:id')
  .get(asyncHandler(receitas.obter))
  .put(asyncHandler(receitas.actualizar))
  .delete(asyncHandler(receitas.eliminar));

export default router;
