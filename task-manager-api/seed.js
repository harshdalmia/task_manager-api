require("dotenv").config();

const bcrypt = require("bcryptjs");

const { getDb } = require("./src/config/database");
const { amountToCents } = require("./src/utils/finance");

const SALT_ROUNDS = 12;

async function seed() {
  const db = getDb();
  const passwordHash = await bcrypt.hash("password123", SALT_ROUNDS);

  const users = [
    {
      name: "Admin User",
      email: "admin@finboard.local",
      role: "admin",
      status: "active",
    },
    {
      name: "Riya Analyst",
      email: "analyst@finboard.local",
      role: "analyst",
      status: "active",
    },
    {
      name: "Vikram Viewer",
      email: "viewer@finboard.local",
      role: "viewer",
      status: "active",
    },
  ];

  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (name, email, password, role, status)
     VALUES (?, ?, ?, ?, ?)`
  );

  const userIds = {};
  for (const user of users) {
    const result = insertUser.run([
      user.name,
      user.email,
      passwordHash,
      user.role,
      user.status,
    ]);

    if (result.lastInsertRowid) {
      userIds[user.email] = result.lastInsertRowid;
    } else {
      const existing = db.prepare("SELECT id FROM users WHERE email = ?").get([user.email]);
      userIds[user.email] = existing.id;
    }
  }

  const records = [
    {
      amount: 9500,
      type: "income",
      category: "Sales",
      record_date: "2026-01-05",
      notes: "Quarterly SaaS renewals",
    },
    {
      amount: 1800,
      type: "expense",
      category: "Operations",
      record_date: "2026-01-09",
      notes: "Cloud infrastructure invoice",
    },
    {
      amount: 2400,
      type: "income",
      category: "Consulting",
      record_date: "2026-02-14",
      notes: "Advisory engagement",
    },
    {
      amount: 650,
      type: "expense",
      category: "Marketing",
      record_date: "2026-02-18",
      notes: "Paid acquisition campaign",
    },
    {
      amount: 1200,
      type: "expense",
      category: "People",
      record_date: "2026-03-01",
      notes: "Training reimbursement",
    },
    {
      amount: 11250,
      type: "income",
      category: "Enterprise",
      record_date: "2026-03-11",
      notes: "Annual enterprise contract",
    },
  ];

  const insertRecord = db.prepare(
    `INSERT OR IGNORE INTO financial_records (
       amount_cents,
       type,
       category,
       record_date,
       notes,
       created_by,
       updated_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  for (const record of records) {
    insertRecord.run([
      amountToCents(record.amount),
      record.type,
      record.category,
      record.record_date,
      record.notes,
      userIds["admin@finboard.local"],
      userIds["admin@finboard.local"],
    ]);
  }

  console.log("Finance Dashboard API seed complete.");
  console.log("All seeded users use password: password123");
  console.log("");
  console.log("Role     Email");
  console.log("-------  ------------------------");
  users.forEach((user) => {
    console.log(`${user.role.padEnd(7)} ${user.email}`);
  });
  console.log("");
  console.log(`Financial records inserted: ${records.length}`);
}

seed().catch((err) => {
  console.error("Seeding failed:", err.message);
  process.exit(1);
});
