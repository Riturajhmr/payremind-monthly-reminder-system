import { Request, Response, NextFunction } from "express";

// DEMO ONLY. In production, derive userId from a verified JWT/session.
declare global {
  namespace Express { interface Request { userId?: string } }
}
export function demoUser(req: Request, res: Response, next: NextFunction) {
  const id = req.header("x-user-id");
  if (!id) return res.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Provide x-user-id for this local demo." } });
  req.userId = id;
  next();
}
