// src/index.ts
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes      from './routes/auth.routes';
import catalogoRoutes  from './routes/catalogo.routes';
import alimentosRoutes from './routes/alimentos.routes';
import produtosRoutes  from './routes/produtos.routes';
import refeicoesRoutes from './routes/refeicoes.routes';
import receitasRoutes  from './routes/receitas.routes';
import { errorHandler } from './middlewares/error.middleware';
import { prisma } from './lib/prisma';

const app  = express();
const PORT = process.env.PORT ?? 3000;

// ─── Segurança ───────────────────────────────────────────
app.use(helmet());

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Permite requests sem origin (ex: Postman, curl) em dev
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin '${origin}' não permitida.`));
    },
    credentials: true,
  })
);

// Rate limiting global — 200 req / 15 min por IP
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados pedidos. Tenta novamente em 15 minutos.' },
  })
);

// Rate limiting mais apertado para auth
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Demasiadas tentativas de autenticação. Aguarda 15 minutos.' },
  })
);

// ─── Body parsing ────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health check ────────────────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

// ─── Rotas ───────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/catalogo',  catalogoRoutes);
app.use('/api/alimentos', alimentosRoutes);
app.use('/api/produtos',  produtosRoutes);
app.use('/api/refeicoes', refeicoesRoutes);
app.use('/api/receitas',  receitasRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

// ─── Error handler (deve ser o último middleware) ─────────
app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Calculador HC API a correr em http://localhost:${PORT}`);
  console.log(`   Ambiente : ${process.env.NODE_ENV ?? 'development'}`);
  console.log(`   Health   : http://localhost:${PORT}/health\n`);
});

export default app;
