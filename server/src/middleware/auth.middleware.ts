import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { HydratedDocument } from "mongoose";
import { User, type UserDocument } from "../models/User.js";
import { verifyToken } from "../utils/jwt.js";
import type { Role } from "../utils/roles.js";

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<UserDocument>;
    }
  }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  if (!token) {
    res.status(401).json({ message: "Missing authorization token" });
    return;
  }

  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(token);
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
    return;
  }

  const user = await User.findById(payload.userId).select("+sessionVersion");
  if (!user) {
    res.status(401).json({ message: "User no longer exists" });
    return;
  }
  // Signed before the last password change: that session was closed
  if ((payload.version ?? 0) !== (user.sessionVersion ?? 0)) {
    res.status(401).json({ message: "Session revoked" });
    return;
  }
  req.user = user;
  next();
};

/** After requireAuth: lets the request through only for one of the `allowed` roles. */
export const requireRole =
  (allowed: readonly Role[]): RequestHandler =>
  (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.role as Role)) {
      res.status(403).json({ message: `Only for: ${allowed.join(", ")}` });
      return;
    }
    next();
  };
