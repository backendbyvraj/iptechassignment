import { Response } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const sendError = (
  res: Response,
  statusCode: number,
  code: string,
  message: string,
): void => {
  res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
};

export const sendSuccess = <T>(res: Response, data: T, statusCode = 200): void => {
  res.status(statusCode).json({ success: true, data });
};
