const NewsletterService = require('../services/newsletterService');
const { ApiError } = require('../middleware/errorHandler');

class NewsletterController {
  constructor(db) {
    this.service = new NewsletterService(db);
  }

  /**
   * POST /api/newsletter
   * Inscrever no newsletter
   */
  subscribe = (req, res, next) => {
    try {
      const { email } = req.body;

      if (!email) {
        throw new ApiError(400, 'Email é obrigatório');
      }

      const result = this.service.subscribe(email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/newsletter
   * Obter inscritos no newsletter
   */
  getSubscribers = (req, res, next) => {
    try {
      const { page, limit } = req.query;
      const result = this.service.getAllSubscribers(page, limit);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * DELETE /api/admin/newsletter/:id
   * Remover inscrição
   */
  unsubscribe = (req, res, next) => {
    try {
      const result = this.service.unsubscribe(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = NewsletterController;
