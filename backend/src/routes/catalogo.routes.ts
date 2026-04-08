// src/routes/catalogo.routes.ts
import { Router } from 'express';
import * as catalogo from '../controllers/catalogo.controller';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Rotas públicas — não requerem autenticação

// GET /api/catalogo                  — lista paginada com search e filtro por grupo
// GET /api/catalogo?search=arroz
// GET /api/catalogo?grupo=Cereais&page=1&limit=50
router.get('/', asyncHandler(catalogo.listar));

// GET /api/catalogo/grupos           — lista de grupos únicos (para dropdowns)
router.get('/grupos', asyncHandler(catalogo.grupos));

// GET /api/catalogo/grupo/:grupo     — todos os alimentos de um grupo (sem paginação)
router.get('/grupo/:grupo', asyncHandler(catalogo.porGrupo));

// GET /api/catalogo/:id              — alimento por ID
router.get('/:id', asyncHandler(catalogo.obter));

export default router;
