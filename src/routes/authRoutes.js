const express = require('express');
const { authMiddleware } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();
  const AuthController = require('../controllers/authController');
  const authController = new AuthController(db);

  // Rotas públicas
  router.post('/login', authController.login);

  return router;
};
