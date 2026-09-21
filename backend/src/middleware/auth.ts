import { NextFunction, Request, Response } from "express";
import { firebaseAdmin } from "../lib/firebase";
import { prisma } from "../lib/prisma";

export interface AuthedRequest extends Request {
  user?: { id: string; firebaseUid: string; email: string };
}

const DEV_AUTH_BYPASS = process.env.DEV_AUTH_BYPASS === "true";

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  let firebaseUid: string;
  let email: string;

  if (DEV_AUTH_BYPASS) {
    // Local-dev only: lets you exercise the API without a real Firebase
    // project. Controlled by DEV_AUTH_BYPASS env var, never enable in prod.
    firebaseUid = (req.headers["x-dev-uid"] as string) || "dev-user";
    email = (req.headers["x-dev-email"] as string) || "dev@example.com";
  } else {
    const authHeader = req.headers.authorization ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: "Missing Authorization bearer token" });
    }
    try {
      const decoded = await firebaseAdmin.auth().verifyIdToken(token);
      firebaseUid = decoded.uid;
      email = decoded.email ?? "";
    } catch (err) {
      console.error("Token verification failed:", err);
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  }

  // Downstream (DB) errors are real server errors, not auth failures —
  // let them flow to the global error handler instead of masquerading as 401s.
  try {
    const user = await prisma.user.upsert({
      where: { firebaseUid },
      update: {},
      create: { firebaseUid, email },
    });
    req.user = { id: user.id, firebaseUid: user.firebaseUid, email: user.email };
    next();
  } catch (err) {
    next(err);
  }
}
