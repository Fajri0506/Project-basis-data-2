import { z } from 'zod';

export const departmentSchema = z.object({
  code: z.string().min(2).max(20).trim().toUpperCase(),
  name: z.string().min(3).max(150).trim(),
  description: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const studyProgramSchema = z.object({
  departmentId: z.coerce.number().int().positive(),
  code: z.string().min(2).max(20).trim().toUpperCase(),
  name: z.string().min(3).max(150).trim(),
  degreeLevel: z.enum(['D2', 'D3', 'D4', 'S1', 'S2']),
  accreditation: z.string().max(30).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const createTenantSchema = z.object({
  studyProgramId: z.coerce.number().int().positive(),
  code: z.string().min(2).max(30).trim().toUpperCase(),
  name: z.string().min(3).max(150).trim(),
  slug: z
    .string()
    .min(2)
    .max(100)
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung'),
  contactEmail: z.string().email().trim().toLowerCase(),
  contactPhone: z.string().max(30).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  maxActiveReservations: z.coerce.number().int().min(1).max(100).default(10),
  adminUser: z
    .object({
      fullName: z.string().min(3).max(150),
      email: z.string().email().trim().toLowerCase(),
      password: z.string().min(8),
      nipNim: z.string().max(50).optional().nullable(),
      phone: z.string().max(30).optional().nullable(),
    })
    .optional(),
});

export const updateTenantSchema = z.object({
  name: z.string().min(3).max(150).trim().optional(),
  contactEmail: z.string().email().trim().toLowerCase().optional(),
  contactPhone: z.string().max(30).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  maxActiveReservations: z.coerce.number().int().min(1).max(100).optional(),
});

export const createUserSchema = z.object({
  tenantId: z.coerce.number().int().positive().optional().nullable(),
  role: z.enum(['SUPER_ADMIN', 'PRODI_ADMIN', 'TRANSPORT_MANAGER', 'DRIVER']),
  fullName: z.string().min(3).max(150).trim(),
  email: z.string().email().trim().toLowerCase(),
  nipNim: z.string().max(50).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  isActive: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  tenantId: z.coerce.number().int().positive().optional().nullable(),
  role: z.enum(['SUPER_ADMIN', 'PRODI_ADMIN', 'TRANSPORT_MANAGER', 'DRIVER']).optional(),
  fullName: z.string().min(3).max(150).trim().optional(),
  email: z.string().email().trim().toLowerCase().optional(),
  nipNim: z.string().max(50).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  password: z.string().min(8).optional(),
  isActive: z.boolean().optional(),
});
