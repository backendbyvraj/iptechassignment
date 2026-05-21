import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/prisma';
import { redis } from '../config/redis';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

const REFRESH_TOKEN_PREFIX = 'refresh_token:';

export const registerUser = async (name: string, email: string, password: string) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_TAKEN', 'A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  return user;
};

export const loginUser = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const accessToken = jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any },
  );

  const refreshToken = uuidv4();
  await redis.setex(
    `${REFRESH_TOKEN_PREFIX}${refreshToken}`,
    env.REFRESH_TOKEN_TTL_SECONDS,
    user.id,
  );

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email },
  };
};

export const refreshAccessToken = async (refreshToken: string) => {
  const userId = await redis.get(`${REFRESH_TOKEN_PREFIX}${refreshToken}`);
  if (!userId) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    throw new AppError(401, 'USER_NOT_FOUND', 'User not found');
  }

  const accessToken = jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as any },
  );

  return { accessToken };
};

export const logoutUser = async (refreshToken: string) => {
  await redis.del(`${REFRESH_TOKEN_PREFIX}${refreshToken}`);
};
