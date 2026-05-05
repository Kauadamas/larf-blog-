const CategoryService = require('../services/categoryService');
const { validateCategoryCreate } = require('../validators/postValidator');

class CategoryController {
  constructor(db) {
    this.service = new CategoryService(db);
  }

  /**
   * GET /api/categories
   * Obter todas as categorias
   */
  getCategories = (req, res, next) => {
    try {
      const categories = this.service.getAllCategories();
      res.json(categories);
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/categories
   * Criar categoria
   */
  createCategory = (req, res, next) => {
    try {
      const validatedData = validateCategoryCreate(req.body);
      const result = this.service.createCategory(validatedData);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * DELETE /api/categories/:id
   * Deletar categoria
   */
  deleteCategory = (req, res, next) => {
    try {
      const result = this.service.deleteCategory(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = CategoryController;
