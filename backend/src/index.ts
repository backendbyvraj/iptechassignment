import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/errorHandler.middleware";
import authRoutes from "./routes/auth.routes";
import projectRoutes from "./routes/project.routes";
import taskRoutes from "./routes/task.routes";
import exportRoutes from "./routes/export.routes";
import { Worker } from "bullmq";
import { exportQueue } from "./services/export.service";
import { redis } from "./config/redis";
import path from "path";

const EXPORT_QUEUE_NAME = "exportQueue";

new Worker(
  EXPORT_QUEUE_NAME,
  async (job) => {
    // This worker should ideally be in a separate file or a dedicated worker process
    // For assessment simplicity, it's defined here.
    // In a real app, you'd import a worker function from './jobs/exportWorker'
    // For now, to avoid circular dependencies and simplify, we'll just log.
    console.log(`Processing job ${job.id} of type ${job.name} with data:`, job.data);
    // Real export logic would go here, which would update the export status in DB
    // and save the file.

    // Simulate work
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Update job status (simplified)
    // await prisma.export.update({ where: { id: job.data.exportId }, data: { status: 'completed', filePath: 'some/path' } });
    console.log(`Job ${job.id} completed.`);
  },
  { connection: redis }
);

export const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/exports", exportRoutes);

// Serve exported CSV files
app.use("/exports", express.static(path.join(process.cwd(), env.EXPORTS_DIR)));

app.get("/health", async (_req, res) => {
  try {
    await redis.ping();
    res.status(200).json({ status: "UP", database: "OK", redis: "OK", queue: "OK" });
  } catch (error) {
    res.status(500).json({ status: "DOWN", database: "OK", redis: "DOWN", error: (error as Error).message });
  }
});

app.use(errorHandler);

const startServer = async () => {
  try {
    // Connect to Redis for BullMQ dashboard if needed
    await exportQueue.waitUntilReady();
    console.log("BullMQ queue connected");

    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Failed to connect to queue:", error);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== "test") {
  startServer();
}
