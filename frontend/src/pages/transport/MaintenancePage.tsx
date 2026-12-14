import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../services/api';
import { Bus, MaintenanceSchedule, MaintenanceStatus, MaintenanceType } from '../../types';
import { DataTable } from '../../components/ui/DataTable';
import { LoadingSkeleton, Modal } from '../../components/ui/CommonUi';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCurrencyIdr, formatDateTime, toLocalInputValue } from '../../utils/format';

export function MaintenancePage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const [busId, setBusId] = useState('');
  const [title, setTitle] = useState('');
  const [maintenanceType, setMaintenanceType] = useState<MaintenanceType>('ROUTINE_SERVICE');
  const [startTime, setStartTime] = useState(toLocalInputValue(new Date()));
  const [endTime, setEndTime] = useState(toLocalInputValue(new Date(Date.now() + 4 * 3600_000)));
  const [status, setStatus] = useState<MaintenanceStatus>('SCHEDULED');
  const [cost, setCost] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [description, setDescription] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['maintenance-list'],
    queryFn: async () => (await api.get('/maintenance')).data.data as MaintenanceSchedule[],
  });

  const { data: buses = [] } = useQuery({
    queryKey: ['buses'],
    queryFn: async () => (await api.get('/buses')).data.data as Bus[],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/maintenance', {
        busId: Number(busId),
        title,
        maintenanceType,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        status,
        cost: cost ? Number(cost) : null,
        vendorName: vendorName || null,
        description: description || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-list'] });
      qc.invalidateQueries({ queryKey: ['buses'] });
      toast.success('Jadwal perawatan berhasil ditambahkan');
      setModalOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, nextStatus }: { id: number; nextStatus: MaintenanceStatus }) => {
      await api.patch(`/maintenance/${id}`, { status: nextStatus });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-list'] });
      qc.invalidateQueries({ queryKey: ['buses'] });
      toast.success('Status perawatan diperbarui');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/maintenance/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-list'] });
      toast.success('Jadwal perawatan dihapus');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Jadwal Perawatan Armada</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Penjadwalan servis rutin dan perbaikan bus dengan validasi konflik jadwal terhadap
            reservasi aktif.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBusId(buses[0]?.id ? String(buses[0].id) : '');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Jadwalkan Perawatan
        </button>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <DataTable
          data={items}
          searchPlaceholder="Cari judul perawatan atau kode bus..."
          searchFilter={(m, q) =>
            m.title.toLowerCase().includes(q) || (m.bus?.code || '').toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'bus',
              header: 'Armada Bus',
              render: (m) => (
                <div>
                  <span className="font-bold text-emerald-700">{m.bus?.code}</span>
                  <p className="text-xs text-slate-500">{m.bus?.name}</p>
                </div>
              ),
            },
            {
              key: 'title',
              header: 'Keterangan Perawatan',
              render: (m) => (
                <div>
                  <p className="font-semibold text-slate-900">{m.title}</p>
                  <p className="text-xs text-slate-500">
                    {m.vendorName || 'Bengkel Internal'} &bull; {formatCurrencyIdr(m.cost)}
                  </p>
                </div>
              ),
            },
            {
              key: 'period',
              header: 'Periode',
              render: (m) => (
                <div className="text-xs">
                  <p>{formatDateTime(m.startTime)}</p>
                  <p className="text-slate-400">s.d. {formatDateTime(m.endTime)}</p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (m) => <StatusBadge status={m.status} />,
            },
            {
              key: 'actions',
              header: 'Aksi',
              render: (m) => (
                <div className="flex items-center gap-2">
                  {m.status !== 'COMPLETED' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: m.id, nextStatus: 'COMPLETED' })}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                    >
                      Selesai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(m.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Buat Jadwal Perawatan Bus"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Armada Bus</label>
            <select
              required
              value={busId}
              onChange={(e) => setBusId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Perawatan
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis</label>
              <select
                value={maintenanceType}
                onChange={(e) => setMaintenanceType(e.target.value as MaintenanceType)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="ROUTINE_SERVICE">Servis Rutin</option>
                <option value="REPAIR">Perbaikan</option>
                <option value="INSPECTION">Inspeksi</option>
                <option value="TIRE_BRAKE">Ban & Rem</option>
                <option value="OTHER">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="SCHEDULED">Terjadwal</option>
                <option value="IN_PROGRESS">Sedang Berlangsung</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mulai</label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Selesai</label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimasi Biaya (Rp)
              </label>
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Bengkel
              </label>
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
