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

async function createRecord(token, overrides = {}) {
  return request(app)
    .post("/api/records")
    .set("Authorization", `Bearer ${token}`)
    .send({
      amount: 1250.75,
      type: "expense",
      category: "Operations",
      record_date: "2026-02-15",
      notes: "Office subscription",
      ...overrides,
    });
}

describe("Financial records - creation and permissions", () => {
  it("admin can create a financial record", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");

    const res = await createRecord(admin.body.data.token, {
      amount: 4999.99,
      type: "income",
      category: "Sales",
      record_date: "2026-01-10",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.record.amount).toBe(4999.99);
    expect(res.body.data.record.type).toBe("income");
  });

  it("analyst cannot create records", async () => {
    const analyst = await registerUser("Analyst", "analyst@example.com", "analyst");
    const res = await createRecord(analyst.body.data.token);

    expect(res.status).toBe(403);
  });

  it("viewer cannot list records", async () => {
    const viewer = await registerUser("Viewer", "viewer@example.com", "viewer");

    const res = await request(app)
      .get("/api/records")
      .set("Authorization", `Bearer ${viewer.body.data.token}`);

    expect(res.status).toBe(403);
  });
});

describe("Financial records - querying and lifecycle", () => {
  it("analyst can list and filter records", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const analyst = await registerUser("Analyst", "analyst@example.com", "analyst");

    await createRecord(admin.body.data.token, {
      amount: 1800,
      type: "expense",
      category: "Operations",
      record_date: "2026-01-12",
      notes: "Cloud hosting",
    });

    await createRecord(admin.body.data.token, {
      amount: 7500,
      type: "income",
      category: "Consulting",
      record_date: "2026-01-25",
      notes: "Client retainer",
    });

    const res = await request(app)
      .get("/api/records?type=expense&category=Operations&from=2026-01-01&to=2026-01-31")
      .set("Authorization", `Bearer ${analyst.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.data).toHaveLength(1);
    expect(res.body.data.data[0].notes).toBe("Cloud hosting");
  });

  it("analyst can fetch a single record", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const analyst = await registerUser("Analyst", "analyst@example.com", "analyst");
    const created = await createRecord(admin.body.data.token, {
      amount: 2200,
      type: "expense",
      category: "Marketing",
      record_date: "2026-03-03",
    });

    const res = await request(app)
      .get(`/api/records/${created.body.data.record.id}`)
      .set("Authorization", `Bearer ${analyst.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.record.category).toBe("Marketing");
  });

  it("admin can update and delete a record", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const analyst = await registerUser("Analyst", "analyst@example.com", "analyst");
    const created = await createRecord(admin.body.data.token, {
      amount: 3200,
      category: "Operations",
      record_date: "2026-03-10",
    });

    const updated = await request(app)
      .patch(`/api/records/${created.body.data.record.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ amount: 3500.5, category: "Infrastructure" });

    expect(updated.status).toBe(200);
    expect(updated.body.data.record.amount).toBe(3500.5);
    expect(updated.body.data.record.category).toBe("Infrastructure");

    const deleted = await request(app)
      .delete(`/api/records/${created.body.data.record.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);

    expect(deleted.status).toBe(200);

    const fetchAfterDelete = await request(app)
      .get(`/api/records/${created.body.data.record.id}`)
      .set("Authorization", `Bearer ${analyst.body.data.token}`);

    expect(fetchAfterDelete.status).toBe(404);
  });
});
