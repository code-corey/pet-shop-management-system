import { PrismaClient } from "@prisma/client";

declare global {
  var __petShopPrisma: PrismaClient | undefined;
}

/**
 * 复用 Prisma 客户端，避免在开发模式下重复创建数据库连接。
 */
export const prisma =
  globalThis.__petShopPrisma ??
  new PrismaClient({
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__petShopPrisma = prisma;
}
