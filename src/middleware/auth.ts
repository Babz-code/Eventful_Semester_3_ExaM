import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "../models/User";

export interface AuthPayload {
  id: string;
  role: Role;
}

// Tell TypeScript that req.user may exist
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
      rawBody?: Buffer;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  try {
    const token = header.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

// Usage: authorize("creator") allows only creators through
export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: "You do not have permission to do this" });
      return;
    }
    next();
  };