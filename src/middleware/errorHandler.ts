import { NextFunction, Request, Response } from "express";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const status = Number(err.status) || 500;
  res.status(status).json({
    success: false,
    error: {
      code: err.code || (status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR"),
      message: status === 500 ? "Something went wrong." : err.message
    }
  });
}
