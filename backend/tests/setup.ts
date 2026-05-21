import dotenv from "dotenv";
dotenv.config();

// Critical: Prevent Prisma from loading .env file which would override our in-memory DATABASE_URL
process.env.PRISMA_SKIP_ENV_REGISTRATION = "1";

import { PrismaClient } from "@prisma/client";
import { execSync } from "child_process";
import { v4 as uuidv4 } from "uuid";
import { redis } from "../src/config/redis";

const schemaId = "test_" + uuidv4().replace(/-/g, "_");
const baseDbUrl = process.env.TEST_DATABASE_URL || "postgresql://postgres:admin@localhost:5432/project_task_test_db";

// Clean the base URL of any existing schema param to avoid conflicts
const urlWithoutSchema = baseDbUrl.replace(/[\?&]schema=[^&]*/, "");
const connectionString = urlWithoutSchema + (urlWithoutSchema.includes("?") ? "&" : "?") + `schema=${schemaId}`;

process.env.DATABASE_URL = connectionString;

const prisma = new PrismaClient();

jest.mock("../src/config/prisma", () => ({
  prisma: new PrismaClient(),
}));

beforeAll(async () => {
  // Derive administrative connection to postgres database to ensure project_task_test_db exists
  const mainDbUrl = process.env.DATABASE_URL_DEFAULT || process.env.DATABASE_URL || "postgresql://postgres:admin@localhost:5432/project_task_db?schema=public";
  const adminDbUrl = mainDbUrl.replace(/\/[a-zA-Z0-9_\-]+(\?|$)/, "/postgres$1");

  const tempPrisma = new PrismaClient({
    datasources: {
      db: {
        url: adminDbUrl,
      },
    },
  });

  try {
    // Attempt to create the test database on the server
    await tempPrisma.$executeRawUnsafe(`CREATE DATABASE "project_task_test_db"`);
    console.log("Database project_task_test_db created successfully.");
  } catch (err: any) {
    // Silently proceed if it already exists or if there is a permission warning
  } finally {
    await tempPrisma.$disconnect();
  }

  // Push schema to the dynamically created test schema (since there are no migration files)
  execSync(`npx prisma db push --skip-generate`, {
    env: {
      ...process.env,
      DATABASE_URL: connectionString,
      PRISMA_SKIP_ENV_REGISTRATION: "1",
    },
  });

  // Safely connect Redis
  if (redis.status !== "ready" && redis.status !== "connecting") {
    await redis.connect();
  }
});

afterEach(async () => {
  // Clear Redis data after each test
  await redis.flushdb();
});

afterAll(async () => {
  try {
    // Drop the dynamic schema to clean up
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaId}" CASCADE`);
  } catch (err) {
    console.error("Failed to drop schema:", err);
  }
  await prisma.$disconnect();
  
  if (redis.status === "ready" || redis.status === "connecting") {
    await redis.disconnect();
  }
});
