'use strict';

const express = require('express');
const Database = require('./database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const slugify = require('slugify');

const PORT = process.env.PORT || 3010;
const JWT_SECRET = process.env.JWT_SECRET || 'troque-este-segredo-larf';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@larfmarketing.com.br';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

async function start() {
  const app = express();
  const db = await Database.initialize(path.join(__dirname, 'larf-blog.db'));

  app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/blog/uploads', express.static(path.join(__dirname, 'uploads')));
  app.use('/blog', express.static(__dirname));

  app.get('/', (req, res) => res.redirect('/blog'));
  app.get('/blog', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
  app.get('/blog/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, 'uploads');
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
    fileFilter: (req, file, cb) => cb(file.mimetype.startsWith('image/') ? null : new Error('Apenas imagens são permitidas'), file.mimetype.startsWith('image/'))
  });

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

  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);
  if (!admin) {
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run('LARF Marketing', ADMIN_EMAIL, bcrypt.hashSync(ADMIN_PASSWORD, 10), 'admin');
    console.log(`Admin criado: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  }

  seed(db);

  function auth(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token ausente' });
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      res.status(401).json({ error: 'Token inválido' });
    }
  }

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Credenciais inválidas' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  app.get('/api/categories', (req, res) => {
    const rows = db.prepare(`
      SELECT c.*, COUNT(p.id) AS post_count
      FROM categories c
      LEFT JOIN posts p ON p.category_id = c.id AND p.status = 'published'
      GROUP BY c.id
      ORDER BY c.name
    `).all();
    res.json(rows);
  });

  app.post('/api/categories', auth, (req, res) => {
    const slug = slugify(req.body.name || '', { lower: true, strict: true, locale: 'pt' });
    try {
      const info = db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)').run(req.body.name, slug);
      res.status(201).json({ id: info.lastInsertRowid, name: req.body.name, slug });
    } catch {
      res.status(400).json({ error: 'Categoria já existe' });
    }
  });

  app.get('/api/posts', (req, res) => {
    const { category, status = 'published', page = 1, limit = 9, featured } = req.query;
    const params = [status];
    const where = ['p.status = ?'];
    if (category) { where.push('c.slug = ?'); params.push(category); }
    if (featured !== undefined) { where.push('p.featured = ?'); params.push(Number(featured)); }
    const whereStr = 'WHERE ' + where.join(' AND ');
    const total = db.prepare(`SELECT COUNT(*) AS n FROM posts p LEFT JOIN categories c ON c.id = p.category_id ${whereStr}`).get(...params).n;
    const rows = db.prepare(`
      SELECT p.id, p.title, p.slug, p.excerpt, p.cover_url, p.featured, p.read_time, p.status, p.created_at, p.updated_at,
             c.name AS category_name, c.slug AS category_slug, u.name AS author_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN users u ON u.id = p.author_id
      ${whereStr}
      ORDER BY p.featured DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, Number(limit), (Number(page) - 1) * Number(limit));
    res.json({ posts: rows, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  });

  app.get('/api/posts/:slug', (req, res) => {
    const post = db.prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug, u.name AS author_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN users u ON u.id = p.author_id
      WHERE p.slug = ?
    `).get(req.params.slug);
    if (!post) return res.status(404).json({ error: 'Post não encontrado' });
    res.json(post);
  });

  app.get('/api/admin/posts', auth, (req, res) => {
    const { page = 1, limit = 20, status } = req.query;
    const params = [];
    const where = [];
    if (status) { where.push('p.status = ?'); params.push(status); }
    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) AS n FROM posts p ${whereStr}`).get(...params).n;
    const posts = db.prepare(`
      SELECT p.id, p.title, p.slug, p.status, p.featured, p.read_time, p.created_at, p.updated_at, c.name AS category_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereStr}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, Number(limit), (Number(page) - 1) * Number(limit));
    res.json({ posts, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  });

  app.get('/api/admin/posts/:id', auth, (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post não encontrado' });
    res.json(post);
  });

  app.post('/api/admin/posts', auth, (req, res) => {
    const { title, excerpt, content, cover_url, category_id, status, featured, read_time } = req.body;
    const slug = makeUniqueSlug(db, title);
    const info = db.prepare(`
      INSERT INTO posts (title, slug, excerpt, content, cover_url, category_id, status, featured, read_time, author_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, slug, excerpt, content, cover_url, category_id || null, status || 'draft', featured ? 1 : 0, read_time || 5, req.user.id);
    res.status(201).json({ id: info.lastInsertRowid, slug });
  });

  app.put('/api/admin/posts/:id', auth, (req, res) => {
    const { title, excerpt, content, cover_url, category_id, status, featured, read_time } = req.body;
    const info = db.prepare(`
      UPDATE posts SET title = ?, excerpt = ?, content = ?, cover_url = ?, category_id = ?, status = ?, featured = ?, read_time = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(title, excerpt, content, cover_url, category_id || null, status || 'draft', featured ? 1 : 0, read_time || 5, req.params.id);
    if (!info.changes) return res.status(404).json({ error: 'Post não encontrado' });
    res.json({ ok: true });
  });

  app.delete('/api/admin/posts/:id', auth, (req, res) => {
    const info = db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    if (!info.changes) return res.status(404).json({ error: 'Post não encontrado' });
    res.json({ ok: true });
  });

  app.post('/api/admin/upload', auth, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem enviada' });
    res.json({ url: `/blog/uploads/${req.file.filename}` });
  });

  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) return res.status(400).json({ error: 'E-mail inválido' });
    try {
      db.prepare('INSERT INTO newsletter (email) VALUES (?)').run(email);
      res.json({ ok: true });
    } catch {
      res.status(400).json({ error: 'E-mail já cadastrado' });
    }
  });

  app.get('/api/admin/newsletter', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM newsletter ORDER BY created_at DESC').all());
  });

  app.listen(PORT, () => console.log(`LARF blog em http://localhost:${PORT}/blog`));
}

function makeUniqueSlug(db, title) {
  const base = slugify(title || 'post', { lower: true, strict: true, locale: 'pt' }) || 'post';
  let slug = base;
  let i = 1;
  while (db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug)) slug = `${base}-${i++}`;
  return slug;
}

function seed(db) {
  const categories = ['Marketing Digital', 'Tráfego Pago', 'Social Media', 'Branding', 'Sites'];
  categories.forEach(name => {
    const slug = slugify(name, { lower: true, strict: true, locale: 'pt' });
    try { db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)').run(name, slug); } catch {}
  });

  const exists = db.prepare('SELECT id FROM posts LIMIT 1').get();
  if (exists) return;

  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);
  const cat = name => db.prepare('SELECT id FROM categories WHERE name = ?').get(name).id;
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
      cat(category),
      featured,
      admin.id
    );
  });
}

start().catch(err => {
  console.error('Erro ao iniciar LARF blog:', err);
  process.exit(1);
});
