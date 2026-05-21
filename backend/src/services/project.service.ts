import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import {
  cacheKeys,
  getCache,
  cacheUserProjects,
  cacheProject,
  invalidateUserProjects,
  invalidateProjectAndUserProjects,
} from './cache.service';
import { parsePagination, buildPaginationMeta } from '../utils/pagination';

export const getUserProjects = async (
  userId: string,
  page?: string,
  limit?: string,
) => {
  const cacheKey = cacheKeys.userProjects(userId);
  const cached = await getCache<unknown>(cacheKey);
  if (cached) return cached;

  const { page: p, limit: l, skip } = parsePagination(page, limit);

  const where = {
    OR: [
      { ownerId: userId },
      { members: { some: { userId } } },
    ],
  };

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      skip,
      take: l,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { members: true, tasks: true } },
        members: {
          where: { userId },
          select: { role: true },
        },
      },
    }),
    prisma.project.count({ where }),
  ]);

  const result = {
    success: true,
    data: projects.map((p: any) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      ownerId: p.ownerId,
      createdAt: p.createdAt,
      memberCount: p._count.members,
      taskCount: p._count.tasks,
      role: p.members[0]?.role ?? 'owner',
    })),
    pagination: buildPaginationMeta(p, l, total),
  };

  await cacheUserProjects(userId, result);
  return result;
};

export const createProject = async (
  userId: string,
  name: string,
  description?: string,
) => {
  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: userId,
      members: {
        create: { userId, role: 'owner' },
      },
    },
    include: {
      _count: { select: { members: true, tasks: true } },
    },
  });

  await invalidateUserProjects(userId);

  return project;
};

export const getProjectById = async (projectId: string, userId: string) => {
  const cacheKey = cacheKeys.project(projectId);
  const cached = await getCache<unknown>(cacheKey);
  if (cached) return cached;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
      },
      tasks: {
        include: {
          assignee: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const isMember = project.members.some((m: { userId: string; }) => m.userId === userId);
  if (!isMember) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this project');
  }

  await cacheProject(projectId, project);
  return project;
};

export const addProjectMember = async (
  projectId: string,
  requesterId: string,
  memberEmail: string,
) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const requesterMember = project.members.find((m: { userId: string; }) => m.userId === requesterId);
  if (!requesterMember) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this project');
  }
  if (requesterMember.role !== 'owner') {
    throw new AppError(403, 'FORBIDDEN', 'Only the project owner can add members');
  }

  const userToAdd = await prisma.user.findUnique({ where: { email: memberEmail } });
  if (!userToAdd) {
    throw new AppError(404, 'USER_NOT_FOUND', 'No user found with that email');
  }

  const alreadyMember = project.members.some((m: { userId: string; }) => m.userId === userToAdd.id);
  if (alreadyMember) {
    throw new AppError(409, 'ALREADY_MEMBER', 'User is already a member of this project');
  }

  const member = await prisma.projectMember.create({
    data: { projectId, userId: userToAdd.id, role: 'member' },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const allMemberIds = project.members.map((m: { userId: string; }) => m.userId);
  await invalidateProjectAndUserProjects(projectId, [...allMemberIds, userToAdd.id]);

  return member;
};

export const removeProjectMember = async (
  projectId: string,
  requesterId: string,
  memberUserId: string,
) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const requesterMember = project.members.find((m: { userId: string; }) => m.userId === requesterId);
  if (!requesterMember) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this project');
  }
  if (requesterMember.role !== 'owner') {
    throw new AppError(403, 'FORBIDDEN', 'Only the project owner can remove members');
  }

  if (memberUserId === requesterId) {
    throw new AppError(400, 'CANNOT_REMOVE_OWNER', 'The project owner cannot be removed');
  }

  const memberToRemove = project.members.find((m: { userId: string; }) => m.userId === memberUserId);
  if (!memberToRemove) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'User is not a member of this project');
  }

  await prisma.projectMember.delete({ where: { id: memberToRemove.id } });

  const allMemberIds = project.members.map((m: { userId: string; }) => m.userId);
  await invalidateProjectAndUserProjects(projectId, allMemberIds);
};
