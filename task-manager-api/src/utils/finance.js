function amountToCents(amount) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    const err = new Error("Amount must be a valid number.");
    err.status = 400;
    throw err;
  }

  return Math.round(numericAmount * 100);
}

function centsToAmount(cents = 0) {
  return Number((Number(cents || 0) / 100).toFixed(2));
}

function mapRecord(record) {
  if (!record) return null;

  const { amount_cents, ...rest } = record;
  return {
    ...rest,
    amount: centsToAmount(amount_cents),
  };
}

function mapRecords(records) {
  return records.map(mapRecord);
}

module.exports = {
  amountToCents,
  centsToAmount,
  mapRecord,
  mapRecords,
};
