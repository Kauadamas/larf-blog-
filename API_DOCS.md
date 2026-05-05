# LARF Blog - Backend Headless

Blog headless profissional com API RESTful e painel admin.

## 🏗️ Estrutura do Projeto

```
src/
├── controllers/       # Handlers de requisições
├── services/         # Lógica de negócio
├── middleware/       # Middlewares Express
├── routes/          # Definição de rotas
├── validators/      # Validação de dados
├── utils/           # Funções utilitárias
└── server.js        # Entrada principal
```

## 🚀 Início Rápido

### Instalação

```bash
npm install
```

### Configuração

Copie o arquivo `.env.example` e crie um `.env`:

```bash
cp .env.example .env
```

Edite as variáveis de ambiente conforme necessário.

### Desenvolvimento

```bash
npm run dev
```

### Produção

```bash
npm start
```

## 📚 API Endpoints

### Autenticação

- `POST /api/auth/login` - Fazer login
  ```json
  { "email": "admin@larfmarketing.com.br", "password": "admin123" }
  ```

### Posts (Públicos)

- `GET /api/posts` - Listar posts com paginação
  - Query params: `page`, `limit`, `category`, `featured`
- `GET /api/posts/:slug` - Obter post por slug

### Posts (Admin - requer token JWT)

- `GET /api/admin/posts` - Listar posts do admin
- `GET /api/admin/posts/:id` - Obter post por ID
- `POST /api/admin/posts` - Criar novo post
- `PUT /api/admin/posts/:id` - Atualizar post
- `DELETE /api/admin/posts/:id` - Deletar post

### Categorias

- `GET /api/categories` - Listar categorias
- `POST /api/categories` - Criar categoria (requer autenticação)
- `DELETE /api/categories/:id` - Deletar categoria (requer autenticação)

### Newsletter

- `POST /api/newsletter` - Inscrever no newsletter
- `GET /api/admin/newsletter` - Listar inscritos (requer autenticação)
- `DELETE /api/admin/newsletter/:id` - Remover inscrição (requer autenticação)

### Upload

- `POST /api/admin/upload` - Upload de imagem (requer autenticação)

### Health Check

- `GET /api/health` - Verificar status da API

## 🔐 Autenticação

A API usa JWT (JSON Web Tokens) para autenticação.

1. Faça login em `/api/auth/login`
2. Receba o token na resposta
3. Inclua o token no header: `Authorization: Bearer <token>`

Tokens expiram em 7 dias.

## 📝 Validação

### Posts

- **title**: Mínimo 3, máximo 200 caracteres
- **content**: Mínimo 10 caracteres
- **excerpt**: Máximo 500 caracteres
- **readTime**: Número inteiro positivo
- **status**: "draft" ou "published"
- **featured**: Booleano
- **categoryId**: ID de categoria válido

### Categorias

- **name**: Mínimo 2, máximo 100 caracteres

## 🛠️ Tecnologias

- **Express.js** - Framework web
- **SQLite** (sql.js) - Banco de dados
- **JWT** - Autenticação
- **bcryptjs** - Hash de senhas
- **Multer** - Upload de arquivos
- **CORS** - Controle de origem

## 🌐 Acesso

- **Blog**: `http://localhost:3010/blog`
- **Admin**: `http://localhost:3010/blog/admin`
- **API**: `http://localhost:3010/api`

## 📦 Scripts

- `npm start` - Inicia o servidor em produção
- `npm run dev` - Inicia com nodemon para desenvolvimento

## 🔒 Segurança em Produção

Antes de colocar em produção:

1. Altere `JWT_SECRET` para algo seguro
2. Altere `ADMIN_EMAIL` e `ADMIN_PASSWORD`
3. Configure `FRONTEND_URL` específica (não use `*`)
4. Use HTTPS obrigatoriamente
5. Configure rate limiting
6. Use um banco de dados robusto (PostgreSQL, MySQL)
7. Implemente backup automático

## 🐛 Debug

Ative logs detalhados definindo:

```bash
NODE_ENV=development
```

## 📄 Licença

Propriedade de LARF Marketing
