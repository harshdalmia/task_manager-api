const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");

const SALT_ROUNDS = 12;

const UserService = {
  listUsers(filters) {
    const { rows, total } = UserModel.findAll(filters);
    const { page = 1, limit = 10 } = filters;

    return {
      data: rows,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async createUser({ name, email, password, role = "viewer", status = "active" }) {
    const existing = UserModel.findAnyByEmail(email);
    if (existing) {
      const err = new Error("An account with this email already exists.");
      err.status = 409;
      throw err;
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    return UserModel.create({
      name,
      email,
      password: hashedPassword,
      role,
      status,
    });
  },

  getUser(id, requestingUser) {
    if (requestingUser.role !== "admin" && requestingUser.id !== Number(id)) {
      const err = new Error("Access denied.");
      err.status = 403;
      throw err;
    }

    const user = UserModel.findById(id);
    if (!user) {
      const err = new Error("User not found.");
      err.status = 404;
      throw err;
    }

    return user;
  },

  async updateUser(id, fields, requestingUser) {
    if (requestingUser.role !== "admin" && requestingUser.id !== Number(id)) {
      const err = new Error("Access denied.");
      err.status = 403;
      throw err;
    }

    const user = UserModel.findById(id);
    if (!user) {
      const err = new Error("User not found.");
      err.status = 404;
      throw err;
    }

    if (
      requestingUser.role !== "admin" &&
      (fields.role !== undefined || fields.status !== undefined)
    ) {
      const err = new Error("Only admins can change role or status.");
      err.status = 403;
      throw err;
    }

    if (fields.email && fields.email !== user.email) {
      const existing = UserModel.findAnyByEmail(fields.email);
      if (existing && existing.id !== Number(id)) {
        const err = new Error("Email is already in use.");
        err.status = 409;
        throw err;
      }
    }

    if (fields.password) {
      fields.password = await bcrypt.hash(fields.password, SALT_ROUNDS);
    }

    return UserModel.update(id, fields);
  },

  deleteUser(id, requestingUser) {
    if (requestingUser.role !== "admin") {
      const err = new Error("Access denied. Allowed roles: admin.");
      err.status = 403;
      throw err;
    }

    if (requestingUser.id === Number(id)) {
      const err = new Error("You cannot archive your own account.");
      err.status = 400;
      throw err;
    }

    const deleted = UserModel.softDelete(id);
    if (!deleted) {
      const err = new Error("User not found.");
      err.status = 404;
      throw err;
    }

    return { message: "User archived successfully." };
  },
};

module.exports = UserService;
