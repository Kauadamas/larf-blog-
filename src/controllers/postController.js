const PostService = require('../services/postService');
const { validatePostCreate } = require('../validators/postValidator');

class PostController {
  constructor(db) {
    this.service = new PostService(db);
  }

  /**
   * GET /api/posts
   * Obter posts públicos com paginação e filtros
   */
  getPosts = (req, res, next) => {
    try {
      const { category, page, limit, featured } = req.query;
      const result = this.service.getPublicPosts({ category, page, limit, featured });
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/posts/:slug
   * Obter post públlico por slug
   */
  getPostBySlug = (req, res, next) => {
    try {
      const post = this.service.getPublicPostBySlug(req.params.slug);
      res.json(post);
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/posts
   * Obter posts para admin (todos os status)
   */
  getAdminPosts = (req, res, next) => {
    try {
      const { page, limit, status } = req.query;
      const result = this.service.getAdminPosts({ page, limit, status });
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/admin/posts/:id
   * Obter post específico do admin
   */
  getAdminPostById = (req, res, next) => {
    try {
      const post = this.service.getAdminPostById(req.params.id);
      res.json(post);
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/admin/posts
   * Criar novo post
   */
  createPost = (req, res, next) => {
    try {
      const validatedData = validatePostCreate(req.body);
      const result = this.service.createPost(validatedData, req.user.id);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * PUT /api/admin/posts/:id
   * Atualizar post
   */
  updatePost = (req, res, next) => {
    try {
      const validatedData = validatePostCreate(req.body);
      const result = this.service.updatePost(req.params.id, validatedData);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  /**
   * DELETE /api/admin/posts/:id
   * Deletar post
   */
  deletePost = (req, res, next) => {
    try {
      const result = this.service.deletePost(req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = PostController;
