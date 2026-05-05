const express = require('express');
const { authMiddleware } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();
  const CategoryController = require('../controllers/categoryController');
  const categoryController = new CategoryController(db);

  // Rotas públicas
  router.get('/', categoryController.getCategories);

  // Rotas privadas (admin)
  router.post('/', authMiddleware, categoryController.createCategory);
  router.delete('/:id', authMiddleware, categoryController.deleteCategory);

  return router;
};
