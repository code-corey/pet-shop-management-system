import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "../types.js";

const defaultJwtSecret = "pet-shop-secret";

/**
 * 已登录请求对象，额外携带当前用户标识与角色信息。
 */
export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: number;
    role: UserRole;
  };
}

/**
 * 生成登录令牌，供前台会员和管理员共用。
 * @param userId 用户编号。
 * @param role 用户角色。
 * @returns JWT 字符串。
 */
export function signToken(userId: number, role: UserRole): string {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET ?? defaultJwtSecret,
    { expiresIn: "7d" },
  );
}

/**
 * 校验访问令牌并写入请求上下文。
 * @param request Express 请求对象。
 * @param response Express 响应对象。
 * @param next 继续执行后续中间件。
 */
export function requireAuth(
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction,
): void {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : undefined;

  if (!token) {
    response.status(401).json({ message: "请先登录后再继续操作。" });
    return;
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET ?? defaultJwtSecret,
    ) as {
      userId: number;
      role: UserRole;
    };

    request.auth = {
      userId: payload.userId,
      role: payload.role,
    };
    next();
  } catch {
    response.status(401).json({ message: "登录状态已失效，请重新登录。" });
  }
}

/**
 * 限制当前接口仅允许特定角色访问。
 * @param role 允许访问的角色。
 * @returns Express 中间件。
 */
export function requireRole(role: UserRole) {
  return (
    request: AuthenticatedRequest,
    response: Response,
    next: NextFunction,
  ): void => {
    if (!request.auth) {
      response.status(401).json({ message: "请先登录后再继续操作。" });
      return;
    }

    if (request.auth.role !== role) {
      response.status(403).json({ message: "当前账号没有此操作权限。" });
      return;
    }

    next();
  };
}
