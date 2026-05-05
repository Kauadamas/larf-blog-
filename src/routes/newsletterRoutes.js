const express = require('express');
const { authMiddleware } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();
  const NewsletterController = require('../controllers/newsletterController');
  const newsletterController = new NewsletterController(db);

  // Rota pública
  router.post('/newsletter', newsletterController.subscribe);

  // Rotas privadas (admin)
  router.get('/admin/newsletter', authMiddleware, newsletterController.getSubscribers);
  router.delete('/admin/newsletter/:id', authMiddleware, newsletterController.unsubscribe);

  return router;
};
