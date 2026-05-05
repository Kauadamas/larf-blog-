'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const multer = require('multer');
const Database = require('../database');
const bcrypt = require('bcryptjs');

// Middleware
const { errorHandler, loggingMiddleware } = require('./middleware');

// Routes
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');

// Utils
const { makeUniqueSlug } = require('./utils/slugify');

const PORT = process.env.PORT || 3010;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@larfmarketing.com.br';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

async function initializeDatabase(db) {
  // Criar tabelas
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      excerpt TEXT,
      content TEXT,
      cover_url TEXT,
      category_id INTEGER REFERENCES categories(id),
      status TEXT NOT NULL DEFAULT 'draft',
      featured INTEGER NOT NULL DEFAULT 0,
      read_time INTEGER DEFAULT 5,
      author_id INTEGER REFERENCES users(id),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Criar admin se não existir
  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);
  if (!admin) {
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run('LARF Marketing', ADMIN_EMAIL, bcrypt.hashSync(ADMIN_PASSWORD, 10), 'admin');
    console.log(`✓ Admin criado: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  }

  // Seed de categorias
  seedCategories(db);

  // Seed de posts de exemplo
  seedPosts(db, admin || { id: 1 });
}

function seedCategories(db) {
  const categories = ['Marketing Digital', 'Tráfego Pago', 'Social Media', 'Branding', 'Sites'];
  categories.forEach(name => {
    const slug = require('slugify')(name, { lower: true, strict: true, locale: 'pt' });
    try {
      db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)').run(name, slug);
    } catch (err) {
      // Categoria já existe
    }
  });
}

function seedPosts(db, adminUser) {
  const exists = db.prepare('SELECT id FROM posts LIMIT 1').get();
  if (exists) return;

  const adminId = adminUser.id || db.prepare('SELECT id FROM users LIMIT 1').get()?.id || 1;
  const getCategoryId = (name) => {
    const cat = db.prepare('SELECT id FROM categories WHERE name = ?').get(name);
    return cat ? cat.id : null;
  };

  const posts = [
    ['Como o marketing digital acelera negócios locais', 'Estratégias práticas para transformar presença online em oportunidades comerciais reais.', 'Marketing Digital', 1],
    ['Tráfego pago: quando investir e como medir resultado', 'Campanhas precisam de objetivo, criativo, página e acompanhamento diário para performar.', 'Tráfego Pago', 0],
    ['Social media com estratégia, não só calendário', 'Conteúdo bom nasce de posicionamento, clareza comercial e consistência visual.', 'Social Media', 0],
    ['Branding para marcas que querem ser lembradas', 'Marca forte organiza percepção, diferenciação e confiança antes mesmo da venda.', 'Branding', 0],
    ['Sites profissionais como ponto central da presença digital', 'Um bom site reduz atrito, melhora credibilidade e concentra conversões.', 'Sites', 0]
  ];

  posts.forEach(([title, excerpt, category, featured]) => {
    db.prepare(`
      INSERT INTO posts (title, slug, excerpt, content, cover_url, category_id, status, featured, read_time, author_id)
      VALUES (?, ?, ?, ?, ?, ?, 'published', ?, 4, ?)
    `).run(
      title,
      makeUniqueSlug(db, title),
      excerpt,
      `<p>${excerpt}</p><p>A LARF Marketing e Negócios Digitais une estratégia, criação e análise para fortalecer marcas no ambiente digital.</p>`,
      '',
      getCategoryId(category),
      featured,
      adminId
    );
  });

  console.log('✓ Posts de exemplo criados');
}

async function start() {
  const app = express();
  const db = await Database.initialize(path.join(__dirname, '..', 'larf-blog.db'));

  console.log('🚀 Iniciando LARF Blog Backend...');

  // Middleware global
  app.use(loggingMiddleware);
  app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ limit: '5mb', extended: true }));

  // Servir arquivos estáticos
  app.use('/blog/uploads', express.static(path.join(__dirname, '..', 'uploads')));
  app.use('/blog', express.static(path.join(__dirname, '..')));

  // Inicializar banco de dados
  initializeDatabase(db);

  // Configurar upload de imagens
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '..', 'uploads');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname));
    }
  });

  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Apenas imagens são permitidas'));
      }
    }
  });

  // Rotas de homepage
  app.get('/', (req, res) => res.redirect('/blog'));
  app.get('/blog', (req, res) => res.sendFile(path.join(__dirname, '..', 'index.html')));
  app.get('/blog/admin', (req, res) => res.sendFile(path.join(__dirname, '..', 'admin.html')));

  // Rotas de API
  app.use('/api/auth', authRoutes(db));
  app.use('/api', postRoutes(db));
  app.use('/api/categories', categoryRoutes(db));
  app.use('/api', newsletterRoutes(db));

  // Rota de upload de imagens (autenticada)
  app.post('/api/admin/upload', require('./middleware').authMiddleware, upload.single('image'), (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Nenhuma imagem enviada' });
      }
      res.json({ url: `/blog/uploads/${req.file.filename}` });
    } catch (err) {
      next(err);
    }
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
  });

  // Middleware de tratamento de erros (deve ser o último)
  app.use(errorHandler);

  // Iniciar servidor
  app.listen(PORT, () => {
    console.log(`✓ LARF Blog rodando em http://localhost:${PORT}/blog`);
    console.log(`✓ Painel Admin em http://localhost:${PORT}/blog/admin`);
    console.log(`✓ API em http://localhost:${PORT}/api`);
  });

  // Tratamento de erro não capturado
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Erro não tratado em Promise:', reason);
  });

  process.on('uncaughtException', (error) => {
    console.error('Exceção não capturada:', error);
    process.exit(1);
  });
}

start().catch(err => {
  console.error('Erro ao iniciar LARF blog:', err);
  process.exit(1);
});
