// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL,
    },
  },
});
async function seedAlimentos() {
  console.log('🌱 A importar alimentos do CSV...');

  const csvPath = path.join(__dirname, 'Dadoshc.csv');

  if (!fs.existsSync(csvPath)) {
    console.warn('⚠️  Ficheiro prisma/Dadoshc.csv não encontrado. A saltar seed de alimentos.');
    return;
  }

  const conteudo = fs.readFileSync(csvPath, 'utf-8').replace(/^\uFEFF/, '');

  const linhas = conteudo.split('\n').map(l => l.trim()).filter(Boolean);
  const [, ...dados] = linhas;

  const alimentos = dados
    .map(linha => {
      const partes = linha.split(';');
      if (partes.length < 4) return null;
      const [nome, grupo, hc100Raw, fonte] = partes;
      const hc100 = parseFloat(hc100Raw.replace(',', '.'));
      if (!nome || isNaN(hc100)) return null;
      return { nome: nome.trim(), grupo: grupo.trim(), hc100, fonte: fonte.trim() };
    })
    .filter((a): a is NonNullable<typeof a> => a !== null);

  await prisma.alimento.deleteMany();

  const LOTE = 200;
  for (let i = 0; i < alimentos.length; i += LOTE) {
    await prisma.alimento.createMany({ data: alimentos.slice(i, i + LOTE) });
    process.stdout.write(`   ${Math.min(i + LOTE, alimentos.length)}/${alimentos.length} inseridos...\r`);
  }

  console.log(`\n✅ ${alimentos.length} alimentos importados com sucesso.`);
}

async function seedAdmin() {
  console.log('🌱 A criar utilizador admin...');
  const hash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@calculadorhc.pt' },
    update: {},
    create: {
      email: 'admin@calculadorhc.pt',
      name: 'Administrador',
      password: hash,
      role: 'ADMIN',
    },
  });
  console.log('✅ Utilizador admin criado:', admin.email);
  console.log('   Password: admin123  (altera depois!)');
}

async function main() {
  await seedAlimentos();
  await seedAdmin();
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
