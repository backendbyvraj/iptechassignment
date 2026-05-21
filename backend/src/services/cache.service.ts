import { redis } from '../config/redis';

const PROJECT_LIST_TTL = 5 * 60; // 5 minutes
const PROJECT_DETAIL_TTL = 2 * 60; // 2 minutes

export const cacheKeys = {
  userProjects: (userId: string) => `projects:user:${userId}`,
  project: (projectId: string) => `project:${projectId}`,
};

export const getCache = async <T>(key: string): Promise<T | null> => {
  const data = await redis.get(key);
  if (!data) return null;
  return JSON.parse(data) as T;
};

export const setCache = async (key: string, value: unknown, ttl: number): Promise<void> => {
  await redis.setex(key, ttl, JSON.stringify(value));
};

export const deleteCache = async (...keys: string[]): Promise<void> => {
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};

export const cacheUserProjects = async (userId: string, data: unknown): Promise<void> => {
  await setCache(cacheKeys.userProjects(userId), data, PROJECT_LIST_TTL);
};

export const cacheProject = async (projectId: string, data: unknown): Promise<void> => {
  await setCache(cacheKeys.project(projectId), data, PROJECT_DETAIL_TTL);
};

export const invalidateUserProjects = async (userId: string): Promise<void> => {
  await deleteCache(cacheKeys.userProjects(userId));
};

export const invalidateProject = async (projectId: string): Promise<void> => {
  await deleteCache(cacheKeys.project(projectId));
};

export const invalidateProjectAndUserProjects = async (
  projectId: string,
  userIds: string[],
): Promise<void> => {
  const keys = [
    cacheKeys.project(projectId),
    ...userIds.map((id) => cacheKeys.userProjects(id)),
  ];
  await deleteCache(...keys);
};
