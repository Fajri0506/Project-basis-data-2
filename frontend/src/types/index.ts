export type UserRole = 'SUPER_ADMIN' | 'PRODI_ADMIN' | 'TRANSPORT_MANAGER' | 'DRIVER';

export type TenantStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type BusStatus = 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
export type DriverStatus = 'AVAILABLE' | 'ON_DUTY' | 'OFF_DUTY' | 'INACTIVE';
export type ActivityType =
  | 'FIELD_TRIP'
  | 'KUNJUNGAN_INDUSTRI'
  | 'PRAKTIK_LAPANGAN'
  | 'STUDI_BANDING'
  | 'LAINNYA';
export type ReservationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'ON_TRIP'
  | 'COMPLETED';
export type ParticipantRole = 'MAHASISWA' | 'DOSEN_PEMBIMBING' | 'TEKNISI' | 'TAMU';
export type MaintenanceType = 'ROUTINE_SERVICE' | 'REPAIR' | 'INSPECTION' | 'TIRE_BRAKE' | 'OTHER';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TripStatus = 'ASSIGNED' | 'READY' | 'DEPARTED' | 'COMPLETED' | 'ISSUE_REPORTED';

export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  _count?: { studyPrograms: number };
}

export interface StudyProgram {
  id: number;
  departmentId: number;
  code: string;
  name: string;
  degreeLevel: string;
  accreditation?: string | null;
  isActive: boolean;
  department?: { id: number; code: string; name: string };
  tenant?: { id: number; code: string; status: TenantStatus } | null;
}

export interface Tenant {
  id: number;
  studyProgramId: number;
  code: string;
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone?: string | null;
  address?: string | null;
  status: TenantStatus;
  maxActiveReservations: number;
  studyProgram?: StudyProgram;
  _count?: { users: number; reservations: number };
}

export interface DriverProfile {
  id: number;
  userId: number;
  employeeCode: string;
  licenseNumber: string;
  licenseType: string;
  licenseExpiry: string;
  status: DriverStatus;
  experienceYears: number;
  isAvailable?: boolean;
  user?: {
    id: number;
    fullName: string;
    email: string;
    phone?: string | null;
    nipNim?: string | null;
    isActive: boolean;
  };
  _count?: { tripLogs: number };
}

export interface AuthUser {
  id: number;
  role: UserRole;
  tenantId: number | null;
  fullName: string;
  email: string;
  nipNim?: string | null;
  phone?: string | null;
  isActive?: boolean;
  lastLoginAt?: string | null;
  tenant?: Tenant | null;
  driverProfile?: DriverProfile | null;
}

export interface Bus {
  id: number;
  code: string;
  plateNumber: string;
  name: string;
  brandModel: string;
  capacity: number;
  year: number;
  status: BusStatus;
  operationalStatus?: string;
  isCurrentlyInUse?: boolean;
  isAvailable?: boolean;
  meetsSingleCapacity?: boolean;
  photoUrl?: string | null;
  facilities?: string[] | null;
  lastOdometerKm: number;
  notes?: string | null;
}

export interface ReservationParticipant {
  id: number;
  tenantId: number;
  reservationId: number;
  fullName: string;
  identifierNumber: string;
  participantRole: ParticipantRole;
  phone?: string | null;
  notes?: string | null;
}

export interface ReservationBusAssignment {
  id: number;
  reservationId: number;
  busId: number;
  driverId: number;
  effectiveStart: string;
  effectiveEnd: string;
  driverConfirmed: boolean;
  driverConfirmedAt?: string | null;
  checklistPassed: boolean;
  checklistData?: Record<string, unknown> | null;
  checklistNotes?: string | null;
  bus: Bus;
  driver: DriverProfile;
  tripLog?: TripLog | null;
}

export interface Reservation {
  id: number;
  reservationCode: string;
  tenantId: number;
  requesterId: number;
  preferredBusId?: number | null;
  activityName: string;
  activityType: ActivityType;
  picName: string;
  picPhone: string;
  destination: string;
  departurePoint: string;
  departureTime: string;
  returnTime: string;
  participantCount: number;
  description?: string | null;
  requestLetterUrl?: string | null;
  status: ReservationStatus;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  cancelledReason?: string | null;
  activityReportSummary?: string | null;
  activityReportUrl?: string | null;
  createdAt: string;
  tenant?: { id: number; code: string; name: string; studyProgram?: StudyProgram };
  requester?: { id: number; fullName: string; email: string; phone?: string | null };
  preferredBus?: Bus | null;
  assignedBuses?: ReservationBusAssignment[];
  participants?: ReservationParticipant[];
  liveConflictAnalysis?: LiveConflictAnalysis | null;
  _count?: { participants: number };
}

export interface ScheduleConflictItem {
  id: string;
  type: 'RESERVATION' | 'MAINTENANCE';
  busId: number;
  busCode: string;
  busName: string;
  plateNumber: string;
  capacity?: number;
  tenantId?: number | null;
  tenantName: string;
  tenantCode: string;
  activityName: string;
  departureTime: string;
  returnTime: string;
  effectiveStart: string;
  effectiveEnd: string;
  reservationCode?: string;
  isOwnTenant?: boolean;
}

export interface ScheduleConflictSummary {
  totalBuses: number;
  availableBusesCount: number;
  busyBusesCount: number;
  conflictLevel: 'NONE' | 'PARTIAL' | 'FULL';
  isFullyAvailable: boolean;
  hasConflict: boolean;
}

export interface LiveConflictAnalysis {
  bufferMinutes: number;
  effectiveStart: string;
  effectiveEnd: string;
  summary: ScheduleConflictSummary;
  conflicts: ScheduleConflictItem[];
  buses: Array<Bus & { conflict?: ScheduleConflictItem | null }>;
}

export interface MaintenanceSchedule {
  id: number;
  busId: number;
  title: string;
  maintenanceType: MaintenanceType;
  description?: string | null;
  startTime: string;
  endTime: string;
  status: MaintenanceStatus;
  cost?: string | number | null;
  vendorName?: string | null;
  bus?: { id: number; code: string; name: string; plateNumber: string };
  createdBy?: { id: number; fullName: string };
}

export interface TripLog {
  id: number;
  reservationId: number;
  reservationBusId: number;
  busId: number;
  driverId: number;
  status: TripStatus;
  departedAt?: string | null;
  arrivedAt?: string | null;
  startOdometerKm?: number | null;
  endOdometerKm?: number | null;
  fuelLiters?: string | number | null;
  incidentReport?: string | null;
  driverNotes?: string | null;
  weatherCondition?: string | null;
  bus?: Bus;
  driver?: DriverProfile;
  reservationBus?: ReservationBusAssignment;
  reservation?: Reservation;
}

export interface NotificationItem {
  id: number;
  userId: number;
  tenantId?: number | null;
  type: string;
  title: string;
  message: string;
  referenceId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  reservationId?: number | null;
  maintenanceId?: number | null;
  reservationCode?: string;
  kind: 'RESERVATION' | 'UNAVAILABLE_SLOT' | 'MAINTENANCE';
  statusCategory: string;
  status?: ReservationStatus;
  title: string;
  destination?: string;
  tenantName?: string;
  tenantCode?: string;
  participantCount?: number;
  start: string;
  end: string;
  isOwnTenant: boolean;
  buses: Array<{ id: number; code: string; name: string; driverName?: string }>;
}

export interface AuditLogItem {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string | null;
  createdAt: string;
  user?: { id: number; fullName: string; email: string; role: UserRole } | null;
  tenant?: { id: number; code: string; name: string } | null;
}

export interface SystemSetting {
  id: number;
  settingKey: string;
  settingValue: string;
  valueType: string;
  description?: string | null;
  updatedAt: string;
}
