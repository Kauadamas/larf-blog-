const jwt = require('jsonwebtoken');
const { ApiError } = require('./errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'troque-este-segredo-larf';

const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      throw new ApiError(401, 'Token ausente');
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, 'Token expirado');
    }
    if (err instanceof jwt.JsonWebTokenError) {
      throw new ApiError(401, 'Token inválido');
    }
    throw err;
  }
};

module.exports = { authMiddleware, JWT_SECRET };
