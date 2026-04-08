// src/routes/produtos.routes.ts
import { Router } from 'express';
import * as produtos from '../controllers/produtos.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();
router.use(authenticate);

router.route('/')
  .get(asyncHandler(produtos.listar))
  .post(asyncHandler(produtos.criar));

router.route('/:id')
  .get(asyncHandler(produtos.obter))
  .put(asyncHandler(produtos.actualizar))
  .delete(asyncHandler(produtos.eliminar));

export default router;
