import { z } from 'zod';

export const busSchema = z.object({
  code: z.string().min(2).max(30).trim().toUpperCase(),
  plateNumber: z.string().min(4).max(25).trim().toUpperCase(),
  name: z.string().min(3).max(150).trim(),
  brandModel: z.string().min(2).max(100).trim(),
  capacity: z.coerce.number().int().min(10).max(120),
  year: z.coerce.number().int().min(1995).max(2035),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'INACTIVE']).default('ACTIVE'),
  photoUrl: z.string().max(255).optional().nullable(),
  facilities: z.array(z.string().min(1)).optional().default([]),
  lastOdometerKm: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(1000).optional().nullable(),
});

export const updateBusSchema = busSchema.partial();

export const maintenanceSchema = z
  .object({
    busId: z.coerce.number().int().positive(),
    title: z.string().min(3).max(150).trim(),
    maintenanceType: z.enum(['ROUTINE_SERVICE', 'REPAIR', 'INSPECTION', 'TIRE_BRAKE', 'OTHER']),
    description: z.string().max(1000).optional().nullable(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).default('SCHEDULED'),
    cost: z.coerce.number().nonnegative().optional().nullable(),
    vendorName: z.string().max(150).optional().nullable(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'Waktu selesai perawatan harus lebih besar dari waktu mulai',
    path: ['endTime'],
  });

export const updateMaintenanceSchema = z.object({
  title: z.string().min(3).max(150).trim().optional(),
  maintenanceType: z
    .enum(['ROUTINE_SERVICE', 'REPAIR', 'INSPECTION', 'TIRE_BRAKE', 'OTHER'])
    .optional(),
  description: z.string().max(1000).optional().nullable(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  cost: z.coerce.number().nonnegative().optional().nullable(),
  vendorName: z.string().max(150).optional().nullable(),
});

export const createDriverSchema = z.object({
  fullName: z.string().min(3).max(150).trim(),
  email: z.string().email().trim().toLowerCase(),
  phone: z.string().min(8).max(30),
  nipNim: z.string().max(50).optional().nullable(),
  password: z.string().min(8).default('Password123!'),
  employeeCode: z.string().min(2).max(30).trim().toUpperCase(),
  licenseNumber: z.string().min(5).max(50).trim().toUpperCase(),
  licenseType: z.string().min(2).max(20).trim(),
  licenseExpiry: z.coerce.date(),
  status: z.enum(['AVAILABLE', 'ON_DUTY', 'OFF_DUTY', 'INACTIVE']).default('AVAILABLE'),
  experienceYears: z.coerce.number().int().min(0).max(50).default(1),
});

export const updateDriverSchema = z.object({
  fullName: z.string().min(3).max(150).trim().optional(),
  phone: z.string().min(8).max(30).optional(),
  isActive: z.boolean().optional(),
  licenseNumber: z.string().min(5).max(50).trim().toUpperCase().optional(),
  licenseType: z.string().min(2).max(20).trim().optional(),
  licenseExpiry: z.coerce.date().optional(),
  status: z.enum(['AVAILABLE', 'ON_DUTY', 'OFF_DUTY', 'INACTIVE']).optional(),
  experienceYears: z.coerce.number().int().min(0).max(50).optional(),
});
