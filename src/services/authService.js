const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { ApiError } = require('../middleware/errorHandler');
const { JWT_SECRET } = require('../middleware/auth');

class AuthService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Login do usuário
   */
  login(email, password) {
    const user = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      throw new ApiError(401, 'Credenciais inválidas');
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  }

  /**
   * Criar usuário (admin only)
   */
  createUser(data) {
    const hashedPassword = bcrypt.hashSync(data.password, 10);

    try {
      const info = this.db.prepare(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
      ).run(data.name, data.email, hashedPassword, data.role || 'admin');

      return { id: info.lastInsertRowid };
    } catch (err) {
      throw new ApiError(400, 'Email já cadastrado');
    }
  }
}

module.exports = AuthService;
