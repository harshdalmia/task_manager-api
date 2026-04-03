const request = require("supertest");

const app = require("../src/app");
const { resetDb, useTestDb } = require("../src/config/database");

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

describe("Auth - POST /api/auth/register", () => {
  it("registers a user and returns a token", async () => {
    const res = await registerUser("Alice", "alice@example.com");

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(res.body.data.user.role).toBe("viewer");
    expect(res.body.data.user.status).toBe("active");
  });

  it("rejects duplicate emails", async () => {
    await registerUser("Alice", "alice@example.com");
    const res = await registerUser("Alice 2", "alice@example.com");

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });
});

describe("Auth - POST /api/auth/login", () => {
  it("logs in with valid credentials", async () => {
    await registerUser("Alice", "alice@example.com", "analyst");

    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe("analyst");
  });

  it("rejects inactive users", async () => {
    const admin = await registerUser("Admin", "admin@example.com", "admin");

    await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        name: "Dormant User",
        email: "dormant@example.com",
        password: "password123",
        role: "viewer",
        status: "inactive",
      });

    const res = await request(app).post("/api/auth/login").send({
      email: "dormant@example.com",
      password: "password123",
    });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/inactive/i);
  });
});

describe("Auth - GET /api/auth/me", () => {
  it("returns the authenticated user profile", async () => {
    const registered = await registerUser("Alice", "alice@example.com", "analyst");

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${registered.body.data.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(res.body.data.user.role).toBe("analyst");
  });

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});
