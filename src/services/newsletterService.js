const { ApiError } = require('../middleware/errorHandler');

class NewsletterService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Validar email
   */
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Inscrever no newsletter
   */
  subscribe(email) {
    if (!this.validateEmail(email)) {
      throw new ApiError(400, 'Email inválido');
    }

    try {
      this.db.prepare('INSERT INTO newsletter (email) VALUES (?)').run(email);
      return { ok: true };
    } catch (err) {
      throw new ApiError(400, 'Email já cadastrado');
    }
  }

  /**
   * Obter todos os inscritos (admin)
   */
  getAllSubscribers(page = 1, limit = 50) {
    const total = this.db.prepare('SELECT COUNT(*) AS n FROM newsletter').get().n;

    const subscribers = this.db.prepare(
      'SELECT * FROM newsletter ORDER BY created_at DESC LIMIT ? OFFSET ?'
    ).all(Number(limit), (Number(page) - 1) * Number(limit));

    return {
      subscribers,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    };
  }

  /**
   * Deletar inscrição
   */
  unsubscribe(id) {
    const info = this.db.prepare('DELETE FROM newsletter WHERE id = ?').run(id);

    if (!info.changes) {
      throw new ApiError(404, 'Inscrição não encontrada');
    }

    return { ok: true };
  }
}

module.exports = NewsletterService;
