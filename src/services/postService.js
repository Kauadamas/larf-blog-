const { makeUniqueSlug } = require('../utils/slugify');
const { ApiError } = require('../middleware/errorHandler');

class PostService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Obter posts públicos com filtros
   */
  getPublicPosts(filters = {}) {
    const { category, page = 1, limit = 9, featured } = filters;
    const params = ['published'];
    const where = ['p.status = ?'];

    if (category) {
      where.push('c.slug = ?');
      params.push(category);
    }

    if (featured !== undefined) {
      where.push('p.featured = ?');
      params.push(Number(featured));
    }

    const whereStr = 'WHERE ' + where.join(' AND ');

    const total = this.db.prepare(
      `SELECT COUNT(*) AS n FROM posts p LEFT JOIN categories c ON c.id = p.category_id ${whereStr}`
    ).get(...params).n;

    const rows = this.db.prepare(`
      SELECT p.id, p.title, p.slug, p.excerpt, p.cover_url, p.featured, p.read_time, p.status, p.created_at, p.updated_at,
             c.name AS category_name, c.slug AS category_slug, u.name AS author_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN users u ON u.id = p.author_id
      ${whereStr}
      ORDER BY p.featured DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, Number(limit), (Number(page) - 1) * Number(limit));

    return {
      posts: rows,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    };
  }

  /**
   * Obter post público pelo slug
   */
  getPublicPostBySlug(slug) {
    const post = this.db.prepare(`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug, u.name AS author_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN users u ON u.id = p.author_id
      WHERE p.slug = ? AND p.status = 'published'
    `).get(slug);

    if (!post) {
      throw new ApiError(404, 'Post não encontrado');
    }

    return post;
  }

  /**
   * Obter posts do admin (com todos os status)
   */
  getAdminPosts(filters = {}) {
    const { page = 1, limit = 20, status } = filters;
    const params = [];
    const where = [];

    if (status) {
      where.push('p.status = ?');
      params.push(status);
    }

    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const total = this.db.prepare(`SELECT COUNT(*) AS n FROM posts p ${whereStr}`).get(...params).n;

    const posts = this.db.prepare(`
      SELECT p.id, p.title, p.slug, p.status, p.featured, p.read_time, p.created_at, p.updated_at, c.name AS category_name
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereStr}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, Number(limit), (Number(page) - 1) * Number(limit));

    return {
      posts,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    };
  }

  /**
   * Obter post específico do admin
   */
  getAdminPostById(id) {
    const post = this.db.prepare('SELECT * FROM posts WHERE id = ?').get(id);

    if (!post) {
      throw new ApiError(404, 'Post não encontrado');
    }

    return post;
  }

  /**
   * Criar novo post
   */
  createPost(data, authorId) {
    const slug = makeUniqueSlug(this.db, data.title);

    const info = this.db.prepare(`
      INSERT INTO posts (title, slug, excerpt, content, cover_url, category_id, status, featured, read_time, author_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.title,
      slug,
      data.excerpt,
      data.content,
      data.coverUrl,
      data.categoryId,
      data.status,
      data.featured ? 1 : 0,
      data.readTime,
      authorId
    );

    return { id: info.lastInsertRowid, slug };
  }

  /**
   * Atualizar post
   */
  updatePost(id, data) {
    const info = this.db.prepare(`
      UPDATE posts SET title = ?, excerpt = ?, content = ?, cover_url = ?, category_id = ?, status = ?, featured = ?, read_time = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.title,
      data.excerpt,
      data.content,
      data.coverUrl,
      data.categoryId,
      data.status,
      data.featured ? 1 : 0,
      data.readTime,
      id
    );

    if (!info.changes) {
      throw new ApiError(404, 'Post não encontrado');
    }

    return { ok: true };
  }

  /**
   * Deletar post
   */
  deletePost(id) {
    const info = this.db.prepare('DELETE FROM posts WHERE id = ?').run(id);

    if (!info.changes) {
      throw new ApiError(404, 'Post não encontrado');
    }

    return { ok: true };
  }
}

module.exports = PostService;
