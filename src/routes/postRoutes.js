const express = require('express');
const { authMiddleware } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();
  const PostController = require('../controllers/postController');
  const postController = new PostController(db);

  // Rotas públicas
  router.get('/posts', postController.getPosts);
  router.get('/posts/:slug', postController.getPostBySlug);

  // Rotas privadas (admin)
  router.get('/admin/posts', authMiddleware, postController.getAdminPosts);
  router.get('/admin/posts/:id', authMiddleware, postController.getAdminPostById);
  router.post('/admin/posts', authMiddleware, postController.createPost);
  router.put('/admin/posts/:id', authMiddleware, postController.updatePost);
  router.delete('/admin/posts/:id', authMiddleware, postController.deletePost);

  return router;
};
