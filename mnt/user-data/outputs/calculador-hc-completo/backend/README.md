# Calculador HC — API REST

API REST construída com **Express + TypeScript + Prisma** ligada ao **Supabase (PostgreSQL)**.

---

## Estrutura do Projecto

```
calculador-hc-api/
├── prisma/
│   ├── schema.prisma        # Modelos da base de dados
│   └── seed.ts              # Dados iniciais (utilizador admin)
├── src/
│   ├── index.ts             # Entry point — Express app
│   ├── lib/
│   │   └── prisma.ts        # Singleton do Prisma Client
│   ├── types/
│   │   └── index.ts         # Tipos TypeScript + schemas Zod
│   ├── middlewares/
│   │   ├── auth.middleware.ts   # JWT authenticate + requireAdmin
│   │   └── error.middleware.ts  # Global error handler + asyncHandler
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── alimentos.controller.ts
│   │   ├── refeicoes.controller.ts
│   │   └── receitas.controller.ts
│   └── routes/
│       ├── auth.routes.ts
│       ├── alimentos.routes.ts
│       ├── refeicoes.routes.ts
│       └── receitas.routes.ts
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

---

## Instalação e Configuração

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edita o `.env` com os teus dados do Supabase:

```env
# Vai ao Supabase > Settings > Database > Connection string

# Transaction Pooler (porta 6543) — para a app em runtime
DATABASE_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct Connection (porta 5432) — para o prisma migrate
DIRECT_URL="postgresql://postgres.[REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

JWT_SECRET="uma_string_longa_e_aleatoria_minimo_32_caracteres"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS="http://localhost:5173"
```

> **Onde encontrar no Supabase:**
> Projecto → Settings → Database → Connection string → URI
> Copia a versão "Transaction pooler" para `DATABASE_URL`
> e a versão "Direct connection" para `DIRECT_URL`.

### 3. Criar as tabelas na base de dados

```bash
# Gera o Prisma Client
npm run db:generate

# Aplica o schema ao Supabase (cria as tabelas)
npm run db:push

# (Opcional) Cria utilizador admin de teste
npm run db:seed
```

### 4. Iniciar o servidor

```bash
# Desenvolvimento (hot reload)
npm run dev

# Produção
npm run build && npm start
```

---

## Modelos da Base de Dados

```
User
 ├── id, email, name, password (hash), role (USER | ADMIN)
 ├── → AlimentoNaoCatalogado[]
 ├── → Refeicao[]
 └── → Receita[]

AlimentoNaoCatalogado
 ├── id, nome, hcPor100, fonte, notas
 └── userId (→ User)

Refeicao
 ├── id, nome, data, hcTotal, equivalencias
 ├── userId (→ User)
 └── → ItemRefeicao[]

ItemRefeicao
 ├── id, nomeAlimento, hcPor100, quantidade, hcTotal
 ├── isCatalogado, fonte
 ├── refeicaoId (→ Refeicao)
 └── alimentoNcId? (→ AlimentoNaoCatalogado)

Receita
 ├── id, nome, descricao
 ├── quantidadeTotal, quantidadeDose
 ├── hcTotal, hcPorDose, equivalencias
 ├── userId (→ User)
 └── → ItemReceita[]

ItemReceita
 ├── id, nomeAlimento, hcPor100, quantidade, hcTotal
 ├── isCatalogado, fonte
 ├── receitaId (→ Receita)
 └── alimentoNcId? (→ AlimentoNaoCatalogado)
```

---

## Endpoints da API

### Health Check

```
GET /health
```

Resposta:
```json
{ "status": "ok", "db": "connected", "timestamp": "2024-03-19T..." }
```

---

### Autenticação — `/api/auth`

#### Registar utilizador
```
POST /api/auth/register
```
Body:
```json
{
  "email": "utilizador@exemplo.pt",
  "name": "Nome Completo",
  "password": "minimo6chars"
}
```
Resposta `201`:
```json
{
  "user": { "id": "uuid", "email": "...", "name": "...", "role": "USER" },
  "token": "eyJhbGci..."
}
```

---

#### Login
```
POST /api/auth/login
```
Body:
```json
{
  "email": "utilizador@exemplo.pt",
  "password": "minimo6chars"
}
```
Resposta `200`:
```json
{
  "user": { "id": "uuid", "email": "...", "name": "...", "role": "USER" },
  "token": "eyJhbGci..."
}
```

---

#### Perfil do utilizador autenticado
```
GET /api/auth/me
Authorization: Bearer <token>
```
Resposta `200`:
```json
{
  "id": "uuid",
  "email": "utilizador@exemplo.pt",
  "name": "Nome Completo",
  "role": "USER",
  "createdAt": "2024-03-19T..."
}
```

---

### Alimentos Não Catalogados — `/api/alimentos`

> Todas as rotas requerem `Authorization: Bearer <token>`

#### Listar alimentos (com pesquisa e paginação)
```
GET /api/alimentos?page=1&limit=20&search=bolo
```
Resposta `200`:
```json
{
  "data": [
    {
      "id": "uuid",
      "nome": "Bolo de cenoura artesanal",
      "hcPor100": 42.5,
      "fonte": "Embalagem",
      "notas": null,
      "createdAt": "2024-03-19T..."
    }
  ],
  "meta": { "total": 1, "page": 1, "limit": 20, "pages": 1 }
}
```

---

#### Obter alimento por ID
```
GET /api/alimentos/:id
```

---

#### Criar alimento não catalogado
```
POST /api/alimentos
```
Body:
```json
{
  "nome": "Quinoa cozida",
  "hcPor100": 21.3,
  "fonte": "USDA",
  "notas": "Medida após cozedura"
}
```
Resposta `201`: objecto criado.

---

#### Actualizar alimento
```
PUT /api/alimentos/:id
```
Body (todos os campos opcionais):
```json
{
  "hcPor100": 22.0,
  "fonte": "Embalagem actualizada"
}
```

---

#### Eliminar alimento
```
DELETE /api/alimentos/:id
```
Resposta `204` sem body.

---

### Refeições — `/api/refeicoes`

> Todas as rotas requerem `Authorization: Bearer <token>`

#### Listar refeições
```
GET /api/refeicoes?page=1&limit=20&search=almoco
```

#### Obter refeição por ID (com itens)
```
GET /api/refeicoes/:id
```

#### Criar refeição
```
POST /api/refeicoes
```
Body:
```json
{
  "nome": "Almoço 19 março",
  "data": "2024-03-19T12:30:00Z",
  "itens": [
    {
      "nomeAlimento": "Arroz branco cozido",
      "hcPor100": 28.7,
      "quantidade": 150,
      "isCatalogado": true,
      "fonte": "INSA"
    },
    {
      "nomeAlimento": "Bolo caseiro",
      "hcPor100": 45.0,
      "quantidade": 80,
      "isCatalogado": false,
      "alimentoNcId": "uuid-do-alimento-nc"
    }
  ]
}
```
Resposta `201`: refeição com `hcTotal` e `equivalencias` calculados automaticamente.

---

#### Actualizar nome/data
```
PUT /api/refeicoes/:id
```
Body:
```json
{ "nome": "Almoço corrigido" }
```

#### Eliminar refeição
```
DELETE /api/refeicoes/:id
```
Resposta `204`. Elimina em cascade todos os `ItemRefeicao`.

---

### Receitas — `/api/receitas`

> Todas as rotas requerem `Authorization: Bearer <token>`

#### Listar receitas
```
GET /api/receitas?page=1&limit=20
```

#### Obter receita por ID (com ingredientes)
```
GET /api/receitas/:id
```

#### Criar receita
```
POST /api/receitas
```
Body:
```json
{
  "nome": "Bolo de chocolate",
  "descricao": "Receita familiar",
  "quantidadeTotal": 900,
  "quantidadeDose": 120,
  "ingredientes": [
    {
      "nomeAlimento": "Farinha de trigo",
      "hcPor100": 73.0,
      "quantidade": 250,
      "isCatalogado": true,
      "fonte": "INSA"
    },
    {
      "nomeAlimento": "Açúcar",
      "hcPor100": 99.8,
      "quantidade": 200,
      "isCatalogado": true,
      "fonte": "INSA"
    }
  ]
}
```
Resposta `201`: receita com `hcTotal`, `hcPorDose` e `equivalencias` calculados.

---

#### Actualizar receita (recalcula HC/dose automaticamente)
```
PUT /api/receitas/:id
```
Body:
```json
{
  "nome": "Bolo de chocolate (versão light)",
  "quantidadeDose": 90
}
```

#### Eliminar receita
```
DELETE /api/receitas/:id
```
Resposta `204`.

---

## Autenticação nas Requests

Todas as rotas protegidas requerem o header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

O token é obtido no login ou registo e expira em 7 dias (configurável via `JWT_EXPIRES_IN`).

---

## Erros

A API devolve sempre JSON:

```json
{ "error": "Mensagem descritiva." }
```

| Código | Significado                          |
|--------|--------------------------------------|
| 400    | Dados inválidos (falha de validação) |
| 401    | Não autenticado / token inválido     |
| 403    | Sem permissão para este recurso      |
| 404    | Registo não encontrado               |
| 409    | Conflito (ex: email já registado)    |
| 429    | Rate limit excedido                  |
| 500    | Erro interno                         |

Erros de validação Zod incluem detalhes:
```json
{
  "error": "Dados inválidos.",
  "details": [
    { "campo": "hcPor100", "mensagem": "HC não pode ser negativo" }
  ]
}
```

---

## Scripts Disponíveis

| Comando              | Descrição                                      |
|----------------------|------------------------------------------------|
| `npm run dev`        | Servidor em desenvolvimento com hot reload     |
| `npm run build`      | Compila TypeScript para `dist/`                |
| `npm start`          | Inicia a versão compilada                      |
| `npm run db:generate`| Gera o Prisma Client a partir do schema        |
| `npm run db:push`    | Aplica o schema à BD sem criar migration       |
| `npm run db:migrate` | Cria e aplica uma migration (recomendado prod) |
| `npm run db:studio`  | Abre o Prisma Studio (GUI da BD)               |
| `npm run db:seed`    | Cria utilizador admin de teste                 |
