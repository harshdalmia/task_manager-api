const UserService = require("../services/userService");
const { sendSuccess } = require("../utils/response");

const UserController = {
  index(req, res, next) {
    try {
      const result = UserService.listUsers({
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
        search: req.query.search,
        role: req.query.role,
        status: req.query.status,
      });

      return sendSuccess(res, result, 200, "Users fetched successfully.");
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const user = await UserService.createUser(req.body);
      return sendSuccess(res, { user }, 201, "User created successfully.");
    } catch (err) {
      next(err);
    }
  },

  show(req, res, next) {
    try {
      const user = UserService.getUser(req.params.id, req.user);
      return sendSuccess(res, { user }, 200, "User fetched successfully.");
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const user = await UserService.updateUser(req.params.id, req.body, req.user);
      return sendSuccess(res, { user }, 200, "User updated successfully.");
    } catch (err) {
      next(err);
    }
  },

  destroy(req, res, next) {
    try {
      const result = UserService.deleteUser(req.params.id, req.user);
      return sendSuccess(res, result, 200, "User archived successfully.");
    } catch (err) {
      next(err);
    }
  },
};

module.exports = UserController;
