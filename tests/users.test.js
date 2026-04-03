const request = require("supertest");

const app = require("../task-manager-api/src/app");
const { resetDb, useTestDb } = require("../task-manager-api/src/config/database");

beforeAll(() => {
  useTestDb();
});

beforeEach(() => {
  resetDb();
});

async function registerUser(name, email, role = "viewer") {
  return request(app).post("/api/auth/register").send({
    name,
    email,
    password: "password123",
    role,
  });
}

describe("Users - admin management", () => {
  it("admin can create and list users with filters", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const adminToken = admin.body.data.token;

    const created = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Finance Analyst",
        email: "analyst@example.com",
        password: "password123",
        role: "analyst",
        status: "inactive",
      });

    expect(created.status).toBe(201);
    expect(created.body.data.user.role).toBe("analyst");
    expect(created.body.data.user.status).toBe("inactive");

    const list = await request(app)
      .get("/api/users?status=inactive")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data.data).toHaveLength(1);
    expect(list.body.data.data[0].email).toBe("analyst@example.com");
  });

  it("regular users cannot list users", async () => {
    const viewer = await registerUser("Viewer", "viewer@example.com", "viewer");

    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${viewer.body.data.token}`);

    expect(res.status).toBe(403);
  });
});

describe("Users - profile access and updates", () => {
  it("users can fetch their own profile", async () => {
    const user = await registerUser("Alice", "alice@example.com", "analyst");

    const res = await request(app)
      .get(`/api/users/${user.body.data.user.id}`)
      .set("Authorization", `Bearer ${user.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe("alice@example.com");
  });

  it("admin can update another user's role and status", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const analyst = await registerUser("Alice", "alice@example.com", "analyst");

    const res = await request(app)
      .patch(`/api/users/${analyst.body.data.user.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ role: "viewer", status: "inactive" });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe("viewer");
    expect(res.body.data.user.status).toBe("inactive");
  });

  it("non-admin users cannot change their own role", async () => {
    const analyst = await registerUser("Alice", "alice@example.com", "analyst");

    const res = await request(app)
      .patch(`/api/users/${analyst.body.data.user.id}`)
      .set("Authorization", `Bearer ${analyst.body.data.token}`)
      .send({ role: "admin" });

    expect(res.status).toBe(403);
  });
});

describe("Users - deletion rules", () => {
  it("admin can archive another user", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");
    const viewer = await registerUser("Viewer", "viewer@example.com", "viewer");

    const archived = await request(app)
      .delete(`/api/users/${viewer.body.data.user.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);

    expect(archived.status).toBe(200);

    const fetchAfterDelete = await request(app)
      .get(`/api/users/${viewer.body.data.user.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);

    expect(fetchAfterDelete.status).toBe(404);
  });

  it("admin cannot archive their own account", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");

    const res = await request(app)
      .delete(`/api/users/${admin.body.data.user.id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);

    expect(res.status).toBe(400);
  });
});
