const RecordModel = require("../models/recordModel");
const { amountToCents, mapRecord, mapRecords } = require("../utils/finance");
const { assertAmountRange, assertDateRange } = require("../utils/ranges");

function buildNormalizedFilters(filters = {}) {
  const normalized = {
    page: Number(filters.page) || 1,
    limit: Number(filters.limit) || 10,
    search: filters.search,
    type: filters.type,
    category: filters.category,
    from: filters.from,
    to: filters.to,
  };

  if (filters.minAmount !== undefined) {
    normalized.minAmountCents = amountToCents(filters.minAmount);
  }

  if (filters.maxAmount !== undefined) {
    normalized.maxAmountCents = amountToCents(filters.maxAmount);
  }

  assertDateRange(normalized.from, normalized.to);
  assertAmountRange(normalized.minAmountCents, normalized.maxAmountCents);

  return normalized;
}

const RecordService = {
  listRecords(filters) {
    const normalizedFilters = buildNormalizedFilters(filters);
    const { rows, total } = RecordModel.findAll(normalizedFilters);

    return {
      data: mapRecords(rows),
      pagination: {
        total,
        page: normalizedFilters.page,
        limit: normalizedFilters.limit,
        totalPages: Math.ceil(total / normalizedFilters.limit) || 1,
      },
    };
  },

  getRecord(id) {
    const record = RecordModel.findById(id);
    if (!record) {
      const err = new Error("Financial record not found.");
      err.status = 404;
      throw err;
    }

    return mapRecord(record);
  },

  createRecord(data, requestingUser) {
    const record = RecordModel.create({
      amountCents: amountToCents(data.amount),
      type: data.type,
      category: data.category,
      recordDate: data.record_date,
      notes: data.notes || "",
      actorId: requestingUser.id,
    });

    return mapRecord(record);
  },

  updateRecord(id, data, requestingUser) {
    this.getRecord(id);

    const updates = {
      type: data.type,
      category: data.category,
      recordDate: data.record_date,
      notes: data.notes,
    };

    if (data.amount !== undefined) {
      updates.amountCents = amountToCents(data.amount);
    }

    const updatedRecord = RecordModel.update(id, updates, requestingUser.id);
    return mapRecord(updatedRecord);
  },

  deleteRecord(id) {
    this.getRecord(id);

    const deleted = RecordModel.softDelete(id);
    if (!deleted) {
      const err = new Error("Financial record not found.");
      err.status = 404;
      throw err;
    }

    return { message: "Financial record deleted successfully." };
  },
};

module.exports = RecordService;
