import { z } from 'zod';

export const createReservationSchema = z
  .object({
    preferredBusId: z.coerce.number().int().positive().optional().nullable(),
    activityName: z.string().min(3, 'Nama kegiatan minimal 3 karakter').max(200).trim(),
    activityType: z.enum([
      'FIELD_TRIP',
      'KUNJUNGAN_INDUSTRI',
      'PRAKTIK_LAPANGAN',
      'STUDI_BANDING',
      'LAINNYA',
    ]),
    picName: z.string().min(3, 'Nama penanggung jawab wajib diisi').max(150).trim(),
    picPhone: z.string().min(8, 'Nomor kontak tidak valid').max(30).trim(),
    destination: z.string().min(3, 'Lokasi tujuan wajib diisi').max(255).trim(),
    departurePoint: z.string().min(3, 'Titik keberangkatan wajib diisi').max(255).trim(),
    departureTime: z.coerce.date(),
    returnTime: z.coerce.date(),
    participantCount: z.coerce.number().int().min(1, 'Jumlah peserta harus lebih dari 0').max(500),
    description: z.string().max(2000).optional().nullable(),
  })
  .refine((data) => data.returnTime > data.departureTime, {
    message: 'Tanggal & jam kepulangan harus lebih besar dari keberangkatan',
    path: ['returnTime'],
  });

export const updateReservationSchema = z.object({
  preferredBusId: z.coerce.number().int().positive().optional().nullable(),
  activityName: z.string().min(3).max(200).trim().optional(),
  activityType: z
    .enum([
      'FIELD_TRIP',
      'KUNJUNGAN_INDUSTRI',
      'PRAKTIK_LAPANGAN',
      'STUDI_BANDING',
      'LAINNYA',
    ])
    .optional(),
  picName: z.string().min(3).max(150).trim().optional(),
  picPhone: z.string().min(8).max(30).trim().optional(),
  destination: z.string().min(3).max(255).trim().optional(),
  departurePoint: z.string().min(3).max(255).trim().optional(),
  departureTime: z.coerce.date().optional(),
  returnTime: z.coerce.date().optional(),
  participantCount: z.coerce.number().int().min(1).max(500).optional(),
  description: z.string().max(2000).optional().nullable(),
  activityReportSummary: z.string().max(4000).optional().nullable(),
  resubmit: z.boolean().optional(),
});

export const approveReservationSchema = z.object({
  assignments: z
    .array(
      z.object({
        busId: z.coerce.number().int().positive(),
        driverId: z.coerce.number().int().positive(),
      })
    )
    .min(1, 'Minimal harus menetapkan 1 armada bus dan sopir'),
});

export const rejectReservationSchema = z.object({
  rejectionReason: z.string().min(10, 'Alasan penolakan minimal 10 karakter').max(1000).trim(),
});

export const cancelReservationSchema = z.object({
  cancelledReason: z.string().min(5, 'Alasan pembatalan minimal 5 karakter').max(1000).trim(),
});

export const participantSchema = z.object({
  fullName: z.string().min(2, 'Nama peserta minimal 2 karakter').max(150).trim(),
  identifierNumber: z.string().min(3, 'NIM/NIP wajib diisi').max(50).trim(),
  participantRole: z.enum(['MAHASISWA', 'DOSEN_PEMBIMBING', 'TEKNISI', 'TAMU']),
  phone: z.string().max(30).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const checklistSchema = z.object({
  checklistPassed: z.boolean(),
  checklistData: z.object({
    tiresOk: z.boolean(),
    brakesOk: z.boolean(),
    lightsOk: z.boolean(),
    acOk: z.boolean(),
    fuelLevel: z.string().min(1),
    documentsOk: z.boolean(),
    safetyKitOk: z.boolean(),
  }),
  checklistNotes: z.string().max(1000).optional().nullable(),
});

export const startTripSchema = z.object({
  startOdometerKm: z.coerce.number().int().min(0),
  weatherCondition: z.string().max(80).optional().nullable(),
  driverNotes: z.string().max(1000).optional().nullable(),
});

export const completeTripSchema = z.object({
  endOdometerKm: z.coerce.number().int().min(0),
  fuelLiters: z.coerce.number().nonnegative().optional().nullable(),
  driverNotes: z.string().max(1000).optional().nullable(),
});

export const reportIssueSchema = z.object({
  incidentReport: z.string().min(5, 'Deskripsi kendala wajib diisi').max(2000).trim(),
});

export const updateSettingsSchema = z.object({
  settings: z.array(
    z.object({
      settingKey: z.string().min(2).max(100),
      settingValue: z.string().min(1).max(255),
    })
  ),
});
