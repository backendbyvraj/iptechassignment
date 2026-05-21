import { prisma } from "../config/prisma";
import { AppError } from "../utils/errors";
import { parsePagination, buildPaginationMeta } from "../utils/pagination";
import { invalidateProject } from "./cache.service";
import { TaskStatus, Priority } from "@prisma/client";
import { ProjectMember } from "@prisma/client";

export const getTasks = async (
  userId: string,
  projectId?: string,
  status?: TaskStatus,
  priority?: Priority,
  page?: string,
  limit?: string
) => {
  const { page: p, limit: l, skip } = parsePagination(page, limit);

  const where: any = {
    OR: [{ project: { ownerId: userId } }, { project: { members: { some: { userId } } } }],
  };

  if (projectId) {
    where.projectId = projectId;
  }
  if (status) {
    where.status = status;
  }
  if (priority) {
    where.priority = priority;
  }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip,
      take: l,
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.task.count({ where }),
  ]);

  return {
    success: true,
    data: tasks,
    pagination: buildPaginationMeta(p, l, total),
  };
};

export const createTask = async (
  userId: string,
  projectId: string,
  title: string,
  description?: string,
  priority?: Priority,
  assignedTo?: string | null,
  dueDate?: Date | null
) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });

  if (!project) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found");
  }

  const isMember = project.members.some((m: ProjectMember) => m.userId === userId);
  if (!isMember) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to create tasks in this project");
  }

  if (assignedTo) {
    const assigneeExists = project.members.some((m: ProjectMember) => m.userId === assignedTo);
    if (!assigneeExists) {
      throw new AppError(400, "INVALID_ASSIGNEE", "Assigned user is not a member of this project");
    }
  }

  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      description,
      priority: priority ?? "medium",
      assignedTo,
      dueDate,
    },
  });

  await invalidateProject(projectId);

  return task;
};

export const updateTask = async (
  taskId: string,
  userId: string,
  data: {
    title?: string;
    description?: string;
    status?: TaskStatus;
    priority?: Priority;
    assignedTo?: string | null;
    dueDate?: Date | null;
  }
) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { include: { members: true } } },
  });

  if (!task) {
    throw new AppError(404, "TASK_NOT_FOUND", "Task not found");
  }

  const project = task.project;
  const isOwner = project.ownerId === userId;
  const isMember = project.members.some((m: ProjectMember) => m.userId === userId);

  if (!isOwner && !isMember) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to this task");
  }

  // Members can update status, assignment, details. Owners can do anything.
  if (!isOwner) {
    const allowedUpdates = ["title", "description", "status", "priority", "assignedTo", "dueDate"];
    const invalidUpdates = Object.keys(data).filter((key) => !allowedUpdates.includes(key));
    if (invalidUpdates.length > 0) {
      throw new AppError(403, "FORBIDDEN", "Members can only update task status, assignment, and details");
    }
  }

  if (data.assignedTo !== undefined && data.assignedTo !== null) {
    const assigneeExists = project.members.some((m: ProjectMember) => m.userId === data.assignedTo);
    if (!assigneeExists) {
      throw new AppError(400, "INVALID_ASSIGNEE", "Assigned user is not a member of this project");
    }
  }

  const updatedTask = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...data,
      dueDate: data.dueDate === null ? null : data.dueDate, // Explicitly handle null for dueDate
      assignedTo: data.assignedTo === null ? null : data.assignedTo,
    },
  });

  await invalidateProject(task.projectId);

  return updatedTask;
};

export const deleteTask = async (taskId: string, userId: string) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { include: { members: true } } },
  });

  if (!task) {
    throw new AppError(404, "TASK_NOT_FOUND", "Task not found");
  }

  const project = task.project;
  const isOwner = project.ownerId === userId;

  if (!isOwner) {
    throw new AppError(403, "FORBIDDEN", "Only the project owner can delete tasks");
  }

  await prisma.task.delete({ where: { id: taskId } });
  await invalidateProject(task.projectId);
};
