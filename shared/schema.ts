import { z } from "zod";

// User roles
export type UserRole = "admin" | "artist" | "user";

// User schema
export interface User {
  id: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  verificationCode?: string;
  verificationCodeExpiry?: number;
  createdAt: number;
  shopierApiKey?: string;
  shopierApiSecret?: string;
}

export const insertUserSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;

export const verifyEmailSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6, "Doğrulama kodu 6 haneli olmalı"),
});

export type VerifyEmail = z.infer<typeof verifyEmailSchema>;

// Artwork schema
export interface Artwork {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrl: string;
  artistId: string;
  artistName: string;
  shopierProductId?: string;
  createdAt: number;
}

export const insertArtworkSchema = z.object({
  title: z.string().min(1, "Başlık gerekli"),
  description: z.string().min(1, "Açıklama gerekli"),
  price: z.number().min(0, "Fiyat 0'dan büyük olmalı"),
  imageUrl: z.string().min(1, "Görsel gerekli"),
  shopierProductId: z.string().optional(),
});

export type InsertArtwork = z.infer<typeof insertArtworkSchema>;

// Support Ticket schema
export type TicketStatus = "open" | "replied" | "closed";

export interface SupportMessage {
  id: string;
  senderId: string;
  senderEmail: string;
  message: string;
  isAdmin: boolean;
  createdAt: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  status: TicketStatus;
  messages: SupportMessage[];
  createdAt: number;
  expiresAt: number; // 1 week from creation
}

export const insertSupportTicketSchema = z.object({
  subject: z.string().min(1, "Konu gerekli"),
  message: z.string().min(1, "Mesaj boş olamaz"),
});

export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;

export const insertSupportMessageSchema = z.object({
  ticketId: z.string(),
  message: z.string().min(1, "Mesaj boş olamaz"),
});

export type InsertSupportMessage = z.infer<typeof insertSupportMessageSchema>;

// Role update schema
export const updateUserRoleSchema = z.object({
  userId: z.string(),
  role: z.enum(["admin", "artist", "user"]),
});

export type UpdateUserRole = z.infer<typeof updateUserRoleSchema>;

// Order message
export interface OrderMessage {
  id: string;
  senderEmail: string;
  senderId: string;
  isArtist?: boolean;
  isAdmin?: boolean;
  message: string;
  createdAt: number;
}

// Order schema
export interface Order {
  id: string;
  artworkId: string;
  artworkTitle: string;
  artistId: string;
  artistName?: string;
  artistEmail?: string;
  buyerId: string;
  buyerEmail: string;
  price: number;
  message: string;
  messages?: OrderMessage[];
  status: "pending" | "completed" | "cancelled";
  isClosed?: boolean;
  createdAt: number;
}

export const insertOrderSchema = z.object({
  artworkId: z.string().min(1, "Eser ID gerekli"),
  message: z.string().min(1, "Mesaj gerekli"),
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
