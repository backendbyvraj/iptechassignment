import request from "supertest";
import { app } from "../src/index";
import { prisma } from "../src/config/prisma";
import { redis } from "../src/config/redis";
import { User } from "@prisma/client";

describe("Project Endpoints", () => {
  let user: User;
  let accessToken: string;

  beforeAll(async () => {
    await prisma.user.deleteMany({});
    await prisma.project.deleteMany({});
    await prisma.projectMember.deleteMany({});
    await redis.flushdb();

    // Register and login a user to get an access token
    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Project Owner",
      email: "owner@example.com",
      password: "password123",
    });
    user = registerRes.body.data;

    const loginRes = await request(app).post("/api/auth/login").send({
      email: "owner@example.com",
      password: "password123",
    });
    accessToken = loginRes.body.data.accessToken;
  });

  afterEach(async () => {
    await prisma.project.deleteMany({});
    await prisma.projectMember.deleteMany({});
    await redis.flushdb();
  });

  it("5. POST /api/projects - creates a project for an authenticated user", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        name: "My New Project",
        description: "A project for testing",
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.name).toEqual("My New Project");
    expect(res.body.data.ownerId).toEqual(user.id);

    const projectInDb = await prisma.project.findUnique({
      where: { id: res.body.data.id },
      include: { members: true },
    });
    expect(projectInDb).toBeDefined();
    expect(projectInDb!.members).toHaveLength(1);
    expect(projectInDb!.members[0].userId).toEqual(user.id);
    expect(projectInDb!.members[0].role).toEqual("owner");
  });

  it("6. GET /api/projects/:id - returns 403 when accessed by a non-member", async () => {
    const project = await prisma.project.create({
      data: {
        name: "Another Project",
        ownerId: user.id,
        members: { create: { userId: user.id, role: "owner" } },
      },
    });

    const anotherUserRes = await request(app).post("/api/auth/register").send({
      name: "Another User",
      email: "another@example.com",
      password: "password123",
    });
    const anotherAccessToken = (await request(app).post("/api/auth/login").send({
      email: "another@example.com",
      password: "password123",
    })).body.data.accessToken;

    const res = await request(app)
      .get(`/api/projects/${project.id}`)
      .set("Authorization", `Bearer ${anotherAccessToken}`);

    expect(res.statusCode).toEqual(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toEqual("FORBIDDEN");
  });
});
