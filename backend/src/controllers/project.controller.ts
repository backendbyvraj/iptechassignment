import { Response, NextFunction } from "express";
import { z } from "zod";
import {
  getUserProjects,
  createProject,
  getProjectById,
  addProjectMember,
  removeProjectMember,
} from "../services/project.service";
import { createExportJob } from "../services/export.service";
import { sendSuccess } from "../utils/errors";
import { AuthenticatedRequest } from "../types";

const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  description: z.string().optional(),
});

const addMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const getProjects = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { page, limit } = req.query;
    const projects = await getUserProjects(userId, page as string, limit as string);
    sendSuccess(res, projects);
  } catch (error) {
    next(error);
  }
};

export const createProjectHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { name, description } = createProjectSchema.parse(req.body);
    const project = await createProject(userId, name, description);
    sendSuccess(res, project, 201);
  } catch (error) {
    next(error);
  }
};

export const getProject = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const project = await getProjectById(id, userId);
    sendSuccess(res, project);
  } catch (error) {
    next(error);
  }
};

export const addMember = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const requesterId = req.user!.id;
    const { id: projectId } = req.params;
    const { email } = addMemberSchema.parse(req.body);
    const member = await addProjectMember(projectId, requesterId, email);
    sendSuccess(res, member, 201);
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const requesterId = req.user!.id;
    const { id: projectId, userId: memberUserId } = req.params;
    await removeProjectMember(projectId, requesterId, memberUserId);
    sendSuccess(res, { message: "Member removed successfully" });
  } catch (error) {
    next(error);
  }
};

export const exportProject = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user!.id;
    const { id: projectId } = req.params;
    const exportRecord = await createExportJob(projectId, userId);
    sendSuccess(res, { exportId: exportRecord.id }, 202);
  } catch (error) {
    next(error);
  }
};
