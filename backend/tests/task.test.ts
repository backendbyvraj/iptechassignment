import request from "supertest";
import { app } from "../src/index";
import { prisma } from "../src/config/prisma";
import { redis } from "../src/config/redis";
import { User, Project, TaskStatus, Priority, ProjectMemberRole } from "@prisma/client";

describe("Task Endpoints", () => {
  let ownerUser: User;
  let memberUser: User;
  let nonMemberUser: User;
  let ownerAccessToken: string;
  let memberAccessToken: string;
  let nonMemberAccessToken: string;
  let project: Project;

  beforeAll(async () => {
    await prisma.user.deleteMany({});
    await prisma.project.deleteMany({});
    await prisma.projectMember.deleteMany({});
    await prisma.task.deleteMany({});
    await redis.flushdb();

    // Register and login owner
    const ownerReg = await request(app).post("/api/auth/register").send({
      name: "Owner User",
      email: "owner@test.com",
      password: "password123",
    });
    ownerUser = ownerReg.body.data;
    const ownerLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: ownerUser.email, password: "password123" });
    ownerAccessToken = ownerLogin.body.data.accessToken;

    // Register and login member
    const memberReg = await request(app).post("/api/auth/register").send({
      name: "Member User",
      email: "member@test.com",
      password: "password123",
    });
    memberUser = memberReg.body.data;
    const memberLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: memberUser.email, password: "password123" });
    memberAccessToken = memberLogin.body.data.accessToken;

    // Register and login non-member
    const nonMemberReg = await request(app).post("/api/auth/register").send({
      name: "Non Member User",
      email: "nonmember@test.com",
      password: "password123",
    });
    nonMemberUser = nonMemberReg.body.data;
    const nonMemberLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: nonMemberUser.email, password: "password123" });
    nonMemberAccessToken = nonMemberLogin.body.data.accessToken;

    // Create a project by owner
    const projectRes = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({ name: "Test Project", description: "A project for tasks" });
    project = projectRes.body.data;

    // Add member to the project
    await request(app)
      .post(`/api/projects/${project.id}/members`)
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({ email: memberUser.email });
  });

  afterEach(async () => {
    await prisma.task.deleteMany({});
    await redis.flushdb();
  });

  it("7. PATCH /api/tasks/:id - member can update task status", async () => {
    // Create a task by owner
    const taskRes = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({ projectId: project.id, title: "Task to update", assignedTo: memberUser.id });
    const task = taskRes.body.data;

    // Member updates task status
    const res = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set("Authorization", `Bearer ${memberAccessToken}`)
      .send({ status: TaskStatus.in_progress });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toEqual(TaskStatus.in_progress);

    const updatedTaskInDb = await prisma.task.findUnique({ where: { id: task.id } });
    expect(updatedTaskInDb?.status).toEqual(TaskStatus.in_progress);
  });

  it("8. DELETE /api/tasks/:id - member gets 403, owner gets 200", async () => {
    // Create a task by owner
    const taskRes = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({ projectId: project.id, title: "Task to delete", assignedTo: memberUser.id });
    const task = taskRes.body.data;

    // Member tries to delete task
    const memberDeleteRes = await request(app)
      .delete(`/api/tasks/${task.id}`)
      .set("Authorization", `Bearer ${memberAccessToken}`);

    expect(memberDeleteRes.statusCode).toEqual(403);
    expect(memberDeleteRes.body.success).toBe(false);
    expect(memberDeleteRes.body.error.code).toEqual("FORBIDDEN");

    // Owner deletes task
    const ownerDeleteRes = await request(app)
      .delete(`/api/tasks/${task.id}`)
      .set("Authorization", `Bearer ${ownerAccessToken}`);

    expect(ownerDeleteRes.statusCode).toEqual(200);
    expect(ownerDeleteRes.body.success).toBe(true);

    const deletedTaskInDb = await prisma.task.findUnique({ where: { id: task.id } });
    expect(deletedTaskInDb).toBeNull();
  });
});
