const { getDb } = require("../config/database");

function buildRecordWhereClause(
  {
    search = "",
    type,
    category,
    from,
    to,
    minAmountCents,
    maxAmountCents,
  } = {},
  alias = "r"
) {
  const conditions = [`${alias}.deleted_at IS NULL`];
  const params = [];

  if (search) {
    conditions.push(`(${alias}.category LIKE ? OR ${alias}.notes LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }

  if (type) {
    conditions.push(`${alias}.type = ?`);
    params.push(type);
  }

  if (category) {
    conditions.push(`${alias}.category = ?`);
    params.push(category);
  }

  if (from) {
    conditions.push(`${alias}.record_date >= ?`);
    params.push(from);
  }

  if (to) {
    conditions.push(`${alias}.record_date <= ?`);
    params.push(to);
  }

  if (minAmountCents !== undefined && minAmountCents !== null) {
    conditions.push(`${alias}.amount_cents >= ?`);
    params.push(minAmountCents);
  }

  if (maxAmountCents !== undefined && maxAmountCents !== null) {
    conditions.push(`${alias}.amount_cents <= ?`);
    params.push(maxAmountCents);
  }

  return {
    whereClause: conditions.join(" AND "),
    params,
  };
}

const recordSelect = `
  SELECT
    r.id,
    r.amount_cents,
    r.type,
    r.category,
    r.record_date,
    r.notes,
    r.created_by,
    r.updated_by,
    r.created_at,
    r.updated_at,
    creator.name AS created_by_name,
    updater.name AS updated_by_name
  FROM financial_records r
  JOIN users creator ON creator.id = r.created_by
  LEFT JOIN users updater ON updater.id = r.updated_by
`;

const RecordModel = {
  findById(id) {
    const db = getDb();
    return db
      .prepare(
        `${recordSelect}
         WHERE r.id = ? AND r.deleted_at IS NULL`
      )
      .get([id]);
  },

  findAll(filters = {}) {
    const db = getDb();
    const { page = 1, limit = 10 } = filters;
    const offset = (page - 1) * limit;
    const { whereClause, params } = buildRecordWhereClause(filters);

    const rows = db
      .prepare(
        `${recordSelect}
         WHERE ${whereClause}
         ORDER BY r.record_date DESC, r.created_at DESC, r.id DESC
         LIMIT ? OFFSET ?`
      )
      .all([...params, limit, offset]);

    const countRow = db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM financial_records r
         WHERE ${whereClause}`
      )
      .get(params);

    return { rows, total: countRow.total };
  },

  create({ amountCents, type, category, recordDate, notes = "", actorId }) {
    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO financial_records (
           amount_cents,
           type,
           category,
           record_date,
           notes,
           created_by,
           updated_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run([amountCents, type, category, recordDate, notes, actorId, actorId]);

    return this.findById(result.lastInsertRowid);
  },

  update(id, fields, actorId) {
    const db = getDb();
    const fieldMap = {
      amountCents: "amount_cents",
      type: "type",
      category: "category",
      recordDate: "record_date",
      notes: "notes",
    };

    const updates = Object.entries(fieldMap).filter(
      ([field]) => fields[field] !== undefined
    );

    if (updates.length === 0) {
      return this.findById(id);
    }

    const setClause = updates.map(([, column]) => `${column} = ?`).join(", ");
    const values = updates.map(([field]) => fields[field]);

    db.prepare(
      `UPDATE financial_records
       SET ${setClause}, updated_by = ?, updated_at = datetime('now')
       WHERE id = ? AND deleted_at IS NULL`
    ).run([...values, actorId, id]);

    return this.findById(id);
  },

  softDelete(id) {
    const db = getDb();
    const result = db
      .prepare(
        `UPDATE financial_records
         SET deleted_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run([id]);

    return result.changes > 0;
  },

  getSummaryTotals({ from, to } = {}) {
    const db = getDb();
    const { whereClause, params } = buildRecordWhereClause({ from, to });

    return db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN r.type = 'income' THEN r.amount_cents END), 0) AS income_cents,
           COALESCE(SUM(CASE WHEN r.type = 'expense' THEN r.amount_cents END), 0) AS expense_cents,
           COUNT(*) AS record_count
         FROM financial_records r
         WHERE ${whereClause}`
      )
      .get(params);
  },

  getCategoryBreakdown({ from, to } = {}) {
    const db = getDb();
    const { whereClause, params } = buildRecordWhereClause({ from, to });

    return db
      .prepare(
        `SELECT
           r.category,
           COALESCE(SUM(CASE WHEN r.type = 'income' THEN r.amount_cents END), 0) AS income_cents,
           COALESCE(SUM(CASE WHEN r.type = 'expense' THEN r.amount_cents END), 0) AS expense_cents,
           COUNT(*) AS record_count
         FROM financial_records r
         WHERE ${whereClause}
         GROUP BY r.category
         ORDER BY ABS(
           COALESCE(SUM(CASE WHEN r.type = 'income' THEN r.amount_cents END), 0) -
           COALESCE(SUM(CASE WHEN r.type = 'expense' THEN r.amount_cents END), 0)
         ) DESC, r.category ASC`
      )
      .all(params);
  },

  getTrends({ from, to, trendBy = "month" } = {}) {
    const db = getDb();
    const { whereClause, params } = buildRecordWhereClause({ from, to });
    const periodExpression =
      trendBy === "week"
        ? "strftime('%Y-W%W', r.record_date)"
        : "strftime('%Y-%m', r.record_date)";

    return db
      .prepare(
        `SELECT
           ${periodExpression} AS period,
           COALESCE(SUM(CASE WHEN r.type = 'income' THEN r.amount_cents END), 0) AS income_cents,
           COALESCE(SUM(CASE WHEN r.type = 'expense' THEN r.amount_cents END), 0) AS expense_cents,
           COUNT(*) AS record_count
         FROM financial_records r
         WHERE ${whereClause}
         GROUP BY period
         ORDER BY period ASC`
      )
      .all(params);
  },

  getRecentActivity({ from, to, limit = 5 } = {}) {
    const db = getDb();
    const { whereClause, params } = buildRecordWhereClause({ from, to });

    return db
      .prepare(
        `${recordSelect}
         WHERE ${whereClause}
         ORDER BY r.record_date DESC, r.created_at DESC, r.id DESC
         LIMIT ?`
      )
      .all([...params, limit]);
  },
};

module.exports = RecordModel;
