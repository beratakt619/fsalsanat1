import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { auth, firestore, firebaseAdmin } from "./firebase-admin";
import { authMiddleware, adminMiddleware, artistMiddleware, type AuthRequest } from "./middleware/auth";
import { generateVerificationCode, getVerificationCodeExpiry, sendVerificationEmail } from "./utils/email";
import {
  insertUserSchema,
  verifyEmailSchema,
  insertArtworkSchema,
  insertSupportTicketSchema,
  insertSupportMessageSchema,
  updateUserRoleSchema,
  insertOrderSchema,
  type User,
  type Artwork,
  type SupportTicket,
  type SupportMessage,
  type Order,
} from "@shared/schema";

// Simple in-memory cache
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 30000; // 30 seconds

function getCache(key: string) {
  const item = cache.get(key);
  if (item && Date.now() - item.timestamp < CACHE_TTL) {
    return item.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: any) {
  cache.set(key, { data, timestamp: Date.now() });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Enable JSON parsing
  app.use(express.json());
  
  // Create uploads directory
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  // Serve uploads as static
  app.use('/uploads', express.static(uploadsDir));
  
  // Set up multer for disk storage
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    }
  });
  
  const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
      const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type'));
      }
    }
  });

  // ========== AUTH ROUTES ==========

  // Register new user
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password } = insertUserSchema.parse(req.body);

      // Check if user already exists in Firestore
      const existingUsersSnapshot = await firestore
        .collection("users")
        .where("email", "==", email)
        .limit(1)
        .get();

      let userRecord;
      let userData: User;
      let isNewUser = true;

      if (!existingUsersSnapshot.empty) {
        // User exists in Firestore - check if email is verified
        const existingUserDoc = existingUsersSnapshot.docs[0];
        const existingUserData = existingUserDoc.data() as User;

        if (existingUserData.emailVerified) {
          return res.status(400).json({ 
            message: "Bu e-posta adresine kayıtlı ve doğrulanmış bir hesap zaten var. Lütfen giriş yapın.",
            code: "EMAIL_ALREADY_VERIFIED" 
          });
        }

        // User exists but email not verified - resend verification code
        userRecord = { uid: existingUserData.id };
        isNewUser = false;
      } else {
        // Create new Firebase Auth user
        try {
          userRecord = await auth.createUser({
            email,
            password,
            emailVerified: false,
          });
        } catch (authError: any) {
          if (authError.code === "auth/email-already-exists") {
            // Email exists in Firebase Auth but not in Firestore
            // Try to find the user by email in Firebase Auth
            try {
              const firebaseUser = await auth.getUserByEmail(email);
              // User exists in Firebase but not in Firestore - this shouldn't happen but handle it
              userRecord = { uid: firebaseUser.uid };
              isNewUser = false;
            } catch (getUserError) {
              return res.status(400).json({ 
                message: "Bu e-posta adresi kullanımda. Lütfen başka bir e-posta girin veya giriş yapın.",
                code: "EMAIL_IN_USE" 
              });
            }
          } else {
            throw authError;
          }
        }
      }

      // Generate verification code
      const verificationCode = generateVerificationCode();
      const verificationCodeExpiry = getVerificationCodeExpiry();

      // Create or update Firestore user document
      const updateData: any = {
        id: userRecord.uid,
        email,
        role: "user",
        emailVerified: false,
        verificationCode,
        verificationCodeExpiry,
      };

      // Only add createdAt for new users
      if (isNewUser) {
        updateData.createdAt = Date.now();
      }

      userData = updateData;
      await firestore.collection("users").doc(userRecord.uid).set(userData, { merge: true });

      // Send verification email
      await sendVerificationEmail(email, verificationCode);

      res.json({ 
        message: "Kayıt başarılı. Lütfen e-postanıza gönderilen doğrulama kodunu girin.",
        code: "VERIFICATION_SENT" 
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ message: error.message || "Kayıt başarısız oldu" });
    }
  });

  // Verify email
  app.post("/api/auth/verify-email", async (req, res) => {
    try {
      const { email, code } = verifyEmailSchema.parse(req.body);

      // Find user by email
      const usersSnapshot = await firestore
        .collection("users")
        .where("email", "==", email)
        .limit(1)
        .get();

      if (usersSnapshot.empty) {
        return res.status(404).json({ message: "User not found" });
      }

      const userDoc = usersSnapshot.docs[0];
      const userData = userDoc.data() as User;

      // Check if already verified
      if (userData.emailVerified) {
        return res.status(400).json({ message: "Email already verified" });
      }

      // Check code
      if (userData.verificationCode !== code) {
        return res.status(400).json({ message: "Invalid verification code" });
      }

      // Check expiry - MUST be checked
      if (!userData.verificationCodeExpiry || userData.verificationCodeExpiry < Date.now()) {
        return res.status(400).json({ message: "Verification code expired" });
      }

      // Update Firestore
      await firestore.collection("users").doc(userDoc.id).update({
        emailVerified: true,
        verificationCode: null,
        verificationCodeExpiry: null,
      });

      // Update Firebase Auth emailVerified
      try {
        await auth.updateUser(userDoc.id, {
          emailVerified: true,
        });
      } catch (authError) {
        console.error("Error updating Firebase Auth:", authError);
        // Continue anyway - Firestore is source of truth
      }

      res.json({ message: "Email verified successfully" });
    } catch (error: any) {
      console.error("Verification error:", error);
      res.status(400).json({ message: error.message || "Verification failed" });
    }
  });

  // Get current user
  app.get("/api/auth/me", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const userDoc = await firestore.collection("users").doc(req.userId!).get();
      
      if (!userDoc.exists) {
        return res.status(404).json({ message: "User not found" });
      }

      const userData = userDoc.data() as User;
      
      // Don't send sensitive data
      const { verificationCode, verificationCodeExpiry, ...safeUserData } = userData;
      
      res.json(safeUserData);
    } catch (error: any) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Error fetching user data" });
    }
  });

  // ========== ARTWORK ROUTES ==========

  // Get all artworks
  app.get("/api/artworks", async (req, res) => {
    try {
      const artworksSnapshot = await firestore.collection("artworks").get();
      const artworks: Artwork[] = artworksSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Artwork));

      res.json(artworks);
    } catch (error: any) {
      console.error("Get artworks error:", error);
      res.status(500).json({ message: "Error fetching artworks" });
    }
  });

  // Get stats (total artworks and artists)
  app.get("/api/stats", async (req, res) => {
    try {
      const artworksSnapshot = await firestore.collection("artworks").get();
      const totalArtworks = artworksSnapshot.size;
      
      const usersSnapshot = await firestore
        .collection("users")
        .where("role", "==", "artist")
        .get();
      const totalArtists = usersSnapshot.size;
      
      res.json({ totalArtworks, totalArtists });
    } catch (error: any) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Error fetching stats" });
    }
  });

  // Upload artwork image
  app.post("/api/artworks/upload", authMiddleware, artistMiddleware, upload.single('file'), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ imageUrl });
    } catch (error: any) {
      console.error("Upload error:", error);
      res.status(400).json({ message: error.message || "Error uploading file" });
    }
  });

  // Get artist's own artworks
  app.get("/api/artworks/my", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const artworksSnapshot = await firestore
        .collection("artworks")
        .where("artistId", "==", req.userId)
        .get();

      const artworks: Artwork[] = artworksSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Artwork));

      res.json(artworks);
    } catch (error: any) {
      console.error("Get my artworks error:", error);
      res.status(500).json({ message: "Error fetching artworks" });
    }
  });

  // Create artwork
  app.post("/api/artworks", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const artworkData = insertArtworkSchema.parse(req.body);

      // Get artist name from user
      const userDoc = await firestore.collection("users").doc(req.userId!).get();
      const userData = userDoc.data() as User;

      const artwork: Omit<Artwork, "id"> = {
        ...artworkData,
        artistId: req.userId!,
        artistName: userData.email.split('@')[0], // Use email username as artist name
        createdAt: Date.now(),
      };

      const docRef = await firestore.collection("artworks").add(artwork);

      res.json({ id: docRef.id, ...artwork });
    } catch (error: any) {
      console.error("Create artwork error:", error);
      res.status(400).json({ message: error.message || "Error creating artwork" });
    }
  });

  // Delete artwork
  app.delete("/api/artworks/:id", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const artworkDoc = await firestore.collection("artworks").doc(req.params.id).get();

      if (!artworkDoc.exists) {
        return res.status(404).json({ message: "Artwork not found" });
      }

      const artworkData = artworkDoc.data() as Artwork;

      // Check if user owns the artwork or is admin
      const userDoc = await firestore.collection("users").doc(req.userId!).get();
      const userData = userDoc.data() as User;

      if (artworkData.artistId !== req.userId && userData.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      await firestore.collection("artworks").doc(req.params.id).delete();

      res.json({ message: "Artwork deleted" });
    } catch (error: any) {
      console.error("Delete artwork error:", error);
      res.status(500).json({ message: "Error deleting artwork" });
    }
  });

  // ========== SUPPORT TICKET ROUTES ==========

  // Helper function to cleanup expired tickets
  async function cleanupExpiredTickets() {
    const now = Date.now();
    const expiredTicketsSnapshot = await firestore
      .collection("support_tickets")
      .where("expiresAt", "<", now)
      .get();

    if (!expiredTicketsSnapshot.empty) {
      const batch = firestore.batch();
      expiredTicketsSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      console.log(`Cleaned up ${expiredTicketsSnapshot.size} expired tickets`);
    }
  }

  // Get user's support tickets
  app.get("/api/support/tickets", authMiddleware, async (req: AuthRequest, res) => {
    try {
      // Clean up expired tickets before fetching
      await cleanupExpiredTickets();

      const ticketsSnapshot = await firestore
        .collection("support_tickets")
        .where("userId", "==", req.userId)
        .get();

      const tickets: SupportTicket[] = ticketsSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as SupportTicket))
        .sort((a, b) => b.createdAt - a.createdAt);

      res.json(tickets);
    } catch (error: any) {
      console.error("Get tickets error:", error);
      res.status(500).json({ message: "Error fetching tickets" });
    }
  });

  // Create support ticket
  app.post("/api/support/tickets", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { subject, message } = insertSupportTicketSchema.parse(req.body);

      // Check if user already has an open ticket
      const openTicketsSnapshot = await firestore
        .collection("support_tickets")
        .where("userId", "==", req.userId)
        .where("status", "in", ["open", "replied"])
        .limit(1)
        .get();

      if (!openTicketsSnapshot.empty) {
        return res.status(400).json({ message: "You already have an open support ticket" });
      }

      const userEmail = req.userEmail!;
      const now = Date.now();
      const expiresAt = now + 7 * 24 * 60 * 60 * 1000; // 1 week

      const initialMessage: SupportMessage = {
        id: crypto.randomUUID(),
        senderId: req.userId!,
        senderEmail: userEmail,
        message,
        isAdmin: false,
        createdAt: now,
      };

      const ticket: Omit<SupportTicket, "id"> = {
        userId: req.userId!,
        userEmail,
        subject,
        status: "open",
        messages: [initialMessage],
        createdAt: now,
        expiresAt,
      };

      const docRef = await firestore.collection("support_tickets").add(ticket);

      res.json({ id: docRef.id, ...ticket });
    } catch (error: any) {
      console.error("Create ticket error:", error);
      res.status(400).json({ message: error.message || "Error creating ticket" });
    }
  });

  // Send message to ticket
  app.post("/api/support/messages", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { ticketId, message } = insertSupportMessageSchema.parse(req.body);

      const ticketDoc = await firestore.collection("support_tickets").doc(ticketId).get();

      if (!ticketDoc.exists) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      const ticketData = ticketDoc.data() as SupportTicket;

      // Check if user owns the ticket
      if (ticketData.userId !== req.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const newMessage: SupportMessage = {
        id: crypto.randomUUID(),
        senderId: req.userId!,
        senderEmail: req.userEmail!,
        message,
        isAdmin: false,
        createdAt: Date.now(),
      };

      await firestore.collection("support_tickets").doc(ticketId).update({
        messages: [...ticketData.messages, newMessage],
        status: "open",
      });

      res.json({ message: "Message sent" });
    } catch (error: any) {
      console.error("Send message error:", error);
      res.status(400).json({ message: error.message || "Error sending message" });
    }
  });

  // ========== ADMIN ROUTES ==========

  // Get all users
  app.get("/api/admin/users", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const usersSnapshot = await firestore.collection("users").get();
      const users: User[] = usersSnapshot.docs.map((doc) => {
        const { verificationCode, verificationCodeExpiry, ...safeData } = doc.data() as User;
        return safeData as User;
      });

      res.json(users);
    } catch (error: any) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  });

  // Update user role
  app.post("/api/admin/users/role", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { userId, role } = updateUserRoleSchema.parse(req.body);

      // Prevent admin from changing their own role
      if (userId === req.userId) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }

      // Verify user exists
      const userDoc = await firestore.collection("users").doc(userId).get();
      if (!userDoc.exists) {
        return res.status(404).json({ message: "User not found" });
      }

      await firestore.collection("users").doc(userId).update({ role });

      res.json({ message: "Role updated" });
    } catch (error: any) {
      console.error("Update role error:", error);
      res.status(400).json({ message: error.message || "Error updating role" });
    }
  });

  // Delete user (admin)
  app.delete("/api/admin/users/:userId", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { userId } = req.params;

      // Prevent admin from deleting themselves
      if (userId === req.userId) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }

      // Verify user exists
      const userDoc = await firestore.collection("users").doc(userId).get();
      if (!userDoc.exists) {
        return res.status(404).json({ message: "User not found" });
      }

      // Delete user's artworks
      const artworksSnapshot = await firestore
        .collection("artworks")
        .where("artistId", "==", userId)
        .get();
      
      const artworkDeletionPromises = artworksSnapshot.docs.map((doc) =>
        firestore.collection("artworks").doc(doc.id).delete()
      );
      await Promise.all(artworkDeletionPromises);

      // Delete user's support tickets
      const ticketsSnapshot = await firestore
        .collection("support_tickets")
        .where("userId", "==", userId)
        .get();
      
      const ticketDeletionPromises = ticketsSnapshot.docs.map((doc) =>
        firestore.collection("support_tickets").doc(doc.id).delete()
      );
      await Promise.all(ticketDeletionPromises);

      // Delete from Firestore
      await firestore.collection("users").doc(userId).delete();

      // Delete from Firebase Auth
      try {
        await auth.deleteUser(userId);
      } catch (authError) {
        console.error("Error deleting from Firebase Auth:", authError);
        // Continue anyway - user is deleted from Firestore which is source of truth
      }

      res.json({ message: "User deleted successfully" });
    } catch (error: any) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: error.message || "Error deleting user" });
    }
  });

  // Get all support tickets (admin)
  app.get("/api/admin/support/tickets", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      // Clean up expired tickets before fetching
      await cleanupExpiredTickets();

      const ticketsSnapshot = await firestore
        .collection("support_tickets")
        .get();

      const tickets: SupportTicket[] = ticketsSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as SupportTicket))
        .sort((a, b) => b.createdAt - a.createdAt);

      res.json(tickets);
    } catch (error: any) {
      console.error("Get all tickets error:", error);
      res.status(500).json({ message: "Error fetching tickets" });
    }
  });

  // Reply to support ticket (admin)
  app.post("/api/admin/support/reply", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { ticketId, message } = insertSupportMessageSchema.parse(req.body);

      const ticketDoc = await firestore.collection("support_tickets").doc(ticketId).get();

      if (!ticketDoc.exists) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      const ticketData = ticketDoc.data() as SupportTicket;

      const newMessage: SupportMessage = {
        id: crypto.randomUUID(),
        senderId: req.userId!,
        senderEmail: req.userEmail!,
        message,
        isAdmin: true,
        createdAt: Date.now(),
      };

      await firestore.collection("support_tickets").doc(ticketId).update({
        messages: [...ticketData.messages, newMessage],
        status: "replied",
      });

      res.json({ message: "Reply sent" });
    } catch (error: any) {
      console.error("Reply ticket error:", error);
      res.status(400).json({ message: error.message || "Error sending reply" });
    }
  });

  // Close support ticket (admin)
  app.post("/api/admin/support/close", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { ticketId } = req.body;
      if (!ticketId) return res.status(400).json({ message: "Ticket ID required" });

      const ticketDoc = await firestore.collection("support_tickets").doc(ticketId).get();

      if (!ticketDoc.exists) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      await firestore.collection("support_tickets").doc(ticketId).update({
        status: "closed",
      });

      res.json({ message: "Ticket closed" });
    } catch (error: any) {
      console.error("Close ticket error:", error);
      res.status(400).json({ message: error.message || "Error closing ticket" });
    }
  });

  // Delete support ticket (admin)
  app.delete("/api/admin/support/:ticketId", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { ticketId } = req.params;
      if (!ticketId) return res.status(400).json({ message: "Ticket ID required" });

      const ticketDoc = await firestore.collection("support_tickets").doc(ticketId).get();

      if (!ticketDoc.exists) {
        return res.status(404).json({ message: "Ticket not found" });
      }

      await firestore.collection("support_tickets").doc(ticketId).delete();

      res.json({ message: "Ticket deleted" });
    } catch (error: any) {
      console.error("Delete ticket error:", error);
      res.status(400).json({ message: error.message || "Error deleting ticket" });
    }
  });

  // ========== ORDER ROUTES ==========
  
  // Create order (buy artwork with message)
  app.post("/api/orders", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { artworkId, message } = insertOrderSchema.parse(req.body);

      // Get artwork and buyer details in parallel
      const [artworkDoc, buyerDoc] = await Promise.all([
        firestore.collection("artworks").doc(artworkId).get(),
        firestore.collection("users").doc(req.userId!).get(),
      ]);

      if (!artworkDoc.exists) {
        return res.status(404).json({ message: "Artwork not found" });
      }

      const artwork = artworkDoc.data() as Artwork;
      const buyerData = buyerDoc.data() as User;

      const order: Omit<Order, "id"> = {
        artworkId,
        artworkTitle: artwork.title,
        artistId: artwork.artistId,
        buyerId: req.userId!,
        buyerEmail: buyerData.email,
        price: artwork.price,
        message,
        status: "pending",
        createdAt: Date.now(),
      };

      const docRef = await firestore.collection("orders").add(order);
      res.json({ id: docRef.id, ...order });
    } catch (error: any) {
      console.error("Create order error:", error);
      res.status(400).json({ message: error.message || "Error creating order" });
    }
  });

  // Get all orders (admin)
  app.get("/api/admin/orders", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const ordersSnapshot = await firestore.collection("orders").orderBy("createdAt", "desc").get();
      const orders: Order[] = [];

      for (const doc of ordersSnapshot.docs) {
        const order = doc.data() as Order;
        const artistDoc = await firestore.collection("users").doc(order.artistId).get();
        const artistData = artistDoc.data() as User;
        
        orders.push({
          ...order,
          id: doc.id,
          artistName: artistData?.displayName || artistData?.name || "Unknown",
          artistEmail: artistData?.email || "unknown@email.com",
        });
      }

      res.json(orders);
    } catch (error: any) {
      console.error("Get orders error:", error);
      res.status(500).json({ message: "Error fetching orders" });
    }
  });

  // Get artist's orders (orders for their artworks)
  app.get("/api/artist/orders", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const ordersSnapshot = await firestore.collection("orders")
        .where("artistId", "==", req.userId!)
        .get();
      
      const orders: Order[] = ordersSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Order))
        .sort((a, b) => b.createdAt - a.createdAt);

      res.json(orders);
    } catch (error: any) {
      console.error("Get artist orders error:", error);
      res.status(500).json({ message: "Error fetching orders" });
    }
  });

  // Get all artworks (admin)
  app.get("/api/admin/artworks", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const artworksSnapshot = await firestore.collection("artworks").orderBy("createdAt", "desc").get();
      const artworks: Artwork[] = artworksSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Artwork));

      res.json(artworks);
    } catch (error: any) {
      console.error("Get admin artworks error:", error);
      res.status(500).json({ message: "Error fetching artworks" });
    }
  });

  // Delete artwork (admin)
  app.delete("/api/admin/artworks/:artworkId", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      const { artworkId } = req.params;
      await firestore.collection("artworks").doc(artworkId).delete();
      res.json({ message: "Artwork deleted" });
    } catch (error: any) {
      console.error("Delete artwork error:", error);
      res.status(400).json({ message: error.message || "Error deleting artwork" });
    }
  });

  // Artist reply to order (admin can also reply)
  app.post("/api/orders/:orderId/reply", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { orderId } = req.params;
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ message: "Mesaj gerekli" });
      }

      const orderDoc = await firestore.collection("orders").doc(orderId).get();
      if (!orderDoc.exists) {
        return res.status(404).json({ message: "Order not found" });
      }

      const order = orderDoc.data() as Order;
      const userDoc = await firestore.collection("users").doc(req.userId!).get();
      const userData = userDoc.data() as User;
      const isAdmin = userData?.role === "admin";
      const isArtist = order.artistId === req.userId;

      if (!isAdmin && !isArtist) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      if (order.isClosed && !isAdmin) {
        return res.status(403).json({ message: "Order is closed" });
      }

      const artistDoc = await firestore.collection("users").doc(req.userId!).get();
      const artistData = artistDoc.data() as User;

      const orderMessage: any = {
        id: randomUUID(),
        senderEmail: artistData.email,
        senderId: req.userId!,
        message,
        createdAt: Date.now(),
      };

      if (isArtist) orderMessage.isArtist = true;
      if (isAdmin) orderMessage.isAdmin = true;

      await firestore.collection("orders").doc(orderId).update({
        messages: firebaseAdmin.firestore.FieldValue.arrayUnion(orderMessage),
      });

      res.json(orderMessage);
    } catch (error: any) {
      console.error("Reply to order error:", error);
      res.status(400).json({ message: error.message || "Error replying" });
    }
  });

  // Close order (artist)
  app.post("/api/orders/:orderId/close", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const { orderId } = req.params;
      const orderDoc = await firestore.collection("orders").doc(orderId).get();
      if (!orderDoc.exists) {
        return res.status(404).json({ message: "Order not found" });
      }

      const order = orderDoc.data() as Order;
      if (order.artistId !== req.userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      await firestore.collection("orders").doc(orderId).update({
        isClosed: true,
      });

      res.json({ message: "Order closed" });
    } catch (error: any) {
      console.error("Close order error:", error);
      res.status(400).json({ message: error.message || "Error closing order" });
    }
  });

  // Delete order (artist)
  app.delete("/api/orders/:orderId", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const { orderId } = req.params;
      const orderDoc = await firestore.collection("orders").doc(orderId).get();
      if (!orderDoc.exists) {
        return res.status(404).json({ message: "Order not found" });
      }

      const order = orderDoc.data() as Order;
      if (order.artistId !== req.userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      await firestore.collection("orders").doc(orderId).delete();
      res.json({ message: "Order deleted" });
    } catch (error: any) {
      console.error("Delete order error:", error);
      res.status(400).json({ message: error.message || "Error deleting order" });
    }
  });

  // Get customer's orders (buyer)
  app.get("/api/my-orders", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const ordersSnapshot = await firestore.collection("orders")
        .where("buyerId", "==", req.userId!)
        .get();
      
      const orders: Order[] = ordersSnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Order))
        .sort((a, b) => b.createdAt - a.createdAt);

      res.json(orders);
    } catch (error: any) {
      console.error("Get my orders error:", error);
      res.status(500).json({ message: "Error fetching orders" });
    }
  });

  // Buyer send message to artist
  app.post("/api/orders/:orderId/message", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { orderId } = req.params;
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ message: "Mesaj gerekli" });
      }

      const orderDoc = await firestore.collection("orders").doc(orderId).get();
      if (!orderDoc.exists) {
        return res.status(404).json({ message: "Order not found" });
      }

      const order = orderDoc.data() as Order;
      if (order.buyerId !== req.userId || order.isClosed) {
        return res.status(403).json({ message: "Unauthorized or order is closed" });
      }

      const buyerDoc = await firestore.collection("users").doc(req.userId!).get();
      const buyerData = buyerDoc.data() as User;

      const orderMessage = {
        id: randomUUID(),
        senderEmail: buyerData.email,
        senderId: req.userId!,
        isArtist: false,
        message,
        createdAt: Date.now(),
      };

      await firestore.collection("orders").doc(orderId).update({
        messages: firebaseAdmin.firestore.FieldValue.arrayUnion(orderMessage),
      });

      res.json(orderMessage);
    } catch (error: any) {
      console.error("Send message error:", error);
      res.status(400).json({ message: error.message || "Error sending message" });
    }
  });

  // ========== SHOPIER ROUTES ==========
  // Save Shopier API credentials
  app.post("/api/artist/shopier/save-credentials", authMiddleware, artistMiddleware, async (req: AuthRequest, res) => {
    try {
      const { apiKey, apiSecret } = req.body;
      
      if (!apiKey || !apiSecret) {
        return res.status(400).json({ message: "API Key ve Secret gerekli" });
      }

      if (!req.userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      await firestore.collection("users").doc(req.userId).update({
        shopierApiKey: apiKey,
        shopierApiSecret: apiSecret,
      });

      res.json({ message: "Shopier kimlik bilgileri kaydedildi" });
    } catch (error: any) {
      console.error("Save Shopier credentials error:", error);
      res.status(400).json({ message: error.message || "Kimlik bilgileri kaydedilemedi" });
    }
  });

  // ========== CLEANUP JOB ==========
  // Delete expired support tickets (run periodically or manually)
  app.post("/api/admin/cleanup-tickets", authMiddleware, adminMiddleware, async (req: AuthRequest, res) => {
    try {
      await cleanupExpiredTickets();
      res.json({ message: "Cleanup completed" });
    } catch (error: any) {
      console.error("Cleanup error:", error);
      res.status(500).json({ message: "Error cleaning up tickets" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
