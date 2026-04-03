const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

const SALT_ROUNDS = 12;

function sanitizeUser(user) {
  if (!user) return null;

  const { password, deleted_at, ...safeUser } = user;
  return safeUser;
}

const AuthService = {
  async register({ name, email, password, role = "viewer" }) {
    const existing = UserModel.findAnyByEmail(email);
    if (existing) {
      const err = new Error("An account with this email already exists.");
      err.status = 409;
      throw err;
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = UserModel.create({
      name,
      email,
      password: hashedPassword,
      role,
      status: "active",
    });

    return { user, token: this.generateToken(user) };
  },

  async login({ email, password }) {
    const user = UserModel.findAuthByEmail(email);
    if (!user) {
      const err = new Error("Invalid email or password.");
      err.status = 401;
      throw err;
    }

    if (user.status !== "active") {
      const err = new Error("Your account is inactive. Please contact an administrator.");
      err.status = 403;
      throw err;
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      const err = new Error("Invalid email or password.");
      err.status = 401;
      throw err;
    }

    const safeUser = sanitizeUser(user);
    return { user: safeUser, token: this.generateToken(safeUser) };
  },

  generateToken(user) {
    return jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "fallback_dev_secret",
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
  },

  verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET || "fallback_dev_secret");
  },
};

module.exports = AuthService;
