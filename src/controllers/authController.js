const AuthService = require('../services/authService');
const { ApiError } = require('../middleware/errorHandler');

class AuthController {
  constructor(db) {
    this.service = new AuthService(db);
  }

  /**
   * POST /api/auth/login
   * Fazer login
   */
  login = (req, res, next) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new ApiError(400, 'Email e senha são obrigatórios');
      }

      const result = this.service.login(email, password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = AuthController;
