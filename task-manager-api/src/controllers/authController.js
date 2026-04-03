const AuthService = require("../services/authService");
const { sendSuccess } = require("../utils/response");

const AuthController = {
  async register(req, res, next) {
    try {
      const { name, email, password, role } = req.body;
      const { user, token } = await AuthService.register({
        name,
        email,
        password,
        role,
      });

      return sendSuccess(res, { user, token }, 201, "User registered successfully.");
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, token } = await AuthService.login({ email, password });
      return sendSuccess(res, { user, token }, 200, "Logged in successfully.");
    } catch (err) {
      next(err);
    }
  },

  me(req, res) {
    return sendSuccess(res, { user: req.user }, 200, "Current user fetched successfully.");
  },
};

module.exports = AuthController;
