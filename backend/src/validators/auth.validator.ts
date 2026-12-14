import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Format email tidak valid').trim().toLowerCase(),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(3, 'Nama lengkap minimal 3 karakter').max(150),
    email: z.string().email('Format email tidak valid').trim().toLowerCase(),
    nipNim: z.string().min(4, 'NIP / NIDN / NIM minimal 4 karakter').max(50),
    phone: z.string().min(8, 'Nomor telepon/WhatsApp minimal 8 digit').max(30),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    isNewTenant: z.boolean().optional().default(false),
    tenantId: z.coerce.number().int().positive().optional().nullable(),
    newStudyProgramName: z.string().min(3, 'Nama Program Studi minimal 3 karakter').optional().nullable(),
    degreeLevel: z.string().default('D4').optional().nullable(),
    departmentId: z.coerce.number().int().positive().optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.isNewTenant) {
        return Boolean(data.newStudyProgramName && data.newStudyProgramName.trim().length >= 3);
      }
      return Boolean(data.tenantId && data.tenantId > 0);
    },
    {
      message: 'Silakan pilih Program Studi atau ketik nama Program Studi baru',
      path: ['tenantId'],
    }
  );

export const updateProfileSchema = z.object({
  fullName: z.string().min(3, 'Nama lengkap minimal 3 karakter').max(150).optional(),
  phone: z.string().max(30).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'Password baru minimal 8 karakter').optional(),
});
