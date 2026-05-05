# Blog LARF Marketing

Backend headless profissional com API RESTful, painel admin e arquitetura em camadas.

- **Frontend Blog**: `/blog`
- **Painel Admin**: `/blog/admin`
- **API**: `/api`

## 🚀 Início Rápido

### Instalação

```bash
npm install
```

### Desenvolvimento

```bash
npm run dev
```

### Produção

```bash
npm start
```

## 📍 Acessos

- Blog: `http://localhost:3010/blog`
- Admin: `http://localhost:3010/blog/admin`
- API: `http://localhost:3010/api`

## 🔑 Credenciais Iniciais

- **Email**: `admin@larfmarketing.com.br`
- **Senha**: `admin123`

## 📚 Documentação

- [API_DOCS.md](API_DOCS.md) - Endpoints e como usar
- [ARCHITECTURE.md](ARCHITECTURE.md) - Estrutura do projeto

## 🛠️ Stack

- **Express.js** - Framework web
- **SQLite** (sql.js) - Banco de dados
- **JWT** - Autenticação
- **bcryptjs** - Criptografia de senhas
- **Multer** - Upload de arquivos
- **CORS** - Controle de origem

## 🔐 Segurança em Produção

1. Altere `JWT_SECRET` em `.env`
2. Altere `ADMIN_EMAIL` e `ADMIN_PASSWORD`
3. Configure `FRONTEND_URL` específica
4. Use HTTPS obrigatoriamente
5. Configure rate limiting
6. Migre para PostgreSQL/MySQL

Ver [API_DOCS.md](API_DOCS.md) para mais detalhes.

