import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { api } from '../../services/api';
import { Reservation, Tenant } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateTime, getActivityTypeLabel } from '../../utils/format';

export function AllReservationsPage() {
  const [tenantFilter, setTenantFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Reservation | null>(null);

  const { data: tenants = [] } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => (await api.get('/tenants')).data.data as Tenant[],
  });

  const { data: reservations = [], isLoading } = useQuery({
    queryKey: ['all-reservations', tenantFilter, statusFilter],
    queryFn: async () => {
      const res = await api.get('/reservations', {
        params: {
          limit: 100,
          ...(tenantFilter ? { tenantId: tenantFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });
      return res.data.data as Reservation[];
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Seluruh Reservasi Lintas Tenant</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitoring terpusat seluruh pengajuan reservasi bus dari seluruh program studi.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={reservations}
          searchPlaceholder="Cari kode, kegiatan, atau tujuan..."
          searchFilter={(r, q) =>
            r.reservationCode.toLowerCase().includes(q) ||
            r.activityName.toLowerCase().includes(q) ||
            r.destination.toLowerCase().includes(q)
          }
          filterSlot={
            <>
              <select
                value={tenantFilter}
                onChange={(e) => setTenantFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Semua Tenant</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Semua Status</option>
                <option value="PENDING">Menunggu</option>
                <option value="APPROVED">Disetujui</option>
                <option value="ON_TRIP">Perjalanan</option>
                <option value="COMPLETED">Selesai</option>
                <option value="REJECTED">Ditolak</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </>
          }
          columns={[
            {
              key: 'code',
              header: 'Kode',
              render: (r) => <span className="font-bold text-slate-900">{r.reservationCode}</span>,
            },
            {
              key: 'tenant',
              header: 'Program Studi',
              render: (r) => <span className="text-xs font-medium">{r.tenant?.name}</span>,
            },
            {
              key: 'activity',
              header: 'Kegiatan & Tujuan',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.activityName}</p>
                  <p className="text-xs text-slate-500">{r.destination}</p>
                </div>
              ),
            },
            {
              key: 'time',
              header: 'Jadwal',
              render: (r) => (
                <div className="text-xs">
                  <p>{formatDateTime(r.departureTime)}</p>
                  <p className="text-slate-400">s.d. {formatDateTime(r.returnTime)}</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'detail',
              header: 'Detail',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => setSelected(r)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Lihat
                </button>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`Detail Reservasi ${selected?.reservationCode || ''}`}
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{selected.activityName}</span>
              <StatusBadge status={selected.status} />
            </div>
            <p className="text-xs text-slate-500">
              {selected.tenant?.name} &bull; {getActivityTypeLabel(selected.activityType)}
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs pt-2">
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-slate-500">PIC Kegiatan</p>
                <p className="font-semibold mt-0.5">
                  {selected.picName} ({selected.picPhone})
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-slate-500">Jumlah Peserta</p>
                <p className="font-semibold mt-0.5">{selected.participantCount} Orang</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl col-span-2">
                <p className="text-slate-500">Rute</p>
                <p className="font-semibold mt-0.5">
                  {selected.departurePoint} &rarr; {selected.destination}
                </p>
              </div>
            </div>
            {selected.assignedBuses && selected.assignedBuses.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-bold text-slate-700 mb-1.5">Armada & Sopir</p>
                {selected.assignedBuses.map((ab) => (
                  <div key={ab.id} className="p-2.5 bg-emerald-50 rounded-xl text-xs mb-1.5">
                    <span className="font-bold text-emerald-900">
                      {ab.bus.code} ({ab.bus.plateNumber})
                    </span>{' '}
                    &bull; Sopir: {ab.driver.user?.fullName}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
