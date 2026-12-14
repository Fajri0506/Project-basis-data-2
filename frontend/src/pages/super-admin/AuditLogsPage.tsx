import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { AuditLogItem } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton } from '../../components/ui/CommonUi';
import { formatDateTime } from '../../utils/format';

export function AuditLogsPage() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => (await api.get('/audit-logs', { params: { limit: 100 } })).data.data as AuditLogItem[],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Audit Log Aktivitas Sistem</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Jejak rekam tindakan penting pada autentikasi, tenant, reservasi, dan perjalanan.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <DataTable
          data={logs}
          searchPlaceholder="Cari aksi, entitas, atau pengguna..."
          searchFilter={(row, q) =>
            row.action.toLowerCase().includes(q) ||
            row.entityType.toLowerCase().includes(q) ||
            (row.user?.fullName || '').toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'time',
              header: 'Waktu',
              render: (l) => <span className="text-xs">{formatDateTime(l.createdAt)}</span>,
            },
            {
              key: 'action',
              header: 'Aksi',
              render: (l) => (
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">
                  {l.action}
                </span>
              ),
            },
            {
              key: 'entity',
              header: 'Entitas',
              render: (l) => (
                <span className="text-xs font-medium">
                  {l.entityType} #{l.entityId}
                </span>
              ),
            },
            {
              key: 'actor',
              header: 'Pelaku',
              render: (l) => (
                <div className="text-xs">
                  <p className="font-semibold text-slate-900">{l.user?.fullName || 'Sistem'}</p>
                  <p className="text-slate-400">{l.tenant?.name || 'Global'}</p>
                </div>
              ),
            },
            {
              key: 'ip',
              header: 'IP Address',
              render: (l) => <span className="text-xs text-slate-500">{l.ipAddress || '-'}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
