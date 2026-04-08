# Calculador HC — Projecto Completo

Projecto dividido em duas partes:

```
calculador-hc-completo/
├── frontend/          # HTML + CSS + JS (abre directamente no browser)
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── data.js
│
└── backend/           # API REST — Express + TypeScript + Prisma + Supabase
    ├── prisma/
    │   ├── schema.prisma
    │   └── seed.ts
    ├── src/
    │   ├── index.ts
    │   ├── lib/prisma.ts
    │   ├── types/index.ts
    │   ├── middlewares/
    │   │   ├── auth.middleware.ts
    │   │   └── error.middleware.ts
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

## Frontend

Abre `frontend/index.html` directamente no browser — não precisa de servidor.

Funcionalidades:
- Cálculo de **Refeições** e **Receitas** com alimentos catalogados (INSA/CHUC)
- Inserção manual de alimentos não catalogados
- **Base de Dados local** (localStorage) para guardar alimentos inseridos manualmente
- Exportação da BD para CSV

---

## Backend

API REST para persistência na nuvem (Supabase).

### Arrancar

```bash
cd backend
npm install
cp .env.example .env   # preenche com os dados do Supabase
npm run db:generate
npm run db:push
npm run db:seed        # opcional — cria utilizador admin
npm run dev
```

### Endpoints disponíveis

| Método | Rota                  | Descrição                              |
|--------|-----------------------|----------------------------------------|
| GET    | /health               | Estado da API e ligação à BD           |
| POST   | /api/auth/register    | Registar utilizador                    |
| POST   | /api/auth/login       | Login — devolve JWT                    |
| GET    | /api/auth/me          | Perfil do utilizador autenticado       |
| GET    | /api/alimentos        | Listar alimentos não catalogados       |
| POST   | /api/alimentos        | Criar alimento não catalogado          |
| GET    | /api/alimentos/:id    | Obter alimento por ID                  |
| PUT    | /api/alimentos/:id    | Actualizar alimento                    |
| DELETE | /api/alimentos/:id    | Eliminar alimento                      |
| GET    | /api/refeicoes        | Listar refeições (paginado)            |
| POST   | /api/refeicoes        | Criar refeição com itens               |
| GET    | /api/refeicoes/:id    | Obter refeição com itens               |
| PUT    | /api/refeicoes/:id    | Actualizar nome/data                   |
| DELETE | /api/refeicoes/:id    | Eliminar refeição                      |
| GET    | /api/receitas         | Listar receitas (paginado)             |
| POST   | /api/receitas         | Criar receita com ingredientes         |
| GET    | /api/receitas/:id     | Obter receita com ingredientes         |
| PUT    | /api/receitas/:id     | Actualizar receita                     |
| DELETE | /api/receitas/:id     | Eliminar receita                       |

Consulta o `backend/README.md` para documentação detalhada de cada endpoint.
