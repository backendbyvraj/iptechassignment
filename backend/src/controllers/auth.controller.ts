import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { registerUser, loginUser, refreshAccessToken, logoutUser } from "../services/auth.service";
import { sendSuccess } from "../utils/errors";

const registerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);
    const user = await registerUser(name, email, password);
    sendSuccess(res, user, 201);
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const { accessToken, refreshToken, user } = await loginUser(email, password);
    sendSuccess(res, { accessToken, refreshToken, user });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const { accessToken } = await refreshAccessToken(refreshToken);
    sendSuccess(res, { accessToken });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    await logoutUser(refreshToken);
    sendSuccess(res, { message: "Logged out successfully" });
  } catch (error) {
    next(error);
  }
};
