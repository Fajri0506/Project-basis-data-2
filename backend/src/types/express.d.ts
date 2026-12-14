import { UserRole } from '@prisma/client';

export interface AuthUserContext {
  id: number;
  role: UserRole;
  tenantId: number | null;
  email: string;
  fullName: string;
  driverId: number | null;
  csrfToken: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserContext;
      tenantScope?: number | null;
    }
  }
}

export {};
