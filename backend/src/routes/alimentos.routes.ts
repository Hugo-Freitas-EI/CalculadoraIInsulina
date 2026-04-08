// src/routes/alimentos.routes.ts
import { Router } from 'express';
import * as alimentos from '../controllers/alimentos.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authenticate);

// GET    /api/alimentos          — lista os alimentos não catalogados do utilizador
// POST   /api/alimentos          — cria um novo alimento não catalogado
router
  .route('/')
  .get(asyncHandler(alimentos.listar))
  .post(asyncHandler(alimentos.criar));

// GET    /api/alimentos/:id      — obtém um alimento específico
// PUT    /api/alimentos/:id      — actualiza um alimento
// DELETE /api/alimentos/:id      — elimina um alimento
router
  .route('/:id')
  .get(asyncHandler(alimentos.obter))
  .put(asyncHandler(alimentos.actualizar))
  .delete(asyncHandler(alimentos.eliminar));

export default router;
