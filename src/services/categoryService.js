const slugify = require('slugify');
const { ApiError } = require('../middleware/errorHandler');

class CategoryService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Obter todas as categorias com contagem de posts
   */
  getAllCategories() {
    return this.db.prepare(`
      SELECT c.*, COUNT(p.id) AS post_count
      FROM categories c
      LEFT JOIN posts p ON p.category_id = c.id AND p.status = 'published'
      GROUP BY c.id
      ORDER BY c.name
    `).all();
  }

  /**
   * Criar categoria
   */
  createCategory(data) {
    const slug = slugify(data.name || '', { lower: true, strict: true, locale: 'pt' });

    try {
      const info = this.db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)').run(data.name, slug);
      return { id: info.lastInsertRowid, name: data.name, slug };
    } catch (err) {
      throw new ApiError(400, 'Categoria já existe');
    }
  }

  /**
   * Obter categoria por slug
   */
  getCategoryBySlug(slug) {
    const category = this.db.prepare('SELECT * FROM categories WHERE slug = ?').get(slug);

    if (!category) {
      throw new ApiError(404, 'Categoria não encontrada');
    }

    return category;
  }

  /**
   * Deletar categoria
   */
  deleteCategory(id) {
    const info = this.db.prepare('DELETE FROM categories WHERE id = ?').run(id);

    if (!info.changes) {
      throw new ApiError(404, 'Categoria não encontrada');
    }

    return { ok: true };
  }
}

module.exports = CategoryService;
