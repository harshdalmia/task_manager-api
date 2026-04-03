const request = require("supertest");

const app = require("../src/app");
const { resetDb, useTestDb } = require("../src/config/database");

beforeAll(() => {
  useTestDb();
});

beforeEach(() => {
  resetDb();
});

async function registerUser(name, email, role) {
  return request(app).post("/api/auth/register").send({
    name,
    email,
    password: "password123",
    role,
  });
}

async function createRecord(token, payload) {
  return request(app)
    .post("/api/records")
    .set("Authorization", `Bearer ${token}`)
    .send(payload);
}

async function seedDashboardRecords(adminToken) {
  await createRecord(adminToken, {
    amount: 5000,
    type: "income",
    category: "Sales",
    record_date: "2026-01-05",
    notes: "January sales batch",
  });

  await createRecord(adminToken, {
    amount: 1200,
    type: "expense",
    category: "Operations",
    record_date: "2026-01-10",
    notes: "Hosting and tools",
  });

  await createRecord(adminToken, {
    amount: 300,
    type: "expense",
    category: "Marketing",
    record_date: "2026-02-02",
    notes: "Campaign design",
  });

  await createRecord(adminToken, {
    amount: 2500,
    type: "income",
    category: "Consulting",
    record_date: "2026-02-15",
    notes: "Advisory retainer",
  });
}

describe("Dashboard summary", () => {
  it("viewer can access summary totals, category totals, trends, and recent activity", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const viewer = await registerUser("Viewer", "viewer@example.com", "viewer");

    await seedDashboardRecords(admin.body.data.token);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${viewer.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totals.totalIncome).toBe(7500);
    expect(res.body.data.totals.totalExpenses).toBe(1500);
    expect(res.body.data.totals.netBalance).toBe(6000);
    expect(res.body.data.totals.recordCount).toBe(4);
    expect(res.body.data.categoryTotals.length).toBeGreaterThan(0);
    expect(res.body.data.trends).toHaveLength(2);
    expect(res.body.data.recentActivity[0].record_date).toBe("2026-02-15");
  });

  it("summary respects date range filters", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const viewer = await registerUser("Viewer", "viewer@example.com", "viewer");

    await seedDashboardRecords(admin.body.data.token);

    const res = await request(app)
      .get("/api/dashboard/summary?from=2026-02-01&to=2026-02-28")
      .set("Authorization", `Bearer ${viewer.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totals.totalIncome).toBe(2500);
    expect(res.body.data.totals.totalExpenses).toBe(300);
    expect(res.body.data.totals.recordCount).toBe(2);
    expect(res.body.data.trends).toHaveLength(1);
  });
});
