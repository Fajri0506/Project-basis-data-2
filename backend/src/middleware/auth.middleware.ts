import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface JwtPayloadData {
  userId: number;
  role: UserRole;
  tenantId: number | null;
  csrfToken: string;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookieToken = req.cookies?.access_token as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    const token = cookieToken || bearerToken;
    if (!token) {
      return next(new UnauthorizedError('Silakan login terlebih dahulu'));
    }

    let decoded: JwtPayloadData;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayloadData;
    } catch {
      return next(new UnauthorizedError('Token sesi tidak valid atau sudah kedaluwarsa'));
    }

    const user = await prisma.user.findFirst({
      where: { id: decoded.userId, deletedAt: null },
      include: {
        tenant: true,
        driverProfile: true,
      },
    });

    if (!user || !user.isActive) {
      return next(new UnauthorizedError('Akun tidak ditemukan atau dinonaktifkan'));
    }

    if (user.role === UserRole.PRODI_ADMIN) {
      if (!user.tenant || user.tenant.deletedAt || user.tenant.status !== 'ACTIVE') {
        return next(new ForbiddenError('Tenant Program Studi sedang tidak aktif'));
      }
    }

    req.user = {
      id: user.id,
      role: user.role,
      tenantId: user.tenantId,
      email: user.email,
      fullName: user.fullName,
      driverId: user.driverProfile?.id ?? null,
      csrfToken: decoded.csrfToken,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Peran pengguna tidak berhak mengakses resource ini'));
    }
    next();
  };
}

export function enforceTenantScope(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    return next(new UnauthorizedError());
  }

  if (req.user.role === UserRole.PRODI_ADMIN) {
    if (!req.user.tenantId) {
      return next(new ForbiddenError('Akun Admin Program Studi tidak terhubung ke tenant manapun'));
    }
    req.tenantScope = req.user.tenantId;
    return next();
  }

  if (req.user.role === UserRole.SUPER_ADMIN || req.user.role === UserRole.TRANSPORT_MANAGER) {
    const queryTenantId = req.query.tenantId ? Number(req.query.tenantId) : null;
    req.tenantScope = queryTenantId && !Number.isNaN(queryTenantId) ? queryTenantId : null;
    return next();
  }

  req.tenantScope = req.user.tenantId;
  next();
}

export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method.toUpperCase())) {
    return next();
  }

  if (!req.user) {
    return next(new UnauthorizedError());
  }

  const headerToken = req.headers['x-csrf-token'];
  const tokenValue = Array.isArray(headerToken) ? headerToken[0] : headerToken;

  if (!tokenValue || tokenValue !== req.user.csrfToken) {
    return next(new ForbiddenError('Token CSRF tidak valid atau tidak ditemukan'));
  }

  next();
}
