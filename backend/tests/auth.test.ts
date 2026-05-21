import request from "supertest";
import { app } from "../src/index";
import { prisma } from "../src/config/prisma";
import { redis } from "../src/config/redis";

describe("Auth Endpoints", () => {
  const testUser = {
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  };

  beforeEach(async () => {
    await prisma.user.deleteMany({}); // Clear users before each test
    await redis.flushdb(); // Clear redis data
  });

  it("1. POST /api/auth/register - registers a new user successfully", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.email).toEqual(testUser.email);
  });

  it("2. POST /api/auth/login - returns access + refresh tokens on valid credentials", async () => {
    await request(app).post("/api/auth/register").send(testUser);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: testUser.email, password: testUser.password });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("accessToken");
    expect(res.body.data).toHaveProperty("refreshToken");
    expect(res.body.data.user.email).toEqual(testUser.email);
  });

  it("3. POST /api/auth/login - returns 401 on wrong password", async () => {
    await request(app).post("/api/auth/register").send(testUser);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: testUser.email, password: "wrongpassword" });

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toEqual("INVALID_CREDENTIALS");
  });

  it("4. GET /api/projects - returns 401 when no token is provided", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toEqual("UNAUTHORIZED");
  });
});
