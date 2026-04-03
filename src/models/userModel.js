const { getDb } = require("../config/database");

const safeUserColumns = `
  id,
  name,
  email,
  role,
  status,
  created_at,
  updated_at
`;

const UserModel = {
  findAuthByEmail(email) {
    const db = getDb();
    return db
      .prepare(
        `SELECT *
         FROM users
         WHERE email = ? AND deleted_at IS NULL`
      )
      .get([email]);
  },

  findAnyByEmail(email) {
    const db = getDb();
    return db
      .prepare(
        `SELECT *
         FROM users
         WHERE email = ?`
      )
      .get([email]);
  },

  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `SELECT ${safeUserColumns}
         FROM users
         WHERE id = ? AND deleted_at IS NULL`
      )
      .get([id]);
  },

  create({ name, email, password, role = "viewer", status = "active" }) {
    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password, role, status)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run([name, email, password, role, status]);

    return this.findById(result.lastInsertRowid);
  },

  findAll({ page = 1, limit = 10, search = "", role, status } = {}) {
    const db = getDb();
    const offset = (page - 1) * limit;
    const conditions = ["deleted_at IS NULL"];
    const params = [];

    if (search) {
      conditions.push("(name LIKE ? OR email LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
      conditions.push("role = ?");
      params.push(role);
    }

    if (status) {
      conditions.push("status = ?");
      params.push(status);
    }

    const whereClause = conditions.join(" AND ");

    const rows = db
      .prepare(
        `SELECT ${safeUserColumns}
         FROM users
         WHERE ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`
      )
      .all([...params, limit, offset]);

    const countRow = db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM users
         WHERE ${whereClause}`
      )
      .get(params);

    return { rows, total: countRow.total };
  },

  update(id, fields) {
    const db = getDb();
    const allowedFields = ["name", "email", "password", "role", "status"];
    const updates = Object.keys(fields).filter(
      (field) => allowedFields.includes(field) && fields[field] !== undefined
    );

    if (updates.length === 0) {
      return this.findById(id);
    }

    const setClause = updates.map((field) => `${field} = ?`).join(", ");
    const values = updates.map((field) => fields[field]);

    db.prepare(
      `UPDATE users
       SET ${setClause}, updated_at = datetime('now')
       WHERE id = ? AND deleted_at IS NULL`
    ).run([...values, id]);

    return this.findById(id);
  },

  softDelete(id) {
    const db = getDb();
    const result = db
      .prepare(
        `UPDATE users
         SET deleted_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run([id]);

    return result.changes > 0;
  },
};

module.exports = UserModel;
