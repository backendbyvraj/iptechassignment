import { prisma } from "../config/prisma";
import { redis } from "../config/redis";
import { AppError } from "../utils/errors";
import { env } from "../config/env";
import { Project, Task, User, ProjectMember, ExportStatus, TaskStatus, Priority } from "@prisma/client";
import { Queue, Worker } from "bullmq";
import { stringify } from "csv-stringify";
import path from "path";
import fs from "fs/promises";

const EXPORT_QUEUE_NAME = "exportQueue";

export const exportQueue = new Queue(EXPORT_QUEUE_NAME, { connection: redis });

interface ExportJobData {
  exportId: string;
  projectId: string;
  userId: string;
}

export const createExportJob = async (projectId: string, userId: string) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });

  if (!project) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found");
  }

  const isMember = project.members.some((m: { userId: string; }) => m.userId === userId);
  if (!isMember) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to this project");
  }

  const exportRecord = await prisma.export.create({
    data: {
      projectId,
      userId,
      status: "pending",
    },
  });

  await exportQueue.add(
    "exportProject",
    { exportId: exportRecord.id, projectId, userId },
    { jobId: exportRecord.id, attempts: 3, backoff: { type: "exponential", delay: 1000 } }
  );

  return exportRecord;
};

export const getExportById = async (exportId: string, userId: string) => {
  const exportRecord = await prisma.export.findUnique({
    where: { id: exportId },
  });

  if (!exportRecord) {
    throw new AppError(404, "EXPORT_NOT_FOUND", "Export not found");
  }

  if (exportRecord.userId !== userId) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to this export record");
  }

  return exportRecord;
};

export const getUserExports = async (userId: string) => {
  const exports = await prisma.export.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return exports;
};

// Worker
new Worker<
  ExportJobData,
  void,
  "exportProject"
>(
  EXPORT_QUEUE_NAME,
  async (job) => {
    const { exportId, projectId, userId } = job.data;

    await prisma.export.update({ where: { id: exportId }, data: { status: "processing" } });

    try {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          owner: { select: { name: true } },
          tasks: { include: { assignee: { select: { name: true } } } },
          members: { include: { user: { select: { name: true } } } },
        },
      });

      if (!project) {
        throw new Error("Project not found for export");
      }

      const tasks = project.tasks;
      const taskStatuses = tasks.reduce((acc: Record<string, number>, task: any) => {
        acc[task.status] = (acc[task.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const taskPriorities = tasks.reduce((acc: Record<string, number>, task: any) => {
        acc[task.priority] = (acc[task.priority] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const csvRows: string[][] = [];

      // Project Details
      csvRows.push(["Project Details"]);
      csvRows.push(["Name", project.name]);
      csvRows.push(["Description", project.description ?? "N/A"]);
      csvRows.push(["Owner", project.owner.name]);
      csvRows.push(["Created At", project.createdAt.toISOString()]);
      csvRows.push(["", ""]);

      // Task Summary
      csvRows.push(["Task Summary"]);
      csvRows.push(["Total Tasks", tasks.length.toString()]);
      Object.entries(taskStatuses).forEach(([status, count]) => {
        csvRows.push([`Tasks ${status}`, count.toString()]);
      });
      Object.entries(taskPriorities).forEach(([priority, count]) => {
        csvRows.push([`Tasks ${priority}`, count.toString()]);
      });
      csvRows.push(["", ""]);

      // Task Details
      csvRows.push(["Task Details"]);
      csvRows.push(["Title", "Status", "Priority", "Assignee", "Due Date", "Created At"]);
      tasks.forEach((task: any) => {
        csvRows.push([
          task.title,
          task.status,
          task.priority,
          task.assignee?.name ?? "Unassigned",
          task.dueDate?.toISOString() ?? "N/A",
          task.createdAt.toISOString(),
        ]);
      });

      const csvString = await new Promise<string>((resolve, reject) => {
        stringify(csvRows, (err, result) => {
          if (err) return reject(err);
          resolve(result);
        });
      });

      const exportDirPath = path.join(process.cwd(), env.EXPORTS_DIR);
      await fs.mkdir(exportDirPath, { recursive: true });

      const filePath = path.join(exportDirPath, `${exportId}.csv`);
      await fs.writeFile(filePath, csvString);

      await prisma.export.update({
        where: { id: exportId },
        data: { status: "completed", filePath, completedAt: new Date() },
      });
    } catch (error) {
      console.error(`Export job ${exportId} failed:`, error);
      await prisma.export.update({ where: { id: exportId }, data: { status: "failed" } });
    }
  },
  { connection: redis }
);
