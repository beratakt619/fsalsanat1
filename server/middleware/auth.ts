import { Request, Response, NextFunction } from "express";
import { auth, firestore } from "../firebase-admin";

export interface AuthRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await auth.verifyIdToken(token);
    req.userId = decodedToken.uid;
    req.userEmail = decodedToken.email;

    // Check if user's email is verified
    const userDoc = await firestore.collection("users").doc(decodedToken.uid).get();
    if (!userDoc.exists) {
      return res.status(401).json({ message: "User not found", code: "USER_NOT_FOUND" });
    }

    const userData = userDoc.data();
    if (!userData?.emailVerified) {
      return res.status(403).json({ 
        message: "E-posta adresiniz doğrulanmamış. Lütfen e-postanıza gönderilen doğrulama kodunu kullanarak hesabınızı doğrulayın.",
        code: "EMAIL_NOT_VERIFIED" 
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

export async function adminMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const userDoc = await firestore.collection("users").doc(req.userId).get();
    const userData = userDoc.data();

    if (!userData || userData.role !== "admin") {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Error verifying admin status" });
  }
}

export async function artistMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const userDoc = await firestore.collection("users").doc(req.userId).get();
    const userData = userDoc.data();

    if (!userData || (userData.role !== "artist" && userData.role !== "admin")) {
      return res.status(403).json({ message: "Forbidden: Artist access required" });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Error verifying artist status" });
  }
}
