import { Response, NextFunction } from "express";
import { z } from "zod";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from "../services/task.service";
import { getExportById, getUserExports } from "../services/export.service";
import { sendSuccess } from "../utils/errors";
import { AuthenticatedRequest } from "../types";
import { TaskStatus, Priority } from "@prisma/client";

const taskStatusEnum = z.nativeEnum(TaskStatus);
const priorityEnum = z.nativeEnum(Priority);

const createTaskSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: priorityEnum.default(Priority.medium),
  assignedTo: z.string().uuid("Invalid assignedTo user ID").nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  description: z.string().optional(),
  status: taskStatusEnum.optional(),
  priority: priorityEnum.optional(),
  assignedTo: z.string().uuid("Invalid assignedTo user ID").nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

const getTasksSchema = z.object({
  projectId: z.string().uuid("Invalid project ID").optional(),
  status: taskStatusEnum.optional(),
  priority: priorityEnum.optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

export const getTasksHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { projectId, status, priority, page, limit } = getTasksSchema.parse(req.query);
    const tasks = await getTasks(
      userId,
      projectId,
      status,
      priority,
      page,
      limit
    );
    sendSuccess(res, tasks);
  } catch (error) {
    next(error);
  }
};

export const createTaskHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { projectId, title, description, priority, assignedTo, dueDate } = createTaskSchema.parse(req.body);
    const task = await createTask(
      userId,
      projectId,
      title,
      description,
      priority,
      assignedTo,
      dueDate ? new Date(dueDate) : undefined
    );
    sendSuccess(res, task, 201);
  } catch (error) {
    next(error);
  }
};

export const updateTaskHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { id: taskId } = req.params;
    const updateData = updateTaskSchema.parse(req.body);

    const task = await updateTask(
      taskId,
      userId,
      {
        ...updateData,
        dueDate: updateData.dueDate === undefined
          ? undefined
          : updateData.dueDate === null
            ? null
            : new Date(updateData.dueDate),
        assignedTo: updateData.assignedTo === "" ? null : updateData.assignedTo,
      }
    );
    sendSuccess(res, task);
  } catch (error) {
    next(error);
  }
};

export const deleteTaskHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { id: taskId } = req.params;
    await deleteTask(taskId, userId);
    sendSuccess(res, { message: "Task deleted successfully" }, 200);
  } catch (error) {
    next(error);
  }
};

export const getExportStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { id: exportId } = req.params;
    const exportRecord = await getExportById(exportId, userId);

    const result = {
      id: exportRecord.id,
      projectId: exportRecord.projectId,
      status: exportRecord.status,
      filePath: exportRecord.filePath ? `/exports/${exportRecord.id}.csv` : null,
      createdAt: exportRecord.createdAt,
      completedAt: exportRecord.completedAt,
    }
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const getExportsHistory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const exportsHistory = await getUserExports(userId);
    const formattedExports = exportsHistory.map((exp) => ({
      id: exp.id,
      projectId: exp.projectId,
      status: exp.status,
      filePath: exp.filePath ? `/exports/${exp.id}.csv` : null,
      createdAt: exp.createdAt,
      completedAt: exp.completedAt,
    }));
    sendSuccess(res, formattedExports);
  } catch (error) {
    next(error);
  }
};
