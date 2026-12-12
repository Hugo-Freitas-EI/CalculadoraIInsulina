// src/routes/auth.routes.ts
import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import { requireLogin } from '../middlewares/auth.middleware';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// POST /api/auth/register
router.post('/register', asyncHandler(auth.register));

// POST /api/auth/login
router.post('/login', asyncHandler(auth.login));

// GET /api/auth/me  (protegida)
router.get('/me', requireLogin, asyncHandler(auth.me));

export default router;
